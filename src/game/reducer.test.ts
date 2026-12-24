import { describe, expect, test } from "vitest";
import { provinces } from "~/data/regions";
import { type GameState, type Settings, initialState } from "./state";
import { distancesFrom, shortestPath } from "./graph";
import { type GameAction, type NewGame, REVEAL_MS, gameReducer } from "./reducer";

const SETTINGS: Settings = {
  level: "metro",
  provinces: [],
  lines: [],
  mode: "name",
  timeLimit: null,
  roundSize: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

const START = 1_000;

function play(state: GameState, ...actions: GameAction[]) {
  return actions.reduce(gameReducer, state);
}

function started(settings: Partial<Settings>, game: Partial<NewGame>) {
  const queue = game.queue ?? ["metro-serdika", "metro-vitosha"];
  const newGame: NewGame = {
    settings: { ...SETTINGS, ...settings },
    kind: game.kind ?? "free",
    menu: game.menu ?? null,
    countdown: settings.mode === "all",
    resume: null,
    regionIds: game.regionIds ?? queue,
    queue,
    route: game.route ?? null,
    seed: 1,
    now: START,
    previousBest: game.previousBest ?? null,
  };

  return play(initialState({ ...SETTINGS, ...settings }), { type: "started", game: newGame });
}

const answer = (text: string, now: number): GameAction => ({ type: "answered", text, now });
const tick = (now: number): GameAction => ({ type: "ticked", now });

const timed = () => started({ mode: "all", timeLimit: 120 }, {});

describe("timed name-all", () => {
  test("ignores answers during the countdown, then starts the clock when it ends", () => {
    const counting = play(timed(), answer("Serdika", START + 500));
    expect(counting.clockPending).toBe(true);
    expect(counting.results).toEqual({});

    const running = play(counting, tick(START + 3_000));
    expect(running.clockPending).toBe(false);
    expect(running.startedAt).toBe(START + 3_000);

    const found = play(running, answer("Serdika", START + 4_000));
    expect(found.results["metro-serdika"]?.correct).toBe(true);
  });

  test("ends when time is up, counting every station not named as missed", () => {
    const clockStart = START + 3_000;
    const ended = play(
      timed(),
      tick(clockStart),
      answer("Serdika", clockStart + 1_000),
      tick(clockStart + 120_000),
    );

    expect(ended.phase).toBe("done");
    expect(ended.endReason).toBe("timeUp");
    expect(ended.results["metro-vitosha"]).toEqual({ correct: false, tries: 0 });
    expect(ended.best?.record).toEqual({ correct: 1, ms: 120_000 });
  });
});

describe("a shown answer", () => {
  test("appears after three misses and gives way to the next question on the clock", () => {
    const missed = play(
      started({}, {}),
      answer("Vitosha", START + 100),
      answer("Vitosha", START + 200),
      answer("Vitosha", START + 300),
    );
    expect(missed.revealing).toBe(true);
    expect(missed.revealEndsAt).toBe(START + 300 + REVEAL_MS);

    const stillShown = play(missed, tick(START + 299 + REVEAL_MS));
    expect(stillShown.revealing).toBe(true);
    expect(stillShown.index).toBe(0);

    const moved = play(stillShown, tick(START + 300 + REVEAL_MS));
    expect(moved.revealing).toBe(false);
    expect(moved.revealEndsAt).toBeNull();
    expect(moved.index).toBe(1);
  });

  test("ignores answers while it is shown", () => {
    const skipped = play(started({}, {}), { type: "skipped", now: START + 100 });
    const answered = play(skipped, answer("Serdika", START + 200));
    expect(answered.results["metro-serdika"]?.correct).toBe(false);
  });
});

describe("the best score", () => {
  test("is beaten by a first game with a right answer", () => {
    const won = play(started({}, { queue: ["metro-serdika"] }), answer("Serdika", START + 2_000));
    expect(won.phase).toBe("done");
    expect(won.best).toEqual({
      record: { correct: 1, ms: 2_000 },
      previous: null,
      improved: true,
    });
  });

  test("is kept when the game does worse than the one before", () => {
    const previousBest = { correct: 1, ms: 1_500 };
    const slower = play(
      started({}, { queue: ["metro-serdika"], previousBest }),
      answer("Serdika", START + 2_000),
    );
    expect(slower.best?.improved).toBe(false);
    expect(slower.best?.previous).toEqual(previousBest);
  });

  test("is not kept for route games", () => {
    const pool = new Set(["metro-serdika", "metro-opalchenska", "metro-konstantin-velichkov"]);
    const path = shortestPath("metro-serdika", "metro-konstantin-velichkov", pool);
    const route = {
      start: "metro-serdika",
      end: "metro-konstantin-velichkov",
      path,
      maxGuesses: 4,
      guesses: [],
      fromStart: distancesFrom("metro-serdika", pool),
      fromEnd: distancesFrom("metro-konstantin-velichkov", pool),
    };
    const done = play(
      started({ mode: "route" }, { queue: [], regionIds: [...pool], route }),
      answer("Opalchenska", START + 1_000),
    );
    expect(done.phase).toBe("done");
    expect(done.endReason).toBe("complete");
    expect(done.best).toBeNull();
  });
});

describe("the menu", () => {
  test("a province clicked on the map picks its municipalities, and a second click clears it", () => {
    const menu = initialState({ ...SETTINGS, level: "municipalities" });
    const province = provinces[0]?.id ?? "";
    const picked = play(menu, { type: "mapSelected", regionId: province, now: START });
    expect(picked.settings.provinces).toEqual([province]);

    const cleared = play(picked, { type: "mapSelected", regionId: province, now: START });
    expect(cleared.settings.provinces).toEqual([]);
  });
});

describe("restarting", () => {
  test("a game in progress starts over with fresh questions and the clock from zero", () => {
    const halfway = play(started({}, {}), answer("Serdika", START + 5_000));
    expect(halfway.index).toBe(1);

    const later = START + 9_000;
    const restarted = play(halfway, {
      type: "started",
      game: {
        kind: "free",
        settings: SETTINGS,
        menu: null,
        countdown: false,
        resume: null,
        regionIds: ["metro-vitosha", "metro-serdika"],
        queue: ["metro-vitosha", "metro-serdika"],
        route: null,
        seed: 2,
        now: later,
        previousBest: null,
      },
    });
    expect(restarted.phase).toBe("playing");
    expect(restarted.index).toBe(0);
    expect(restarted.results).toEqual({});
    expect(restarted.startedAt).toBe(later);
    expect(restarted.revealEndsAt).toBeNull();
  });
});
