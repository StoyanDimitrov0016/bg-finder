import { z } from "zod";
import { summarize } from "./engine";
import { asksPeople } from "./modes";
import { roundOf } from "./setup";
import type { BestRecord, BestResult, GameState, Settings } from "./state";
import { readStored, writeStored } from "~/lib/storage";

const BestRecordSchema: z.ZodType<BestRecord> = z.object({
  correct: z.number().int().nonnegative(),
  ms: z.number().nonnegative(),
});

/** One best result per way of playing: level, places, mode, time limit and a short round. */
export function recordKey(settings: Settings) {
  // One province alone gives the key it had when a game took only one, so old bests still count.
  let scope = "all";
  if (settings.level === "municipalities" && settings.provinces.length > 0) {
    scope = settings.provinces.join(".");
  }
  if (settings.level === "metro" && settings.lines.length > 0) {
    scope = settings.lines.join(".");
  }
  if (settings.level === "cities") {
    const view = settings.freeView ? "free" : "locked";
    scope = String(settings.minPopulation);
    // How the satellite image moves says nothing about a game without one.
    scope += asksPeople(settings.mode) ? "" : `:${view}`;
  }

  const key = `best:${settings.level}:${scope}:${settings.mode}:${settings.timeLimit ?? "free"}`;
  const round = roundOf(settings);
  return round ? `${key}:${round}` : key;
}

/** Practice is easier than a whole game, the daily keeps its own result, a route has none. */
export function keepsBest(state: GameState) {
  return state.kind === "free" && !state.route;
}

export function loadBest(key: string) {
  return readStored(key, BestRecordSchema);
}

export function saveBest(key: string, record: BestRecord) {
  writeStored(key, record);
}

/** Pinned city games and estimates are scored in points; the rest count right answers. */
export function isScored({ level, mode }: Settings) {
  return mode === "estimate" || (level === "cities" && (mode === "find" || mode === "both"));
}

/** How a finished quiz compares with `previous`, the best played the same way before it. */
export function compareBest(state: GameState, previous: BestRecord | null): BestResult {
  const summary = summarize(state, state.endedAt ?? 0);
  const record = {
    correct: isScored(state.settings) ? summary.points : summary.correct,
    ms: summary.elapsedMs,
  };

  // The same score, and played to the end: giving up sooner isn't faster.
  const raced = previous?.correct === record.correct && state.endReason === "complete";
  return {
    record,
    previous,
    improved: isBetter(record, previous),
    behindMs: previous && raced ? record.ms - previous.ms : null,
  };
}

/** More right answers win; on a tie, the faster game. */
function isBetter(record: BestRecord, best: BestRecord | null) {
  if (record.correct === 0) {
    return false;
  }

  if (!best) {
    return true;
  }

  return record.correct > best.correct || (record.correct === best.correct && record.ms < best.ms);
}
