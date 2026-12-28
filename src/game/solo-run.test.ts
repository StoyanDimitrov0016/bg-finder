import { describe, expect, test } from "vitest";
import { dealGame, practiceAction } from "./new-game";
import { type GameAction, gameReducer } from "./reducer";
import { type SoloRun, resumeAction, soloRunOf } from "./solo-run";
import { type GameState, type Settings, initialState } from "./state";

const SETTINGS: Settings = {
  level: "municipalities",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
  mode: "find",
  timeLimit: null,
  roundSize: 10,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

const START = 1_000;

function play(state: GameState, ...actions: GameAction[]) {
  return actions.reduce(gameReducer, state);
}

function deal(change: Partial<Settings>) {
  const settings = { ...SETTINGS, ...change };
  const game = dealGame({ settings, seed: 7, now: START, countdown: false });
  if (!game) {
    throw new Error("No game fits these settings");
  }

  return play(initialState(settings), { type: "started", game });
}

const click = (regionId: string, now: number): GameAction => {
  return { type: "regionClicked", regionId, now };
};

/** Every question of a "find" game answered right, except the last, which is skipped. */
function missLast(state: GameState) {
  const right = state.queue.slice(0, -1).map((id, i) => click(id, START + 1_000 * (i + 1)));
  const shown = play(state, ...right, { type: "skipped", now: START + 20_000 });
  return play(shown, { type: "ticked", now: START + 30_000 });
}

/** Practice for a state, dealt; there is always one for places that exist. */
function practise(state: GameState, ids: string[]) {
  const action = practiceAction(state, ids);
  if (!action) {
    throw new Error("No practice for these places");
  }

  return play(state, action);
}

function resume(saved: SoloRun, now: number) {
  const action = resumeAction(saved, now);
  return action ? play(initialState(SETTINGS), action) : null;
}

describe("a short round", () => {
  test("asks for some places, with every municipality still on the map", () => {
    const state = deal({});
    expect(state.queue).toHaveLength(10);
    expect(state.regionIds).toHaveLength(265);

    const done = missLast(state);
    expect(done.phase).toBe("done");
    expect(done.best?.record.correct).toBe(9);
  });
});

describe("practice", () => {
  test("asks for just the missed places, keeps no best, and goes back to the menu's game", () => {
    const done = missLast(deal({}));
    const missed = done.queue.slice(-1);
    const practice = practise(done, missed);
    expect(practice.queue).toEqual(missed);

    const over = play(practice, click(missed[0] ?? "", Date.now()));
    expect(over.phase).toBe("done");
    expect(over.best).toBeNull();
    expect(play(over, { type: "quit" }).settings).toEqual(done.settings);
  });

  test("asks for what 'name all' missed one by one, without its clock", () => {
    const all = deal({ level: "provinces", mode: "all", timeLimit: 60, roundSize: null });
    const practice = practise(all, all.queue.slice(0, 5));
    expect(practice.settings.mode).toBe("name");
    expect(practice.settings.timeLimit).toBeNull();
    expect(practice.menu).toEqual(all.settings);
  });
});

describe("going on after a reload", () => {
  test("keeps the question, the answers and the time played, not the time away", () => {
    const state = deal({});
    const [first = "", second = ""] = state.queue;
    const saved = soloRunOf(play(state, click(first, START + 5_000)));

    const resumed = resume(saved, 900_000);
    expect(resumed?.queue[resumed.index]).toBe(second);
    expect(resumed?.results[first]?.correct).toBe(true);
    expect(resumed?.startedAt).toBe(895_000);
  });

  test("keeps the places of a practice round", () => {
    const done = missLast(deal({}));
    const practice = practise(done, done.queue);
    const resumed = resume(soloRunOf(practice), 900_000);
    expect(resumed?.queue).toEqual(practice.queue);
    expect(resumed?.kind).toBe("practice");
  });

  test("is refused when the seed no longer deals the same questions", () => {
    const state = deal({});
    const saved = soloRunOf(play(state, click(state.queue[0] ?? "", START + 5_000)));
    expect(resumeAction({ ...saved, seed: 8 }, 900_000)).toBeNull();
  });
});
