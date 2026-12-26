import { cities } from "~/data/cities";
import { lines } from "~/data/metro";
import { mountains, rivers } from "~/data/nature";
import { roadsFor, trainStations } from "~/data/transport";
import { PLAIN_MAP } from "~/game/transport-view";
import type { MetroView } from "~/game/metro-view";
import type { MapPoint, MapView, RegionState } from "~/game/view";
import { NO_POINTS } from "~/game/view-parts";
import type { Grade, Progress } from "./progress";

/*
 * The maps as a picture of what the player knows: each place in the colour of its grade, and
 * the places never asked left plain.
 */

const STATES: Record<Grade, RegionState> = { 0: "weak", 1: "learning", 2: "known" };
const DOTS: Record<Grade, MapPoint["kind"]> = { 0: "missed", 1: "learning", 2: "found" };

type Places = Progress["places"]["metro"];

function statesOf(places: Places) {
  const states: Record<string, RegionState> = {};
  for (const [id, { grade }] of Object.entries(places)) {
    states[id] = STATES[grade];
  }

  return states;
}

function dotsOf(all: Array<Pick<MapPoint, "id" | "point">>, places: Places): MapPoint[] {
  return all.map(({ id, point }) => {
    const place = places[id];
    const kind = place ? DOTS[place.grade] : "city";
    return { id, point, kind, labelOf: place?.grade === 2 ? id : null };
  });
}

/** The country's map for every level but the metro. */
export function knowledgeMap(
  progress: Progress,
  level: Exclude<keyof Progress["places"], "metro">,
): MapView {
  if (level === "roads") {
    const states = statesOf(progress.places.roads);
    const roads = roadsFor([]).map(({ id }) => ({ id, state: states[id] ?? ("idle" as const) }));
    const labels = roads.filter(({ state }) => state === "known").map(({ id }) => id);
    const network = { kind: "roads", roads, labels, asked: null, picking: false } as const;
    return { ...PLAIN_MAP, ...NO_POINTS, network };
  }

  if (level === "trains") {
    const points = dotsOf(trainStations, progress.places.trains);
    return {
      ...PLAIN_MAP,
      ...NO_POINTS,
      points,
      network: {
        kind: "railways",
        travelled: [],
        stations: trainStations.map(({ id }) => id),
        picked: null,
      },
    };
  }

  if (level === "rivers" || level === "mountains") {
    const states = statesOf(progress.places[level]);
    const all = level === "rivers" ? rivers : mountains;
    const places = all.map(({ id }) => ({ id, state: states[id] ?? ("idle" as const) }));
    const labels = places.filter(({ state }) => state === "known").map(({ id }) => id);
    const network = { kind: level, places, labels, asked: null, picking: false };
    return { ...PLAIN_MAP, ...NO_POINTS, imagery: true, network };
  }

  const view: MapView = {
    interactive: level === "municipalities" ? "municipalities" : "provinces",
    states: level === "cities" ? {} : statesOf(progress.places[level]),
    labels: [],
    forcedLabels: [],
    labelKind: level === "plates" ? "plate" : "name",
    blank: false,
    focus: null,
    flash: null,
    ...NO_POINTS,
  };
  if (level !== "cities") {
    return view;
  }

  return { ...view, points: dotsOf(cities, progress.places.cities) };
}

export function knowledgeMetro(progress: Progress): MetroView {
  return {
    lines: lines.map((line) => line.id),
    states: statesOf(progress.places.metro),
    labels: [],
    hoverNames: true,
    flash: null,
    picking: false,
    frameKey: "knowledge",
    focus: [],
  };
}
