import { summarize } from "./engine";
import { COUNTDOWN_MS, type GameState } from "./state";
import { asksPeople } from "./modes";
import { isScored } from "./records";

/** The time left under this, on a timed game, warns the player. */
const LOW_TIME_MS = 15_000;

/** What the top bar shows while playing: progress, the score (points, or right answers) and the clock. */
export function scoreboard(state: GameState) {
  const route = state.route;
  const results = Object.values(state.results);
  const scored = isScored(state.settings);
  const answered = route ? route.guesses.length : results.length;
  const total = route ? route.maxGuesses : state.queue.length;
  const limitMs = state.settings.timeLimit ? state.settings.timeLimit * 1000 : null;
  const seconds = Math.floor((state.now - state.startedAt) / 1000);
  const elapsed = state.clockPending ? 0 : seconds * 1000;
  const clockMs = limitMs ? limitMs - elapsed : elapsed;

  return {
    answered,
    total,
    scored,
    score: scored
      ? results.reduce((sum, { points }) => sum + (points ?? 0), 0)
      : results.filter(({ correct }) => correct).length,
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
  let title: "allFound" | "allRight" | "timeUp" | null =
    state.endReason === "timeUp" ? "timeUp" : null;
  if (summary.correct === summary.total) {
    title = asksPeople(state.settings.mode) ? "allRight" : "allFound";
  }

  return {
    summary,
    scored: isScored(state.settings),
    title,
  };
}

/** How a finished route went. One given up has no title: the result shows it by itself. */
export function routeOutcome(state: GameState) {
  let title: "routeDone" | "outOfGuesses" | null =
    state.endReason === "outOfGuesses" ? "outOfGuesses" : null;
  if (state.endReason === "complete") {
    title = "routeDone";
  }

  return { title, elapsedMs: summarize(state, state.now).elapsedMs };
}
