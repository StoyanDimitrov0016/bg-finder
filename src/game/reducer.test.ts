import { startAction } from "./new-game";
import { describe, expect, test } from "vitest";
import { cities } from "~/data/cities";
import { provinces } from "~/data/regions";
import {
  COUNTDOWN_MS,
  type GameState,
  type Point,
  type Settings,
  initialState,
  triesUsed,
} from "./state";
import { resume } from "./engine";
import { SavedRunSchema, savedRunOf } from "./saved-run";
import { distancesFrom, shortestPath } from "./graph";
import { type GameAction, type NewGame, REVEAL_MS, gameReducer } from "./reducer";

const SETTINGS: Settings = {
  level: "metro",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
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
    anchor: null,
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
      behindMs: null,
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
    expect(slower.best?.behindMs).toBe(500);
  });

  test("isn't raced by a game given up with the same score", () => {
    const queue = ["metro-serdika", "metro-opalchenska"];
    const quick = play(
      started({ mode: "all" }, { queue, previousBest: { correct: 1, ms: 9_000 } }),
      tick(START + COUNTDOWN_MS),
      answer("Serdika", START + COUNTDOWN_MS + 1_000),
      { type: "gaveUp", now: START + COUNTDOWN_MS + 2_000 },
    );
    expect(quick.phase).toBe("done");
    expect(quick.best?.behindMs).toBeNull();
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

  test("a railway line clicked on the map is the only one the game asks about", () => {
    const menu = initialState({ ...SETTINGS, level: "trains", mode: "find" });
    const picked = play(menu, { type: "mapSelected", regionId: "L6", now: START });
    const action = startAction(picked.settings);
    expect(action && play(picked, action).regionIds.toSorted()).toEqual([
      "rail-gyueshevo",
      "rail-kyustendil",
      "rail-radomir",
      "rail-zemen",
    ]);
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
        anchor: null,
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

describe("the towns hint", () => {
  const biggest = cities.reduce((a, b) => (b.population > a.population ? b : a));
  const near: Point = [biggest.point[0] + 6, biggest.point[1] + 4];
  const pinning = () =>
    started({ level: "cities", mode: "find" }, { regionIds: [biggest.id], queue: [biggest.id] });
  const pin: GameAction = { type: "pinPlaced", point: near };
  const show: GameAction = { type: "townsShown" };

  test("without it a pin stays where it's put", () => {
    expect(play(pinning(), pin).pin).toEqual(near);
  });

  test("snaps the pin to a town, before or after it's placed", () => {
    expect(play(pinning(), show, pin).pin).toEqual(biggest.point);
    expect(play(pinning(), pin, show).pin).toEqual(biggest.point);
  });

  test("costs one try, once, and shares the limit with zooming out", () => {
    expect(triesUsed(play(pinning(), show, show))).toBe(1);
    expect(play(pinning(), { type: "hintUsed" }, { type: "hintUsed" }, show).townsShown).toBe(
      false,
    );
  });

  test("scores less than the same pin without it", () => {
    const confirm: GameAction = { type: "pinConfirmed", now: START };
    const points = (...actions: GameAction[]) =>
      play(pinning(), ...actions, confirm).results[biggest.id]?.points ?? 0;
    expect(points(show, pin)).toBeGreaterThan(0);
    expect(points(show, pin)).toBeLessThan(points(pin));
  });

  test("a reload keeps it, and its cost", () => {
    const saved = SavedRunSchema.parse(savedRunOf(play(pinning(), show)));
    expect(resume(pinning(), saved, START).townsShown).toBe(true);
  });
});
