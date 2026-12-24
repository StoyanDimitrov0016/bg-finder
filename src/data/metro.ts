import { MissingMetroLineError } from "./data.errors";
import data from "./metro.json";

/** The four lines, as Sofia knows them: M1 red, M2 blue, M3 green, M4 yellow. */
export type MetroLine = "M1" | "M2" | "M3" | "M4";

export interface Station {
  id: string;
  nameBg: string;
  nameEn: string;
  /** Other names people type: a short form, the operator's or the boulevard's name. */
  aliases: string[];
  lonLat: [number, number];
  lines: MetroLine[];
  /** Stations a train reaches next, and those a passage leads to (Serdika and Serdika II). */
  neighbors: string[];
  transfers: string[];
}

interface Segment {
  from: string;
  to: string;
  /** The track between the two, as [lon, lat] points (OpenStreetMap's, simplified). */
  shape: Array<[number, number]>;
}

export interface Line {
  id: MetroLine;
  color: string;
  /** The track, from each station to the next. */
  segments: Segment[];
}

function isLine(id: string): id is MetroLine {
  return id === "M1" || id === "M2" || id === "M3" || id === "M4";
}

export const stations: Station[] = data.stations.map((raw) => ({
  id: raw.id,
  nameBg: raw.nameBg,
  nameEn: raw.nameEn,
  aliases: raw.aliases,
  lonLat: [raw.lonLat[0] ?? 0, raw.lonLat[1] ?? 0],
  lines: raw.lines.filter(isLine),
  // A route may change lines through a passage, so transfers count as neighbours.
  neighbors: [...raw.neighbors, ...raw.transfers],
  transfers: raw.transfers,
}));

export const lines: Line[] = data.lines.flatMap((raw) => {
  if (!isLine(raw.id)) {
    return [];
  }

  const segments = raw.segments.map((segment) => ({
    from: segment.from,
    to: segment.to,
    shape: segment.shape.map((point): [number, number] => [point[0] ?? 0, point[1] ?? 0]),
  }));
  return [{ id: raw.id, color: raw.color, segments }];
});

const byId = new Map(stations.map((station) => [station.id, station]));

/** One of the four lines; they are all in the generated data. */
export function lineById(id: MetroLine): Line {
  const line = lines.find((candidate) => candidate.id === id);
  if (!line) {
    throw new MissingMetroLineError(id);
  }

  return line;
}

/** The stations on the chosen lines; none chosen means all of them. */
export function stationsFor(lineIds: MetroLine[]): Station[] {
  if (lineIds.length === 0) {
    return stations;
  }

  return stations.filter((station) => station.lines.some((line) => lineIds.includes(line)));
}

export function stationById(id: string): Station | null {
  return byId.get(id) ?? null;
}

export function stationName(station: Station, lang: "bg" | "en") {
  return lang === "bg" ? station.nameBg : station.nameEn;
}
