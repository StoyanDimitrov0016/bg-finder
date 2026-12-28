import { readLines } from "./lines";
import data from "./transport-paths.json";

/* The lines of the roads and railways. Import it only from what loads with the map's network. */

export interface Track {
  /** The stations at its two ends. */
  ends: [string, string];
  path: string;
}

const toPath = (corners: string[]) => `M${corners.join("L")}`;

export const tracks: Track[] = Object.entries(data.tracks).map(([key, packed]) => {
  const [from = "", to = ""] = key.split("|");
  return { ends: [from, to], path: readLines(packed).map(toPath).join("") };
});

export interface RoadLine {
  path: string;
  /** The middle of its longest stretch, where its sign stands. */
  middle: [number, number];
}

const roadLines = new Map(
  Object.entries(data.roads).map(([id, packed]): [string, RoadLine] => {
    const stretches = readLines(packed);
    const longest = stretches.reduce((a, b) => (b.length > a.length ? b : a));
    const [x = 0, y = 0] = (longest[Math.floor(longest.length / 2)] ?? "").split(" ").map(Number);
    return [id, { path: stretches.map(toPath).join(""), middle: [x, y] }];
  }),
);

export function roadLine(id: string): RoadLine | null {
  return roadLines.get(id) ?? null;
}
