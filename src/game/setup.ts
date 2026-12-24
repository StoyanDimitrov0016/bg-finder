import { citiesFor } from "~/data/cities";
import { type MetroLine, lines, stationsFor } from "~/data/metro";
import { provinces, regionsFor } from "~/data/regions";
import { CITY_ROUND, type Mode, ROUND_SIZES, type Settings } from "./state";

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

/** Longer than this, "find" and "name" are first offered as a short round. */
const LONG_GAME = 100;

/** Switching level keeps the mode when the new level has it, and drops the time limit. */
export function levelChange(settings: Settings, level: Level): Partial<Settings> {
  const mode = modesFor(level).includes(settings.mode) ? settings.mode : "find";
  const long = placeCount({ ...settings, level }) > LONG_GAME;
  return { level, mode, timeLimit: null, roundSize: long ? 20 : null };
}

/** Switching mode drops the time limit where it doesn't apply, so nothing hidden ends a game. */
export function modeChange(settings: Settings, mode: Mode): Partial<Settings> {
  return { mode, timeLimit: mode === "all" ? settings.timeLimit : null };
}

/** How many places a game with these settings plays with. */
export function placeCount(settings: Settings) {
  if (settings.level === "metro") {
    return stationsFor(settings.lines).length;
  }

  if (settings.level === "cities") {
    return cityRoundSize(settings);
  }

  return regionsFor(settings.level, settings.provinces).length;
}

/** The round lengths the menu offers: those shorter than everything, then everything (null). */
export function roundSizesFor(settings: Settings) {
  const asks = settings.mode === "find" || settings.mode === "name";
  if (!asks || settings.level === "cities") {
    return [];
  }

  const count = placeCount(settings);
  const shorter = ROUND_SIZES.filter((size) => size < count);
  return shorter.length > 0 ? [...shorter, null] : [];
}

/** The short round these settings play; null when they ask about every place. */
export function roundOf(settings: Settings) {
  return roundSizesFor(settings).find((size) => size === settings.roundSize) ?? null;
}

/** How many questions a game with these settings asks. */
export function questionCount(settings: Settings) {
  return roundOf(settings) ?? placeCount(settings);
}

/** Adds or removes one of a set of choices. Choosing all of them is the same as choosing none. */
function toggle<T extends string>(chosen: T[], item: T, count: number): T[] {
  const next = chosen.includes(item) ? chosen.filter((c) => c !== item) : [...chosen, item];
  return next.length === count ? [] : next.toSorted();
}

export function toggleProvince(settings: Settings, id: string): Partial<Settings> {
  return { provinces: toggle(settings.provinces, id, provinces.length) };
}

export function toggleLine(settings: Settings, id: MetroLine): Partial<Settings> {
  return { lines: toggle(settings.lines, id, lines.length) };
}

/** A route needs room: Sofia City is a single municipality. */
export function canRoute(settings: Settings) {
  return placeCount(settings) >= 4;
}

/** Whether these settings can be dealt: only a route can ask for more room than there is. */
export function canStart(settings: Settings) {
  return settings.mode !== "route" || canRoute(settings);
}

/** The time limits the menu offers for these settings: only "name all" has any. */
export function timeLimitsFor(settings: Settings) {
  return settings.mode === "all" ? TIME_LIMITS[settings.level] : [];
}

/** Cities: how many a game with these settings asks. */
function cityRoundSize(settings: Settings) {
  const count = citiesFor(settings.minPopulation).length;
  return settings.mode === "all" ? count : Math.min(count, CITY_ROUND);
}
