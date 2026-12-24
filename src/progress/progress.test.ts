import { describe, expect, test } from "vitest";
import { dealGame } from "~/game/new-game";
import { type GameAction, gameReducer } from "~/game/reducer";
import { type GameState, type Settings, initialState } from "~/game/state";
import { newBadges } from "./badges";
import {
  NO_PROGRESS,
  type Progress,
  ProgressSchema,
  learn,
  levelOf,
  weakSpots,
  xpFor,
} from "./progress";

const SETTINGS: Settings = {
  level: "provinces",
  provinces: [],
  lines: [],
  mode: "find",
  timeLimit: null,
  roundSize: 10,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

function deal(change: Partial<Settings>) {
  const settings = { ...SETTINGS, ...change };
  const game = dealGame({ settings, seed: 7, now: 0, countdown: false });
  if (!game) {
    throw new Error("No game fits these settings");
  }

  return gameReducer(initialState(settings), { type: "started", game });
}

/** Plays the actions, learning from each as the store does. */
function play(state: GameState, actions: GameAction[], progress: Progress = NO_PROGRESS) {
  let current = { state, progress };
  for (const action of actions) {
    const next = gameReducer(current.state, action);
    current = { state: next, progress: learn(current.progress, current.state, next) };
  }

  return current;
}

const click = (regionId: string, now = 1): GameAction => ({ type: "regionClicked", regionId, now });

describe("what is known", () => {
  test("takes two right answers at once, and a miss starts over", () => {
    const state = deal({});
    const id = state.queue[0] ?? "";
    const other = state.queue[1] ?? "";
    const grade = (progress: Progress) => progress.places.provinces[id]?.grade;

    const once = play(state, [click(id)]).progress;
    expect(grade(once)).toBe(1);
    const twice = play(state, [click(id)], once).progress;
    expect(grade(twice)).toBe(2);

    const slow = play(state, [click(other), click(id)], twice).progress;
    expect(grade(slow)).toBe(1);
    const missed = play(state, [{ type: "skipped", now: 1 }], twice).progress;
    expect(grade(missed)).toBe(0);
  });

  test("doesn't fall for places left unnamed when 'name all' ends", () => {
    const state = deal({ mode: "all", roundSize: null });
    const { progress } = play(state, [
      { type: "answered", text: "Varna", now: 1 },
      { type: "gaveUp", now: 2 },
    ]);
    expect(Object.keys(progress.places.provinces)).toHaveLength(1);
  });

  test("survives a save that is partly broken", () => {
    const saved = { xp: 120, badges: "?", places: { provinces: { "BG-01": { grade: 9, at: 1 } } } };
    const read = ProgressSchema.parse(saved);
    expect(read.xp).toBe(120);
    expect(read.badges).toEqual({});
    expect(read.places.provinces).toEqual({});
  });
});

describe("weak spots", () => {
  test("come missed first, then half learned, then new, then known", () => {
    const progress: Progress = {
      ...NO_PROGRESS,
      places: {
        ...NO_PROGRESS.places,
        metro: {
          known: { grade: 2, at: 1 },
          learning: { grade: 1, at: 1 },
          missed: { grade: 0, at: 5 },
          missedBefore: { grade: 0, at: 2 },
        },
      },
    };
    const ids = ["known", "new", "learning", "missed", "missedBefore"];
    const order = ["missedBefore", "missed", "learning", "new", "known"];
    expect(weakSpots(progress, "metro", ids)).toEqual(order);
  });
});

describe("experience", () => {
  test("is 10 for an answer right at once, less for a later one, and nothing for a miss", () => {
    const state = deal({});
    const [first = "", second = ""] = state.queue;
    const played = play(state, [click(first), click(first), click(second)]).state;
    expect(xpFor({ ...played, phase: "done" })).toBe(15);
    expect(xpFor({ ...played, phase: "done", kind: "daily" })).toBe(65);
  });

  test("makes each level longer than the one before", () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, needed: 100 });
    expect(levelOf(99).level).toBe(1);
    expect(levelOf(100)).toEqual({ level: 2, into: 0, needed: 200 });
    expect(levelOf(300).level).toBe(3);
  });
});

/** A finished "name all" with nothing missed. */
function nameAll(change: Partial<Settings>, elapsedMs: number): GameState {
  const state = deal({ mode: "all", roundSize: null, ...change });
  const results = Object.fromEntries(state.queue.map((id) => [id, { correct: true, tries: 1 }]));
  return { ...state, phase: "done", endReason: "complete", results, endedAt: elapsedMs };
}

describe("badges", () => {
  const ENOUGH: Progress = { ...NO_PROGRESS, xp: 10 };

  test("for all provinces need the whole country, and the fast one two minutes", () => {
    const slow = newBadges({ state: nameAll({}, 121_000), progress: ENOUGH, streak: 0 });
    expect(slow).toEqual(["firstGame", "provincesAll"]);
    const fast = newBadges({ state: nameAll({}, 119_000), progress: ENOUGH, streak: 0 });
    expect(fast).toContain("provincesFast");
  });

  test("for the whole metro aren't won on one line", () => {
    const line = nameAll({ level: "metro", lines: ["M4"] }, 1_000);
    expect(newBadges({ state: line, progress: ENOUGH, streak: 0 })).not.toContain("metroAll");
    const all = nameAll({ level: "metro" }, 1_000);
    expect(newBadges({ state: all, progress: ENOUGH, streak: 0 })).toContain("metroAll");
  });

  test("are won once", () => {
    const progress = { ...ENOUGH, badges: { firstGame: 1, provincesAll: 1 } };
    const again = newBadges({ state: nameAll({}, 121_000), progress, streak: 7 });
    expect(again).toEqual(["week"]);
  });
});
