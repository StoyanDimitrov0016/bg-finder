import { plateLabel } from "~/data/plates";
import { type Region, regionById, regionName } from "~/data/regions";
import type { MapView } from "~/game/view";
import type { Lang } from "~/lib/i18n";
import { shortNumber } from "~/lib/numbers";
import { labelsWithRoom } from "./label-room";
import { MapLabel, labelFits, labelWidth } from "./map-label";
import { MAP_PLATE_WIDTH, MapPlate } from "./map-plate";

interface RegionLabelsProps {
  view: MapView;
  lang: Lang;
  /** Screen pixels for each map unit: which labels fit depends on the zoom. */
  pixelsPerUnit: number;
}

/** What is written on the regions: names, plates, or how many people live there. */
export function RegionLabels({ view, lang, pixelsPerUnit }: RegionLabelsProps) {
  const regions = [...new Set(view.labels)].map(regionById).filter((region) => region !== null);
  const widthOf = (region: Region) => (region.box[2] - region.box[0]) * pixelsPerUnit;

  if (view.labelKind === "people") {
    return <PeopleLabels regions={regions} view={view} lang={lang} pixelsPerUnit={pixelsPerUnit} />;
  }

  return regions.map((region) => {
    const plate = view.plates[region.id];
    const state = view.states[region.id] ?? "idle";
    const [x, y] = region.label;
    if (plate && widthOf(region) >= MAP_PLATE_WIDTH * 0.95) {
      return <MapPlate key={region.id} x={x} y={y} plate={plate} state={state} />;
    }

    // Where a round's plate doesn't fit, write the code that plate used.
    const name = view.labelKind === "plate" ? plateLabel(region.id) : regionName(region, lang);
    const text = plate ? plate.code : name;
    const fits = view.forcedLabels.includes(region.id) || labelFits(text, widthOf(region));
    return fits && <MapLabel key={region.id} x={x} y={y} text={text} state={state} />;
  });
}

const LINE_HEIGHT = 15;

interface PeopleLabelsProps extends RegionLabelsProps {
  regions: Region[];
}

/** Names with a number under them; the number alone where only it fits, and never one over another. */
function PeopleLabels({ regions, view, lang, pixelsPerUnit }: PeopleLabelsProps) {
  const forced = new Set(view.forcedLabels);
  const labels = regions
    .map((region) => {
      const people = view.people[region.id];
      const count = people ? shortNumber(people, lang) : null;
      const name = regionName(region, lang);
      const width = (region.box[2] - region.box[0]) * pixelsPerUnit;
      const named = forced.has(region.id) || labelFits(name, width);
      return {
        region,
        text: named ? name : count,
        // The dock already says the number of a place in question.
        detail: named && !forced.has(region.id) ? count : null,
        fits: named || (count !== null && labelFits(count, width)),
        rank: forced.has(region.id) ? Infinity : region.population,
      };
    })
    .filter(({ fits }) => fits)
    .toSorted((a, b) => b.rank - a.rank);
  const room = labelsWithRoom(
    labels.map(({ region, text, detail }) => ({
      id: region.id,
      x: region.label[0] * pixelsPerUnit,
      y: region.label[1] * pixelsPerUnit,
      width: labelWidth(text ?? ""),
      height: detail ? LINE_HEIGHT * 2 : LINE_HEIGHT,
    })),
  );

  return labels
    .filter(({ region }) => room.has(region.id))
    .map(({ region, text, detail }) => (
      <MapLabel
        key={region.id}
        x={region.label[0]}
        y={region.label[1]}
        text={text ?? ""}
        detail={detail}
        state={view.states[region.id] ?? "idle"}
      />
    ));
}
