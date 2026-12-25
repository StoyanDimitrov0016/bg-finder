import { z } from "zod";
import { readStored, removeStored, writeStored } from "~/lib/storage";
import {
  type DailyRecord,
  DailyRecordSchema,
  dailySeed,
  dailySettings,
  recordDaily,
} from "./daily";
import type { GameChange } from "./game-context";
import { dealGame } from "./new-game";
import type { GameAction } from "./reducer";
import { SavedRunSchema, runFits, savedRunOf, secondPassed } from "./saved-run";
import { type GameState, type MetroStyle, triesUsed } from "./state";

/*
 * What this browser keeps of the daily challenge: the last result with its streak, and today's
 * game from its first question on. Leaving in the middle goes on later; it never starts over.
 */

const RECORD_KEY = "daily";
const RUN_KEY = "daily-run";

const DailyRunSchema = z.object({
  day: z.string(),
  elapsedMs: z.number().nonnegative(),
  run: SavedRunSchema,
});

export function loadDaily() {
  return readStored(RECORD_KEY, DailyRecordSchema);
}

function loadRun(day: string) {
  const saved = readStored(RUN_KEY, DailyRunSchema);
  return saved?.day === day ? saved : null;
}

/** Whether the day's challenge was left in the middle. */
export function isDailyStarted(day: string) {
  return loadRun(day) !== null;
}

/** Starts the day's challenge, or goes on with it. */
export function dailyAction(day: string, metroStyle: MetroStyle, now: number): GameAction | null {
  const game = dealGame({
    kind: "daily",
    settings: dailySettings(day, metroStyle),
    seed: dailySeed(day),
    now,
    countdown: false,
  });
  if (!game) {
    return null;
  }

  const saved = loadRun(day);
  // After an update to the game's data the day may ask about other places: then it starts over.
  if (!saved || !runFits(game, saved.run)) {
    return { type: "started", game };
  }

  const resume = { run: saved.run, at: now };
  return { type: "started", game: { ...game, now: now - saved.elapsedMs, resume } };
}

function saveRun(day: string, state: GameState) {
  const elapsedMs = Math.max(0, state.now - state.startedAt);
  writeStored(RUN_KEY, { day, elapsedMs, run: savedRunOf(state) });
}

/**
 * Saves the day's challenge as it is played. Once over, saves its result and the streak, and
 * gives them back.
 */
export function keepDaily(day: string, change: GameChange): DailyRecord | null {
  const { previous, next, action } = change;
  if (next.kind !== "daily") {
    return null;
  }

  if (next.phase === "done") {
    if (previous.phase === "done") {
      return null;
    }

    const record = recordDaily(loadDaily(), day, next);
    writeStored(RECORD_KEY, record);
    removeStored(RUN_KEY);
    return record;
  }

  const moved = next.results !== previous.results || triesUsed(next) !== triesUsed(previous);
  if (moved || secondPassed(previous, next) || (action.type === "started" && !action.game.resume)) {
    saveRun(day, next);
  }

  return null;
}
