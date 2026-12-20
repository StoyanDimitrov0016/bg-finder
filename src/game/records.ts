import { z } from "zod";
import { summarize } from "./engine";
import type { GameState, Settings } from "./state";
import { readStored, writeStored } from "~/lib/storage";

const BestRecordSchema = z.object({
  /** Right answers, or points in pinned city games. */
  correct: z.number().int().nonnegative(),
  ms: z.number().nonnegative(),
});

export type BestRecord = z.infer<typeof BestRecordSchema>;

/** One best result per way of playing: level, province, mode and time limit. */
export function recordKey(settings: Settings) {
  let scope = settings.level === "municipalities" ? (settings.scope ?? "all") : "all";
  if (settings.level === "cities") {
    scope = `${settings.minPopulation}:${settings.freeView ? "free" : "locked"}`;
  }

  return `best:${settings.level}:${scope}:${settings.mode}:${settings.timeLimit ?? "free"}`;
}

export function loadBest(key: string) {
  return readStored(key, BestRecordSchema);
}

export function saveBest(key: string, record: BestRecord) {
  writeStored(key, record);
}

/** Pinned city games are scored in points; the rest count right answers. */
export function isScored(settings: Settings) {
  return settings.level === "cities" && (settings.mode === "find" || settings.mode === "both");
}

export interface BestResult {
  /** This game's own result. */
  record: BestRecord;
  /** The best before this game. */
  previous: BestRecord | null;
  improved: boolean;
}

/** How a finished quiz compares with `previous`, the best played the same way before it. */
export function compareBest(state: GameState, previous: BestRecord | null): BestResult {
  const summary = summarize(state, state.endedAt ?? 0);
  const record = {
    correct: isScored(state.settings) ? summary.points : summary.correct,
    ms: summary.elapsedMs,
  };

  return { record, previous, improved: isBetter(record, previous) };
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
