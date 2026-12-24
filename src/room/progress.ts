import { isScored } from "~/game/records";
import type { GameState } from "~/game/state";
import type { Progress } from "./protocol";

/** A finished route scores this less its guesses, so fewer guesses rank higher; others score 0. */
const ROUTE_SCORE = 1000;

/** A game as one number to rank by, and how far along it is. */
export function progressOf(state: GameState): Progress {
  if (state.route) {
    const answered = state.route.guesses.length;
    return { answered, score: state.endReason === "complete" ? ROUTE_SCORE - answered : 0 };
  }

  const results = Object.values(state.results);
  const correct = results.filter((result) => result.correct).length;
  const points = results.reduce((sum, result) => sum + (result.points ?? 0), 0);
  // Giving up marks the rest as missed; they were not answered.
  const asked = Math.min(state.index + (state.revealing ? 1 : 0), state.queue.length);
  return {
    answered: state.settings.mode === "all" ? correct : asked,
    score: isScored(state.settings) ? points : correct,
  };
}
