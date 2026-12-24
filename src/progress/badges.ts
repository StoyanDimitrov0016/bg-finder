import { summarize } from "~/game/engine";
import type { GameState, Settings } from "~/game/state";
import { type Progress, knownCount, levelOf } from "./progress";

/** The badges, in the order they are shown: roughly from the easiest to the hardest. */
export const BADGES = [
  "firstGame",
  "shortest",
  "bullseye",
  "platesPerfect",
  "provincesAll",
  "metroAll",
  "provincesFast",
  "week",
  "level10",
  "municipalities100",
  "month",
  "municipalitiesAll",
] as const;
export type Badge = (typeof BADGES)[number];

/** What a badge is decided by: the game just finished, and everything so far, this game included. */
interface Finished {
  state: GameState;
  progress: Progress;
  /** The daily challenge's days in a row. */
  streak: number;
}

/** A pin this close to the city wins its badge. */
const BULLSEYE_KM = 1;
const FAST_MS = 120_000;
const WEEK = 7;
const MONTH = 30;
const MUNICIPALITIES = { many: 100, all: 265 };

/** Whether every place of a level was answered right in one game, played as a whole. */
function answeredAll(state: GameState, level: Settings["level"]) {
  const { settings, kind, queue, regionIds } = state;
  const whole = settings.lines.length === 0 && queue.length === regionIds.length;
  return (
    settings.level === level &&
    kind === "free" &&
    !state.route &&
    whole &&
    summarize(state, state.now).missed.length === 0
  );
}

function namedAll(state: GameState, level: Settings["level"]) {
  return state.settings.mode === "all" && answeredAll(state, level);
}

const RULES: Record<Badge, (finished: Finished) => boolean> = {
  firstGame: ({ progress }) => progress.xp > 0,
  shortest: ({ state }) => {
    const stops = state.route ? state.route.path.length - 2 : 0;
    return state.endReason === "complete" && state.route?.guesses.length === stops;
  },
  bullseye: ({ state }) => {
    return Object.values(state.results).some(
      ({ distanceKm }) => distanceKm !== undefined && distanceKm <= BULLSEYE_KM,
    );
  },
  platesPerfect: ({ state }) => {
    const { firstTry, total } = summarize(state, state.now);
    return answeredAll(state, "plates") && firstTry === total;
  },
  provincesAll: ({ state }) => namedAll(state, "provinces"),
  metroAll: ({ state }) => namedAll(state, "metro"),
  provincesFast: ({ state }) => {
    return namedAll(state, "provinces") && summarize(state, state.now).elapsedMs <= FAST_MS;
  },
  week: ({ streak }) => streak >= WEEK,
  level10: ({ progress }) => levelOf(progress.xp).level >= 10,
  municipalities100: ({ progress }) => {
    return knownCount(progress, "municipalities") >= MUNICIPALITIES.many;
  },
  month: ({ streak }) => streak >= MONTH,
  municipalitiesAll: ({ progress }) => {
    return knownCount(progress, "municipalities") >= MUNICIPALITIES.all;
  },
};

/** The badges a finished game wins that the player doesn't have yet. */
export function newBadges(finished: Finished): Badge[] {
  return BADGES.filter((badge) => !finished.progress.badges[badge] && RULES[badge](finished));
}
