import { type MapLine, lineOf } from "./lines";
import data from "./transport-paths.json";

/* The lines of the roads and railways. Import it only from what loads with the map's network. */

export interface Track {
  /** The stations at its two ends. */
  ends: [string, string];
  line: MapLine;
}

export const tracks: Track[] = Object.entries(data.tracks).map(([key, packed]) => {
  const [from = "", to = ""] = key.split("|");
  return { ends: [from, to], line: lineOf(packed) };
});

const roadLines = new Map(
  Object.entries(data.roads).map(([id, packed]) => [id, lineOf(packed)] as const),
);

export function roadLine(id: string): MapLine | null {
  return roadLines.get(id) ?? null;
}
