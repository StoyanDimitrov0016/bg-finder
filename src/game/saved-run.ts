import { z } from "zod";
import type { NewGame } from "./reducer";
import type { GameState } from "./state";

const ResultSchema = z.object({
  correct: z.boolean(),
  tries: z.number(),
  distanceKm: z.number().exactOptional(),
  points: z.number().exactOptional(),
  guess: z.number().exactOptional(),
});

/** How far a player got in a dealt game: with its settings and seed, enough to go on after a reload. */
export const SavedRunSchema = z.object({
  index: z.number().int().nonnegative(),
  tries: z.number().int().nonnegative(),
  /** Missing in runs saved before there was this hint. */
  townsShown: z.boolean().default(false),
  results: z.record(z.string(), ResultSchema),
  /** A route's guesses. */
  guesses: z.array(z.string()),
});
export type SavedRun = z.infer<typeof SavedRunSchema>;

/** The run to save. A question whose answer is on screen is over, so the next one opens it. */
export function savedRunOf(state: GameState): SavedRun {
  return {
    index: state.revealing ? state.index + 1 : state.index,
    tries: state.revealing ? 0 : state.tries,
    townsShown: !state.revealing && state.townsShown,
    results: state.results,
    guesses: state.route?.guesses ?? [],
  };
}

/** Whether another second of play has passed: time for a run's clock to be saved again. */
export function secondPassed(previous: GameState, next: GameState) {
  return !next.clockPending && secondsPlayed(next) !== secondsPlayed(previous);
}

function secondsPlayed(state: GameState) {
  return Math.floor((state.now - state.startedAt) / 1000);
}

/** Whether a run is of this deal: an update to the game's data can change what a seed deals. */
export function runFits(game: NewGame, run: SavedRun) {
  const answered = Object.keys(run.results);
  if (game.route) {
    return run.guesses.every((id) => game.regionIds.includes(id));
  }

  if (game.settings.mode === "all") {
    return answered.every((id) => game.queue.includes(id));
  }

  const asked = new Set(game.queue.slice(0, run.index));
  return answered.length === asked.size && answered.every((id) => asked.has(id));
}
