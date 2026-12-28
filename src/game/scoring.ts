import { CITY_ROUND, PEOPLE_ROUND, type Settings } from "./state";

/*
 * What an answer is worth, in one place: the game counts with these, and rooms work out from them
 * what a score can be, any game's (src/room/protocol.ts) and their own (possible-progress.ts).
 */

/** Points for a pin on the spot; they halve about every 20 km. */
export const PIN_POINTS = 1000;
/** Points for the right name in "both" mode. */
export const NAME_POINTS = 500;
/** Points for the exact number in "estimate". */
export const ESTIMATE_POINTS = 1000;
/** A finished route scores this less its guesses, so fewer guesses rank higher; others score 0. */
export const ROUTE_SCORE = 1000;
/** Quicker than anyone clicks or types one answer after another. */
export const FASTEST_ANSWER_MS = 200;

/** The most points any game can give: only short rounds are scored in points. */
export const MOST_POINTS = Math.max(CITY_ROUND, PEOPLE_ROUND) * (PIN_POINTS + NAME_POINTS);

/** Pinned city games and estimates are scored in points; the rest count right answers. */
export function isScored({ level, mode }: Settings) {
  return mode === "estimate" || (level === "cities" && (mode === "find" || mode === "both"));
}

/** The most one answer can add to the score. */
export function bestAnswer(settings: Settings) {
  if (!isScored(settings)) {
    return 1;
  }

  if (settings.mode === "estimate") {
    return ESTIMATE_POINTS;
  }

  return settings.mode === "both" ? PIN_POINTS + NAME_POINTS : PIN_POINTS;
}
