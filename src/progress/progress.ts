import { z } from "zod";
import { type Summary, summarize } from "~/game/engine";
import { asksPeople } from "~/game/modes";
import { isScored } from "~/game/scoring";
import type { GameState, Result } from "~/game/state";
import type { Level } from "~/data/regions";

/*
 * What a player has built up in this browser: experience, badges, and how well they know each
 * place. Pure functions; progress-store.ts keeps the value and shares it with the components.
 */

/** How well a place is known: 0 missed last time, 1 on the way, 2 known. */
export type Grade = 0 | 1 | 2;

const PlaceSchema = z.object({
  grade: z.literal([0, 1, 2]),
  /** When it was last asked. */
  at: z.number(),
});
const PlacesSchema = z.record(z.string(), PlaceSchema);
type Places = z.infer<typeof PlacesSchema>;

const NO_PLACES = {
  provinces: {},
  municipalities: {},
  plates: {},
  cities: {},
  roads: {},
  trains: {},
  metro: {},
  rivers: {},
  mountains: {},
};

export const ProgressSchema = z.object({
  xp: z.number().int().nonnegative().catch(0),
  /** Each badge won, with when. */
  badges: z.record(z.string(), z.number()).catch({}),
  places: z
    .object({
      provinces: PlacesSchema.catch({}),
      municipalities: PlacesSchema.catch({}),
      plates: PlacesSchema.catch({}),
      cities: PlacesSchema.catch({}),
      roads: PlacesSchema.catch({}),
      trains: PlacesSchema.catch({}),
      metro: PlacesSchema.catch({}),
      rivers: PlacesSchema.catch({}),
      mountains: PlacesSchema.catch({}),
    })
    .catch(NO_PLACES),
});
export type Progress = z.infer<typeof ProgressSchema>;

export const NO_PROGRESS: Progress = {
  xp: 0,
  badges: {},
  places: NO_PLACES,
};

/** Right at once is a step up, right after a miss is on the way, and a miss starts over. */
function gradeAfter(before: Grade | null, result: Result): Grade {
  if (!result.correct) {
    return 0;
  }

  if (result.tries > 1) {
    return 1;
  }

  return before === null || before === 0 ? 1 : 2;
}

/**
 * What is known after an answer: where places are, so games about their people don't count. "Name all" only adds what was named: the rest of the map is not
 * unknown just because the time ran out or the player gave up.
 */
export function learn(progress: Progress, previous: GameState, next: GameState): Progress {
  if (previous.results === next.results || next.route || asksPeople(next.settings.mode)) {
    return progress;
  }

  const { level } = next.settings;
  const places = progress.places[level];
  const recall = next.settings.mode === "all";
  const learned: Places = { ...places };
  for (const [id, result] of Object.entries(next.results)) {
    const asked = result.correct || (!recall && next.endReason !== "gaveUp");
    if (!previous.results[id] && asked) {
      learned[id] = { grade: gradeAfter(places[id]?.grade ?? null, result), at: next.now };
    }
  }

  return { ...progress, places: { ...progress.places, [level]: learned } };
}

const XP = {
  firstTry: 10,
  later: 5,
  /** Naming all from memory: each place. */
  named: 5,
  /** More or fewer: half of them are right by luck. */
  compared: 5,
  /** Points are divided by this. */
  pointsPer: 100,
  /** Each stop of a finished route. */
  stop: 10,
  /** Finishing the day's challenge. */
  daily: 50,
} as const;

/** The experience a finished game is worth. */
export function xpFor(state: GameState): number {
  const bonus = state.kind === "daily" ? XP.daily : 0;
  if (state.route) {
    return state.endReason === "complete" ? (state.route.path.length - 2) * XP.stop : 0;
  }

  const summary: Summary = summarize(state, state.now);
  if (isScored(state.settings)) {
    return bonus + Math.round(summary.points / XP.pointsPer);
  }

  if (state.settings.mode === "all") {
    return summary.correct * XP.named;
  }

  if (state.settings.mode === "compare") {
    return bonus + summary.correct * XP.compared;
  }

  return bonus + summary.firstTry * XP.firstTry + (summary.correct - summary.firstTry) * XP.later;
}

/** The experience each level takes grows by this much: 100, 200, 300... */
const LEVEL_STEP = 100;

/** The player's level, and how far along the next one is. */
export function levelOf(xp: number) {
  let level = 1;
  let into = xp;
  while (into >= level * LEVEL_STEP) {
    into -= level * LEVEL_STEP;
    level += 1;
  }

  return { level, into, needed: level * LEVEL_STEP };
}

/** How many of a level's places are known, on the way, and missed last time. */
export function gradeCounts(progress: Progress, level: Level) {
  const grades = Object.values(progress.places[level]).map((place) => place.grade);
  const having = (grade: Grade) => grades.filter((each) => each === grade).length;
  return { known: having(2), learning: having(1), missed: having(0) };
}

/** How many of these places the player knows. */
export function knownCount(progress: Progress, level: Level) {
  return Object.values(progress.places[level]).filter((place) => place.grade === 2).length;
}

/** How many questions a practice of weak spots has. */
const WEAK_ROUND = 10;

/**
 * The places a player should practise, weakest first: missed ones, then those on the way, then
 * those never asked, then the ones known the longest ago.
 */
export function weakSpots(progress: Progress, level: Level, ids: string[]) {
  const places = progress.places[level];
  const rank = (id: string) => {
    const place = places[id];
    if (!place) {
      return 2;
    }

    return place.grade === 2 ? 3 : place.grade;
  };

  return ids
    .toSorted((a, b) => rank(a) - rank(b) || (places[a]?.at ?? 0) - (places[b]?.at ?? 0))
    .slice(0, WEAK_ROUND);
}
