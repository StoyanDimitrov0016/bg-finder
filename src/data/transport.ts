import { ROAD_KINDS, type RoadKind } from "./road-kinds";
import type { RailLine } from "./rail-lines";
import data from "./transport.json";

/*
 * The roads and train stations as places to ask about. Their lines on the map are in
 * transport-paths.json, which only the map loads, and only for these levels.
 */

export interface Road {
  id: string;
  kind: RoadKind;
  /** What its signs say: "A1", "E79", "6". */
  ref: string;
  nameBg: string;
  nameEn: string;
  aliases: string[];
  /** Bounding box: minX, minY, maxX, maxY. */
  box: [number, number, number, number];
}

export interface TrainStation {
  id: string;
  nameBg: string;
  nameEn: string;
  /** Where it is on the SVG map. */
  point: [number, number];
  /** The stations a train reaches next. */
  neighbors: string[];
  /** The main lines it is on, or on a branch of. */
  lines: string[];
}

const kindOf = (kind: string) => ROAD_KINDS.find((known) => known === kind) ?? "national";

const roads: Road[] = data.roads.map(({ box, kind, ...road }) => {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = box;
  return { ...road, kind: kindOf(kind), box: [x0, y0, x1, y1] };
});

export const trainStations: TrainStation[] = data.stations.map((raw) => {
  const { id, nameBg, nameEn, neighbors, lines } = raw;
  const [x = 0, y = 0] = raw.point;
  return { id, nameBg, nameEn, neighbors, lines, point: [x, y] };
});

const roadsById = new Map(roads.map((road) => [road.id, road]));
const stationsById = new Map(trainStations.map((station) => [station.id, station]));

export function roadById(id: string): Road | null {
  return roadsById.get(id) ?? null;
}

export function trainStationById(id: string): TrainStation | null {
  return stationsById.get(id) ?? null;
}

/** The roads of the chosen kinds; none chosen means all of them. */
export function roadsFor(kinds: RoadKind[]): Road[] {
  return kinds.length === 0 ? roads : roads.filter((road) => kinds.includes(road.kind));
}

/** The stations of the chosen lines; none chosen means all of them. */
export function trainStationsFor(chosen: RailLine[]): TrainStation[] {
  return chosen.length === 0
    ? trainStations
    : trainStations.filter(({ lines }) => chosen.some((line) => lines.includes(line)));
}

/** The two stations a line runs between. */
export function railEnds(line: RailLine): [string, string] {
  const [from = "", to = ""] = data.lines[line];
  return [from, to];
}
