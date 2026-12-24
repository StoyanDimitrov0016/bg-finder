import type { Mode, Settings } from "./state";

type Level = Settings["level"];

/** Kept apart from setup.ts, which needs the map: the room server checks modes too. */
const MODES: Record<Level, Mode[]> = {
  provinces: ["find", "name", "all", "route"],
  municipalities: ["find", "name", "all", "route"],
  plates: ["find", "name", "all"],
  cities: ["find", "name", "both", "all"],
  metro: ["find", "name", "all", "route"],
};

/** The modes a level plays, in the menu's order. */
export function modesFor(level: Level) {
  return MODES[level];
}

/** The mode, or "find" on a level that doesn't have it. */
export function modeOn(level: Level, mode: Mode): Mode {
  return MODES[level].includes(mode) ? mode : "find";
}
