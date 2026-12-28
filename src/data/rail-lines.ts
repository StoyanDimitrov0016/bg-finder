/** The nine main railway lines, by number. Apart from the stations: links check it too. */
export const RAIL_LINES = ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8", "L9"] as const;
export type RailLine = (typeof RAIL_LINES)[number];

/** What a line is called: the number alone. */
export function railNumber(line: RailLine) {
  return line.slice(1);
}
