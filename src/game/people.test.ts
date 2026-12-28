import { describe, expect, test } from "vitest";
import { populationOf } from "~/data/places";
import { NO_PROGRESS, learn, xpFor } from "~/progress/progress";
import { comparedWith, summarize } from "./engine";
import { dealGame } from "./new-game";
import { closeness, marksOf, numberAt, placeOnScale, scaleFor } from "./people";
import { gameReducer } from "./reducer";
import { runFits, savedRunOf } from "./saved-run";
import { type GameState, type Settings, initialState } from "./state";

const SETTINGS: Settings = {
  level: "provinces",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
  mode: "compare",
  timeLimit: null,
  roundSize: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

function deal(change: Partial<Settings>, seed = 7) {
  const settings = { ...SETTINGS, ...change };
  const game = dealGame({ settings, seed, now: 0, countdown: false });
  if (!game) {
    throw new Error("No game fits these settings");
  }

  return { game, state: gameReducer(initialState(settings), { type: "started", game }) };
}

/** Answers the current question right or wrong, then waits for the next one. */
function answer(state: GameState, right: boolean) {
  const target = state.queue[state.index] ?? "";
  const known = comparedWith(state) ?? "";
  const targetIsLarger = populationOf(target) > populationOf(known);
  const regionId = targetIsLarger === right ? target : known;
  const now = state.now + 1000;
  const answered = gameReducer(state, { type: "compared", regionId, now });
  return gameReducer(answered, { type: "ticked", now: now + 10_000 });
}

describe("which is bigger", () => {
  test.each<Partial<Settings>>([
    { level: "provinces" },
    { level: "municipalities" },
    { level: "cities", minPopulation: 10_000 },
    { level: "cities", minPopulation: 100_000 },
  ])("never asks about two places too close to tell: $level, $minPopulation", (settings) => {
    for (let seed = 0; seed < 30; seed++) {
      const { game } = deal(settings, seed);
      const chain = [game.anchor ?? "", ...game.queue].map(populationOf);
      expect(new Set(chain).size).toBe(chain.length);
      for (const [i, people] of chain.slice(1).entries()) {
        const before = chain[i] ?? 0;
        expect(Math.max(people, before) / Math.min(people, before)).toBeGreaterThanOrEqual(1.1);
      }
    }
  });

  test("compares each place with the one before it, and counts the right answers", () => {
    const { state } = deal({});
    expect(state.queue).toHaveLength(10);
    expect(comparedWith(state)).toBe(state.anchor);

    const second = answer(state, true);
    expect(comparedWith(second)).toBe(state.queue[0]);

    let end = answer(second, false);
    while (end.phase === "playing") {
      end = answer(end, true);
    }
    expect(summarize(end, end.now)).toMatchObject({ correct: 9, total: 10 });
    expect(xpFor(end)).toBe(45);
    // It says nothing about knowing where the places are.
    expect(learn(NO_PROGRESS, state, end)).toBe(NO_PROGRESS);
  });

  test("goes on after a reload with the same places to compare", () => {
    const { game, state } = deal({});
    const run = savedRunOf(answer(state, true));
    expect(runFits(game, run)).toBe(true);
    const { settings, seed } = game;
    const again = dealGame({ settings, seed, now: 0, countdown: false });
    expect(again?.anchor).toBe(game.anchor);
    expect(again?.queue).toEqual(game.queue);
  });

  test("asks about a main town far larger than the rest first, not last", () => {
    for (let seed = 0; seed < 30; seed++) {
      const { game } = deal({ level: "municipalities", provinces: ["BG-18"] }, seed);
      const largest = Math.max(...game.regionIds.map(populationOf));
      expect(populationOf(game.anchor ?? "")).toBe(largest);
    }
  });

  test("can't be played with a single place", () => {
    const settings: Settings = { ...SETTINGS, level: "municipalities", provinces: ["BG-22"] };
    expect(dealGame({ settings, seed: 1, now: 0, countdown: false })).toBeNull();
  });
});

describe("how many", () => {
  test.each<Partial<Settings>>([
    { level: "provinces" },
    { level: "municipalities" },
    { level: "cities", minPopulation: 10_000 },
  ])("has every place on its scale: $level", (settings) => {
    const { game } = deal({ ...settings, mode: "estimate" });
    const scale = scaleFor(game.settings);
    for (const id of game.regionIds) {
      const place = placeOnScale(scale, populationOf(id));
      expect(place).toBeGreaterThanOrEqual(0);
      expect(place).toBeLessThanOrEqual(1);
      // A finger can always get close.
      expect(closeness(numberAt(scale, place), populationOf(id))).toBeGreaterThan(0.94);
    }
    expect(marksOf(scale).length).toBeLessThanOrEqual(6);
  });
});
