import { summarize } from "./engine";
import { COUNTDOWN_MS, type GameState } from "./state";
import { isScored } from "./records";

/** The time left under this, on a timed game, warns the player. */
const LOW_TIME_MS = 15_000;

/** What the top bar shows while playing: progress, right answers and the clock. */
export function scoreboard(state: GameState) {
  const route = state.route;
  const answered = route ? route.guesses.length : Object.keys(state.results).length;
  const total = route ? route.maxGuesses : state.queue.length;
  const limitMs = state.settings.timeLimit ? state.settings.timeLimit * 1000 : null;
  const seconds = Math.floor((state.now - state.startedAt) / 1000);
  const elapsed = state.clockPending ? 0 : seconds * 1000;
  const clockMs = limitMs ? limitMs - elapsed : elapsed;

  return {
    answered,
    total,
    correct: Object.values(state.results).filter((r) => r.correct).length,
    progress: total ? answered / total : 0,
    clockMs,
    lowTime: limitMs !== null && clockMs < LOW_TIME_MS,
  };
}

/** The countdown's number: 3, 2, then 1. */
export function countdownLeft(state: GameState) {
  return Math.max(1, Math.ceil((state.startedAt + COUNTDOWN_MS - state.now) / 1000));
}

/** How a finished quiz went, for the result panel. */
export function quizOutcome(state: GameState) {
  const summary = summarize(state, state.endedAt ?? 0);
  // Only what the score doesn't say by itself.
  let title: "allFound" | "timeUp" | null = state.endReason === "timeUp" ? "timeUp" : null;
  if (summary.correct === summary.total) {
    title = "allFound";
  }

  return {
    summary,
    // Pinned city games are scored in points; the rest count right answers.
    scored: isScored(state.settings),
    title,
  };
}

/** A finished route's title; null for one given up, which the result shows by itself. */
export function routeOutcome(state: GameState) {
  if (state.endReason === "complete") {
    return "routeDone";
  }

  return state.endReason === "outOfGuesses" ? "outOfGuesses" : null;
}
