import type { Mode, Settings } from "./state";

type Level = Settings["level"];

/** Kept apart from setup.ts, which needs the map. */
const MODES: Record<Level, Mode[]> = {
  provinces: ["find", "name", "all", "route", "compare", "estimate"],
  municipalities: ["find", "name", "all", "route", "compare", "estimate"],
  plates: ["find", "name", "all"],
  cities: ["find", "name", "both", "all", "compare", "estimate"],
  roads: ["find", "name"],
  trains: ["find", "name", "all", "route"],
  metro: ["find", "name", "all", "route"],
  rivers: ["find", "name", "all"],
  mountains: ["find", "name", "all"],
};

/** The modes a level plays, in the menu's order. */
export function modesFor(level: Level) {
  return MODES[level];
}

/** The modes about how many people live somewhere, not about where it is. */
export function asksPeople(mode: Mode) {
  return mode === "compare" || mode === "estimate";
}

/** Whether a game shows its places from above, on the satellite image. */
export function seesCity({ level, mode }: Pick<Settings, "level" | "mode">) {
  return level === "cities" && (mode === "find" || mode === "name" || mode === "both");
}

/** The mode, or "find" on a level that doesn't have it. */
export function modeOn(level: Level, mode: Mode): Mode {
  return MODES[level].includes(mode) ? mode : "find";
}
