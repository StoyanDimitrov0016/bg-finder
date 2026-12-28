import { placeName } from "~/data/places";
import { MAP_WIDTH } from "~/data/regions";
import type { MapView } from "~/game/view";
import type { Lang } from "~/lib/i18n";
import { shortNumber } from "~/lib/numbers";
import { labelsWithRoom } from "./label-room";
import { labelWidth } from "./map-label";
import { MapMarker, MarkerLabel, labelLift } from "./map-marker";

interface CityPointsProps {
  view: MapView;
  lang: Lang;
  /** Screen pixels for each map unit. */
  pixelsPerUnit: number;
  onSelect: (id: string) => void;
}

/** How far a label moves to stay inside the map, which on a phone is as wide as the screen. */
function shiftInside(x: number, width: number, mapWidth: number) {
  const left = width / 2 - x;
  const right = mapWidth - width / 2 - x;
  return Math.max(0, left) + Math.min(0, right);
}

/** The cities' or stations' dots and the player's pin, under the names the game has told. */
export function CityPoints({ view, lang, pixelsPerUnit, onSelect }: CityPointsProps) {
  const labels = view.points
    .map((point) => {
      const people = view.people[point.id] ?? null;
      const asked = view.forcedLabels.includes(point.id);
      const name = placeName(point.labelOf, lang);
      // The dock already says the number of a place in question.
      const count = people && !asked ? shortNumber(people, lang) : null;
      const width = labelWidth(count ? `${name} ${count}` : name);
      const x = point.point[0] * pixelsPerUnit;
      const shift = shiftInside(x, width, MAP_WIDTH * pixelsPerUnit);
      return {
        id: point.id,
        point,
        people,
        name,
        count,
        shift,
        rank: asked ? Infinity : (people ?? 0),
        x: x + shift,
        y: point.point[1] * pixelsPerUnit - labelLift(point, people),
        width,
        height: 15,
      };
    })
    .filter(({ name }) => name !== "")
    .toSorted((a, b) => b.rank - a.rank);
  // Only those with room are written where names get long, with numbers in them (the largest
  // cities first), or stand close, along a railway.
  const room = view.labelKind === "people" || view.network ? labelsWithRoom(labels) : null;

  return (
    <>
      {view.points.map((point) => (
        <MapMarker
          key={point.id}
          point={point}
          people={view.people[point.id] ?? null}
          onSelect={
            !view.network && view.pickable.includes(point.id) ? () => onSelect(point.id) : null
          }
        />
      ))}
      {labels
        .filter(({ id }) => !room || room.has(id))
        .map(({ id, point, people, name, count, shift }) => (
          <MarkerLabel
            key={id}
            point={point}
            people={people}
            name={name}
            count={count}
            shift={shift}
          />
        ))}
    </>
  );
}
