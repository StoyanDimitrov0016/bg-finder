import { citiesFor } from "~/data/cities";
import { regionsFor } from "~/data/regions";
import { CITY_ROUND, type Mode, type Settings } from "./state";

type Level = Settings["level"];

/** Time limits for "name all"; cities play it untimed. */
const TIME_LIMITS: Record<Level, Array<number | null>> = {
  provinces: [null, 60, 120, 180],
  municipalities: [null, 300, 600, 900, 1200],
  plates: [null, 60, 120, 180],
  cities: [],
  metro: [null, 120, 240, 360],
};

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

/** Switching level keeps the mode when the new level has it, and drops the time limit. */
export function levelChange(settings: Settings, level: Level): Partial<Settings> {
  const mode = modesFor(level).includes(settings.mode) ? settings.mode : "find";
  return { level, mode, timeLimit: null };
}

/** How many places the settings play with. */
export function placeCount(settings: Settings) {
  return regionsFor(settings.level, settings.scope).length;
}

/** A route needs room: Sofia City is a single municipality. */
export function canRoute(settings: Settings) {
  return settings.level === "metro" || placeCount(settings) >= 4;
}

/** The time limits the menu offers for these settings: only "name all" has any. */
export function timeLimitsFor(settings: Settings) {
  return settings.mode === "all" ? TIME_LIMITS[settings.level] : [];
}

/** Cities: how many a game with these settings asks. */
export function cityRoundSize(settings: Settings) {
  const count = citiesFor(settings.minPopulation).length;
  return settings.mode === "all" ? count : Math.min(count, CITY_ROUND);
}
