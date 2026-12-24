import { useSyncExternalStore } from "react";
import { loadDaily } from "~/game/daily-run";
import type { GameChange } from "~/game/game-context";
import { readStored, writeStored } from "~/lib/storage";
import { type Badge, newBadges } from "./badges";
import { NO_PROGRESS, type Progress, ProgressSchema, learn, levelOf, xpFor } from "./progress";

/*
 * The player's progress, shared by every component and kept in this browser. Only
 * recordProgress changes it, after each answer and at the end of a game.
 */

const PROGRESS_KEY = "progress";

/** What the last finished game brought. */
interface Award {
  xp: number;
  /** The level it reached, if it is a new one. */
  newLevel: number | null;
  badges: Badge[];
}

interface Snapshot {
  progress: Progress;
  award: Award | null;
}

let snapshot: Snapshot | null = null;
const listeners = new Set<() => void>();

function load() {
  return readStored(PROGRESS_KEY, ProgressSchema) ?? NO_PROGRESS;
}

function current(): Snapshot {
  snapshot ??= { progress: load(), award: null };
  return snapshot;
}

function change(next: Snapshot) {
  if (next.progress !== current().progress) {
    writeStored(PROGRESS_KEY, next.progress);
  }

  snapshot = next;
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return function unsubscribe() {
    listeners.delete(listener);
  };
}

/** The progress so far, and what the last game added to it. */
export function useProgress() {
  return useSyncExternalStore(subscribe, current);
}

/** Counts what an action changed in the game: places learned, then the finished game's award. */
export function recordProgress({ previous, next, action }: GameChange) {
  const finished = next.phase === "done" && previous.phase !== "done";
  const starting = action.type === "started";
  if (starting && !finished) {
    change({ ...current(), award: null });
    return;
  }

  // Answers restored after a reload were counted when they were given.
  const answered = !starting && next.results !== previous.results;
  if (!answered && !finished) {
    return;
  }

  // Read again: another tab may have added to it.
  const before = load();
  const learned = starting ? before : learn(before, previous, next);
  if (!finished) {
    change({ progress: learned, award: null });
    return;
  }

  const xp = xpFor(next);
  const progress = { ...learned, xp: learned.xp + xp };
  const badges = newBadges({ state: next, progress, streak: loadDaily()?.streak ?? 0 });
  const won = Object.fromEntries(badges.map((badge) => [badge, next.now]));
  const reached = levelOf(progress.xp).level;
  change({
    progress: { ...progress, badges: { ...progress.badges, ...won } },
    award: { xp, newLevel: reached > levelOf(before.xp).level ? reached : null, badges },
  });
}
