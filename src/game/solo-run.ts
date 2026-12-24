import { z } from "zod";
import { readStored, removeStored, writeStored } from "~/lib/storage";
import type { GameChange } from "./game-context";
import { dealGame } from "./new-game";
import type { GameAction, NewGame } from "./reducer";
import { type SavedRun, SavedRunSchema, savedRunOf } from "./saved-run";
import { sameLink } from "./search";
import { SettingsSchema } from "./settings-schema";
import type { GameState, Settings } from "./state";

/*
 * A solo game in progress, kept in the browser after every answer, so closing the page doesn't
 * lose it. The deal isn't saved: the settings and the seed deal the same game again.
 */

const RUN_KEY = "solo-run";

const SoloRunSchema = z.object({
  kind: z.enum(["free", "practice"]),
  settings: SettingsSchema,
  menu: SettingsSchema.nullable(),
  seed: z.number().int(),
  /** Practice: the places it asks about, which no seed can tell. */
  only: z.array(z.string()).nullable(),
  /** The time played; the clock stands still while the game is closed. */
  elapsedMs: z.number().nonnegative(),
  /** How many questions (or a route's guesses) the whole game has. */
  total: z.number().int(),
  run: SavedRunSchema,
});
export type SoloRun = z.infer<typeof SoloRunSchema>;

export function soloRunOf(state: GameState): SoloRun {
  return {
    kind: state.kind,
    settings: state.settings,
    menu: state.menu,
    seed: state.seed,
    only: state.kind === "practice" ? state.queue : null,
    elapsedMs: state.clockPending ? 0 : Math.max(0, state.now - state.startedAt),
    total: state.route ? state.route.maxGuesses : state.queue.length,
    run: savedRunOf(state),
  };
}

/** Keeps the saved run in line with the game: written as it moves on, gone once it's over. */
export function keepRun({ previous, next, action }: GameChange) {
  if (next.phase !== "playing") {
    if (previous.phase === "playing" || action.type === "started") {
      removeStored(RUN_KEY);
    }
    return;
  }

  if (action.type === "started") {
    if (!action.game.resume) {
      removeStored(RUN_KEY);
    }
    return;
  }

  const moved = next.results !== previous.results || next.route !== previous.route;
  if (moved || next.tries !== previous.tries) {
    writeStored(RUN_KEY, soloRunOf(next));
  }
}

/** The unfinished game this browser has for these settings; another link's game isn't offered. */
export function loadSoloRun(settings: Settings) {
  const saved = readStored(RUN_KEY, SoloRunSchema);
  return saved && sameLink(saved.menu ?? saved.settings, settings) ? saved : null;
}

export function forgetSoloRun() {
  removeStored(RUN_KEY);
}

/** Whether a run is of this deal: an update to the game's data can change what a seed deals. */
function runFits(game: NewGame, run: SavedRun) {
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

/** The action that goes on with a saved game, or null when it can't be dealt any more. */
export function resumeAction(saved: SoloRun, now: number): GameAction | null {
  const { kind, settings, menu, seed, only, run, elapsedMs } = saved;
  const game = dealGame({
    kind,
    settings,
    menu,
    seed,
    only,
    now: now - elapsedMs,
    countdown: false,
    resume: { run, at: now },
  });
  return game && runFits(game, run) ? { type: "started", game } : null;
}
