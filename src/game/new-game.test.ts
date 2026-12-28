import { describe, expect, test } from "vitest";
import { progressOf } from "~/room/progress";
import { summarize } from "./engine";
import { dealGame } from "./new-game";
import { gameReducer } from "./reducer";
import { type SavedRun, savedRunOf } from "./saved-run";
import { COUNTDOWN_MS, type GameState, type Settings, initialState } from "./state";

const SETTINGS: Settings = {
  level: "provinces",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
  mode: "find",
  timeLimit: null,
  roundSize: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

const START = 1_000;
const RESUMED = START + COUNTDOWN_MS + 50_000;

function deal(settings: Partial<Settings>, seed: number, run: SavedRun | null = null) {
  const all = { ...SETTINGS, ...settings };
  const resume = run ? { run, at: RESUMED } : null;
  const game = dealGame({ settings: all, seed, now: START, countdown: true, resume });
  if (!game) {
    throw new Error("No game fits these settings");
  }

  const dealt = gameReducer(initialState(all), { type: "started", game });
  return gameReducer(dealt, { type: "ticked", now: START + COUNTDOWN_MS });
}

function pick(state: GameState, regionId: string, now: number) {
  return gameReducer(state, { type: "regionClicked", regionId, now });
}

describe("dealing from a seed", () => {
  test.each<Partial<Settings>>([
    { level: "provinces", mode: "find" },
    { level: "municipalities", mode: "route", provinces: ["BG-09", "BG-16"] },
    { level: "metro", mode: "route", lines: ["M1", "M3"] },
    { level: "cities", mode: "both" },
  ])("gives every browser in a room the same game: $level, $mode", (settings) => {
    const first = deal(settings, 42);
    const second = deal(settings, 42);
    expect(second.queue).toEqual(first.queue);
    expect(second.route).toEqual(first.route);
    expect(deal(settings, 43).queue).not.toEqual(first.queue);
  });
});

describe("a run resumed after a reload", () => {
  test("goes on from the question it was at, with its tries and results", () => {
    const dealt = deal({}, 42);
    const [first = "", second = ""] = dealt.queue;
    const asked = gameReducer(pick(dealt, first, START + 5_000), { type: "ticked", now: 60_000 });
    const missed = pick(asked, first, 61_000);
    expect(missed.tries).toBe(1);

    const resumed = deal({}, 42, savedRunOf(missed));
    expect(resumed.queue[resumed.index]).toBe(second);
    expect(resumed.tries).toBe(1);
    expect(progressOf(resumed)).toEqual(progressOf(missed));
    expect(progressOf(resumed)).toEqual({ answered: 1, score: 1 });
  });

  test("is over when the last answer was already on screen", () => {
    const { queue } = deal({}, 42);
    const run = { index: queue.length, tries: 0, townsShown: false, results: {}, guesses: [] };
    const resumed = deal({}, 42, run);
    expect(resumed.phase).toBe("done");
    // Not an unbeatable 0:00.
    expect(summarize(resumed, RESUMED).elapsedMs).toBe(50_000);
  });
});
