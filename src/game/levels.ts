import type { Level } from "~/data/regions";

/** The levels by what they are about, in the menu's order. */
export const LEVEL_GROUPS = {
  territory: ["provinces", "municipalities", "cities", "plates"],
  transport: ["roads", "trains", "metro"],
  nature: ["rivers", "mountains"],
} as const satisfies Record<string, Level[]>;

export type LevelGroup = keyof typeof LEVEL_GROUPS;

export function groupOf(level: Level): LevelGroup {
  const { transport, nature } = LEVEL_GROUPS;
  if (nature.some((each) => each === level)) {
    return "nature";
  }

  return transport.some((each) => each === level) ? "transport" : "territory";
}
