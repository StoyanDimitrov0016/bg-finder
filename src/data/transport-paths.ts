import { readLines } from "./lines";
import data from "./transport-paths.json";

/* The lines of the roads and railways. Import it only from what loads with the map's network. */

export interface Track {
  /** The stations at its two ends. */
  ends: [string, string];
  path: string;
  stretches: Array<Array<[number, number]>>;
}

const toPath = (corners: string[]) => `M${corners.join("L")}`;

function toPoint(corner: string): [number, number] {
  const [x = 0, y = 0] = corner.split(" ").map(Number);
  return [x, y];
}

export const tracks: Track[] = Object.entries(data.tracks).map(([key, packed]) => {
  const [from = "", to = ""] = key.split("|");
  const lines = readLines(packed);
  return {
    ends: [from, to],
    path: lines.map(toPath).join(""),
    stretches: lines.map((line) => line.map(toPoint)),
  };
});

export interface RoadLine {
  /** The corners of each of its stretches. */
  stretches: Array<Array<[number, number]>>;
  path: string;
  /** The middle of its longest stretch, where its sign stands. */
  middle: [number, number];
}

const roadLines = new Map(
  Object.entries(data.roads).map(([id, packed]): [string, RoadLine] => {
    const lines = readLines(packed);
    const stretches = lines.map((line) => line.map(toPoint));
    const longest = stretches.reduce((a, b) => (b.length > a.length ? b : a));
    const middle = longest[Math.floor(longest.length / 2)] ?? [0, 0];
    return [id, { stretches, path: lines.map(toPath).join(""), middle }];
  }),
);

export function roadLine(id: string): RoadLine | null {
  return roadLines.get(id) ?? null;
}
