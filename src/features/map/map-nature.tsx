import { natureById } from "~/data/nature";
import { mountainShapes, riverLines } from "~/data/nature-paths";
import { placeName } from "~/data/places";
import type { Point } from "~/game/state";
import type { MapNetwork, MapView, RegionState } from "~/game/view";
import type { Lang } from "~/lib/i18n";
import { labelsWithRoom } from "./label-room";
import { MapLabel, labelWidth } from "./map-label";
import { nearestArea, nearestLine } from "./nearest";
import { SnapPicker } from "./snap-picker";

interface MapNatureProps {
  network: Extract<MapNetwork, { kind: "rivers" | "mountains" }>;
  flash: MapView["flash"];
  lang: Lang;
  /** Screen pixels for each map unit. */
  pixelsPerUnit: number;
  onSelect: (id: string) => void;
}

const DRAWN_LAST = ["missed", "learning", "weak", "known", "found", "target", "guess", "revealed"];

/** On-screen height, in pixels, under which a name would hide the place it names. */
const HIDDEN_BY_NAME = 36;
/** From the top of such a place to the middle of the name above it. */
const NAME_ABOVE = 14;

/** Where a name stands: in the middle of its place, but above a small one just missed. */
function nameSpot(id: string, state: RegionState, middle: Point, pixelsPerUnit: number): Point {
  const place = state === "revealed" || state === "guess" ? natureById(id) : null;
  if (!place) {
    return middle;
  }

  const [x0, top, x1, bottom] = place.box;
  const small = (bottom - top) * pixelsPerUnit < HIDDEN_BY_NAME;
  return small ? [(x0 + x1) / 2, top - NAME_ABOVE / pixelsPerUnit] : middle;
}

/** The rivers or the mountains over the country from space. It loads with their shapes, when a level needs them. */
export function MapNature({ network, flash, lang, pixelsPerUnit, onSelect }: MapNatureProps) {
  const { kind, labels, asked, picking } = network;
  const shapes = kind === "rivers" ? riverLines : mountainShapes;
  const places = network.places
    .flatMap(({ id, state }) => {
      const shape = shapes.get(id);
      return shape ? [{ id, state, ...shape }] : [];
    })
    .toSorted((a, b) => DRAWN_LAST.indexOf(a.state) - DRAWN_LAST.indexOf(b.state));

  const names = places
    .filter(({ id }) => labels.includes(id))
    .map(({ id, state, middle }) => {
      const text = placeName(id, lang);
      const spot = nameSpot(id, state, middle, pixelsPerUnit);
      const [x, y] = [spot[0] * pixelsPerUnit, spot[1] * pixelsPerUnit];
      return { id, state, spot, text, x, y, width: labelWidth(text), height: 15 };
    })
    // The latest answer first: it always has its name.
    .toSorted((a, b) => labels.indexOf(b.id) - labels.indexOf(a.id));
  const room = labelsWithRoom(names);

  const drawn = (className: string) =>
    places.map(({ id, state, path }) => (
      <path
        key={id}
        className={className}
        d={path}
        data-id={id}
        data-state={state}
        data-flash={flash?.regionId === id ? `${flash.kind}-${flash.nonce % 2}` : null}
      />
    ));

  return (
    <>
      {/* A dark band under the lines, which keeps them clear over the satellite image. */}
      <g className="map-nature-casing">{drawn("")}</g>
      <g>{drawn(kind === "rivers" ? "map-river" : "map-mountain")}</g>
      {names
        .filter(({ id }) => room.has(id))
        .map(({ id, state, spot: [x, y], text }) => (
          <MapLabel key={id} x={x} y={y} text={text} state={state} />
        ))}
      {picking && (
        <SnapPicker
          nearest={(at, reach) => {
            return kind === "rivers"
              ? nearestLine(places, asked, at, reach)
              : nearestArea(places, asked, at, reach);
          }}
          pixelsPerUnit={pixelsPerUnit}
          onPick={onSelect}
        />
      )}
    </>
  );
}
