import { describe, expect, test } from "vitest";
import type { Settings } from "~/game/state";
import { ALONE_MS, AWAY_MS, EMPTY_MS, IDLE_MS, MAX_PLAYERS, ROOM_MS } from "./limits";
import { PlayerNameSchema, type Profile } from "./protocol";
import {
  type Room,
  RoomSchema,
  backToLobby,
  changeSettings,
  createRoom,
  disconnect,
  endRound,
  finish,
  join,
  leave,
  nextDeadline,
  report,
  startRound,
  tick,
  viewOf,
} from "./room-rules";
import { standings } from "./standings";

const SETTINGS: Settings = {
  level: "provinces",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
  mode: "all",
  timeLimit: 60,
  roundSize: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

const T0 = 1_000_000;
const COUNTDOWN = 3000;
const profile = (name: string): Profile => ({ name, avatar: "bear" });

function enter(room: Room, name: string, now = T0) {
  const entered = join(room, { key: `key-${name}`, profile: profile(name), now });
  if (!entered) {
    throw new Error(`${name} was turned away`);
  }

  return entered.room;
}

/** A lobby with these players; the first is the host. Their ids are p1, p2, p3... */
function lobby(...names: string[]) {
  let room = createRoom({ code: "ABCDE", settings: SETTINGS, now: T0 });
  for (const name of names) {
    room = enter(room, name);
  }

  return room;
}

const at = (now: number, score: number, round = 1) => ({
  round,
  progress: { answered: score, score },
  now,
});

const namesIn = (room: Room) => room.players.map((player) => player.name);
const places = (room: Room) =>
  standings(viewOf(room, T0).players).map(({ player, place }) => `${place} ${player.name}`);

describe("a whole game", () => {
  test("two rounds, from the lobby to a leaderboard and back", () => {
    let room = lobby("Ana", "Boris", "Vera");
    room = startRound(room, "p1", 42, T0);
    expect(room).toMatchObject({ phase: "playing", round: 1, seed: 42 });

    const go = T0 + COUNTDOWN;
    room = report(room, "p2", at(go + 1_000, 5));
    room = finish(room, "p1", at(go + 20_000, 28));
    room = finish(room, "p3", at(go + 30_000, 28));
    expect(room.phase).toBe("playing");

    // Boris runs out of time; his message lands a little after the limit.
    room = finish(room, "p2", at(go + 60_400, 11));
    expect(room.phase).toBe("results");
    expect(places(room)).toEqual(["1 Ana", "2 Vera", "3 Boris"]);
    expect(room.players[1]?.run?.ms).toBe(60_000);

    room = backToLobby(room, "p1", go + 70_000);
    room = changeSettings(room, "p1", { ...SETTINGS, level: "metro" }, go + 71_000);
    room = startRound(room, "p1", 7, go + 80_000);
    expect(room).toMatchObject({ phase: "playing", round: 2, seed: 7 });
    expect(room.players.every((player) => player.run?.score === 0)).toBe(true);

    // A message still on its way from the first round changes nothing.
    expect(report(room, "p2", at(go + 90_000, 11, 1))).toBe(room);
  });

  test("answers before the countdown ends don't count", () => {
    const room = startRound(lobby("Ana", "Boris"), "p1", 1, T0);
    expect(finish(room, "p1", at(T0 + COUNTDOWN - 1, 28))).toBe(room);
  });

  test("finishing twice keeps the first result", () => {
    let room = startRound(lobby("Ana", "Boris"), "p1", 1, T0);
    room = finish(room, "p1", at(T0 + 10_000, 3));
    expect(finish(room, "p1", at(T0 + 20_000, 28))).toBe(room);
  });

  test("a score the game can't give, or nobody could reach so soon, is refused", () => {
    const go = T0 + COUNTDOWN;
    const room = startRound(lobby("Ana", "Boris"), "p1", 1, T0);
    expect(finish(room, "p2", at(go + 50_000, 29))).toBe(room);
    expect(report(room, "p2", at(go + 50_000, 265))).toBe(room);
    expect(finish(room, "p2", at(go + 300, 28))).toBe(room);

    const unearned = { round: 1, progress: { answered: 3, score: 28 }, now: go + 50_000 };
    expect(finish(room, "p2", unearned)).toBe(room);
  });

  test("a tie in score and time shares a place", () => {
    let room = startRound(lobby("Ana", "Boris", "Vera"), "p1", 1, T0);
    room = finish(room, "p2", at(T0 + 10_000, 4));
    room = finish(room, "p1", at(T0 + 10_000, 4));
    room = finish(room, "p3", at(T0 + 11_000, 4));
    expect(places(room).toSorted()).toEqual(["1 Ana", "1 Boris", "3 Vera"]);
  });
});

describe("only the host", () => {
  test("changes the game, starts it, ends it and goes back to the lobby", () => {
    const room = lobby("Ana", "Boris");
    expect(changeSettings(room, "p2", { ...SETTINGS, mode: "find" }, T0)).toBe(room);
    expect(startRound(room, "p2", 1, T0)).toBe(room);

    const playing = startRound(room, "p1", 1, T0);
    expect(endRound(playing, "p2", T0 + 5_000)).toBe(playing);
    expect(changeSettings(playing, "p1", { ...SETTINGS, mode: "find" }, T0)).toBe(playing);

    const ended = endRound(playing, "p1", T0 + 5_000);
    expect(ended.phase).toBe("results");
    expect(ended.players.map((player) => player.run?.ended)).toEqual(["left", "left"]);
    expect(backToLobby(ended, "p2", T0)).toBe(ended);
  });

  test("can't start alone, also when the others have dropped out", () => {
    const alone = lobby("Ana");
    expect(startRound(alone, "p1", 1, T0)).toBe(alone);
    const dropped = disconnect(lobby("Ana", "Boris"), "p2", T0);
    expect(startRound(dropped, "p1", 1, T0)).toBe(dropped);
  });

  test("hands over at once when leaving, and after a pause when dropped", () => {
    expect(leave(lobby("Ana", "Boris", "Vera"), "p1", T0).hostId).toBe("p2");

    const dropped = disconnect(lobby("Ana", "Boris", "Vera"), "p1", T0);
    expect(dropped.hostId).toBe("p1");
    expect(nextDeadline(dropped)).toBe(T0 + AWAY_MS);
    expect(tick(dropped, T0 + AWAY_MS - 1).room.hostId).toBe("p1");
    expect(tick(dropped, T0 + AWAY_MS).room.hostId).toBe("p2");
  });

  test("leaves the room to whoever comes next when nobody is here to take it", () => {
    const empty = leave(lobby("Ana"), "p1", T0);
    expect(enter(empty, "Vera", T0 + 5_000)).toMatchObject({ hostId: "p2", hostAwaySince: null });

    // Boris dropped out before Ana left, and comes back.
    const dropped = leave(disconnect(lobby("Ana", "Boris"), "p2", T0), "p1", T0);
    expect(enter(dropped, "Boris", T0 + 5_000).hostId).toBe("p2");
  });

  test("keeps the room after a reload", () => {
    let room = disconnect(lobby("Ana", "Boris"), "p1", T0);
    room = enter(room, "Ana", T0 + 2_000);
    expect(room.hostId).toBe("p1");
    expect(tick(room, T0 + AWAY_MS).room.hostId).toBe("p1");
  });
});

const start = () => startRound(lobby("Ana", "Boris", "Vera"), "p1", 1, T0);

describe("coming and going during a round", () => {
  test("a dropped player comes back to the same run", () => {
    let room = report(start(), "p2", at(T0 + 5_000, 7));
    room = disconnect(room, "p2", T0 + 6_000);
    expect(room.phase).toBe("playing");

    room = enter(room, "Boris", T0 + 9_000);
    expect(namesIn(room)).toEqual(["Ana", "Boris", "Vera"]);
    expect(room.players[1]?.run).toMatchObject({ score: 7, ended: null });
  });

  test("the round waits a moment for someone who dropped out, then ends without them", () => {
    let room = finish(start(), "p1", at(T0 + 10_000, 28));
    room = finish(room, "p3", at(T0 + 11_000, 20));
    expect(room.phase).toBe("playing");

    room = disconnect(room, "p2", T0 + 12_000);
    expect(room.phase).toBe("playing");
    const back = enter(room, "Boris", T0 + 20_000);
    expect(tick(back, T0 + 12_000 + AWAY_MS).room.phase).toBe("playing");

    expect(nextDeadline(room)).toBe(T0 + 12_000 + AWAY_MS);
    room = tick(room, T0 + 12_000 + AWAY_MS).room;
    expect(room.phase).toBe("results");
    // Nothing is left overdue, or the alarm would ring forever.
    expect(nextDeadline(room)).toBeGreaterThan(T0 + 12_000 + AWAY_MS);
    expect(places(room)).toEqual(["1 Ana", "2 Vera", "3 Boris"]);
  });

  test("a long-gone player costs nobody a wait, nor an alarm while others play", () => {
    let room = disconnect(start(), "p2", T0 + 5_000);
    expect(nextDeadline(room)).toBeGreaterThan(T0 + 5_000 + AWAY_MS);
    room = finish(room, "p1", at(T0 + 40_000, 28));
    expect(finish(room, "p3", at(T0 + 41_000, 20)).phase).toBe("results");
  });

  test("everyone dropping at once doesn't end the round", () => {
    let room = start();
    for (const id of ["p1", "p2", "p3"]) {
      room = disconnect(room, id, T0 + 5_000);
    }
    expect(room.phase).toBe("playing");
    expect(tick(room, T0 + 5_000 + EMPTY_MS).close).toBe("idle");
  });

  test("a newcomer waits for the next round", () => {
    let room = enter(start(), "Gosho", T0 + 5_000);
    expect(room.players[3]?.run).toBeNull();
    expect(finish(room, "p4", at(T0 + 6_000, 28))).toBe(room);

    room = endRound(room, "p1", T0 + 7_000);
    room = startRound(room, "p1", 2, T0 + 8_000);
    expect(room.players[3]?.run).toMatchObject({ score: 0, ended: null });
  });
});

describe("closing", () => {
  test("a room nobody else joins closes after three minutes", () => {
    const room = lobby("Ana");
    expect(viewOf(room, T0 + 60_000).closesInMs).toBe(ALONE_MS - 60_000);
    expect(tick(room, T0 + ALONE_MS - 1).close).toBeNull();
    expect(tick(room, T0 + ALONE_MS).close).toBe("alone");
  });

  test("company stops that clock, and losing it starts a new one", () => {
    let room = enter(lobby("Ana"), "Boris", T0 + 100_000);
    expect(viewOf(room, T0).closesInMs).toBeNull();
    expect(tick(room, T0 + ALONE_MS).close).toBeNull();

    room = leave(room, "p2", T0 + 200_000);
    expect(tick(room, T0 + 200_000 + ALONE_MS - 1).close).toBeNull();
    expect(tick(room, T0 + 200_000 + ALONE_MS).close).toBe("alone");
  });

  test("a reload while alone doesn't win more time", () => {
    let room = disconnect(lobby("Ana"), "p1", T0 + 170_000);
    room = enter(room, "Ana", T0 + 171_000);
    expect(tick(room, T0 + ALONE_MS).close).toBe("alone");
  });

  test("a quiet room closes, and an old one closes however busy", () => {
    const quiet = lobby("Ana", "Boris");
    expect(tick(quiet, T0 + IDLE_MS).close).toBe("idle");

    const busy = { ...quiet, activeAt: T0 + ROOM_MS };
    expect(tick(busy, T0 + ROOM_MS).close).toBe("expired");
  });
});

const full = () => lobby(...Array.from({ length: MAX_PLAYERS }, (_, i) => `Player ${i}`));

describe("the door", () => {
  const late = { key: "key-late", profile: profile("Late"), now: T0 };

  test("a full room turns people away, unless someone dropped out", () => {
    expect(join(full(), late)).toBeNull();

    const joined = join(disconnect(full(), "p3", T0), late);
    expect(joined?.room.players).toHaveLength(MAX_PLAYERS);
    expect(joined?.playerId).toBe("p9");
  });

  test("the same name gets a number, within the length limit", () => {
    const long = "Twenty letters name.";
    const room = lobby("Ana", long);
    const again = join(room, { ...late, profile: profile("Ana") });
    const longAgain = join(room, { ...late, profile: profile(long) });
    expect(again?.room.players[2]?.name).toBe("Ana 2");
    expect(longAgain?.room.players[2]?.name).toBe("Twenty letters nam 2");
  });

  test("shortening a name never splits a letter in two", () => {
    const wide = `a${"𝒜".repeat(9)}b`;
    const again = join(lobby("Ana", wide), { ...late, profile: profile(wide) });
    const name = again?.room.players[2]?.name;
    expect(name).not.toBe(wide);
    expect(PlayerNameSchema.safeParse(name).success).toBe(true);
  });

  test("choosing the same game again changes nothing", () => {
    const room = lobby("Ana");
    const drawn: Settings = { ...SETTINGS, metroStyle: "satellite" };
    expect(changeSettings(room, "p1", drawn, T0 + 1_000)).toBe(room);
  });

  test("nobody is shown another player's key", () => {
    expect(JSON.stringify(viewOf(lobby("Ana", "Boris"), T0))).not.toContain("key-");
  });

  test("a saved room reads back the same", () => {
    const room = finish(startRound(lobby("Ana", "Boris"), "p1", 1, T0), "p1", at(T0 + 9_000, 2));
    expect(RoomSchema.parse(structuredClone(room))).toEqual(room);
  });
});

function finishedRun(answered: number, score: number, ms: number) {
  return { answered, score, ms, ended: "finished" as const };
}

test("giving up at once doesn't beat trying and failing", () => {
  const player = { avatar: "fox" as const, connected: true };
  const ranked = standings([
    { ...player, id: "1", name: "Quit", run: finishedRun(0, 0, 100) },
    { ...player, id: "2", name: "Tried", run: finishedRun(5, 0, 9000) },
    { ...player, id: "3", name: "Arrived", run: finishedRun(4, 996, 20_000) },
  ]).map((standing) => `${standing.place} ${standing.player.name}`);
  expect(ranked).toEqual(["1 Arrived", "2 Quit", "2 Tried"]);
});
