import { z } from "zod";
import { SettingsSchema } from "~/game/settings-schema";
import { COUNTDOWN_MS, type Settings } from "~/game/state";
import {
  ALONE_MS,
  AWAY_MS,
  EMPTY_MS,
  IDLE_MS,
  MAX_MESSAGES,
  MAX_PLAYERS,
  MAX_WRITES,
  ROOM_MS,
} from "./limits";
import { isPossible } from "./possible-progress";
import {
  type CloseReason,
  MAX_NAME_LENGTH,
  PhaseSchema,
  type Profile,
  ProfileSchema,
  type Progress,
  RoomCodeSchema,
  type RoomView,
  type Run,
  RunSchema,
} from "./protocol";
import { sameGame } from "./same-game";

/*
 * A room's rules as pure functions over its state: who may do what, when a round ends and when
 * the room closes. The Durable Object only carries messages, storage and the alarm to them, so
 * everything with moving parts is tested here without a server (room-rules.test.ts).
 *
 * A round is a race: everyone gets the same game at the same moment and plays it at their own
 * pace. Browsers check their own answers; the room only refuses what no game could have scored
 * (possible-progress.ts). A believable lie gets through, which among friends who share a code is
 * a fair trade for a room that costs almost nothing. Times are the room's own.
 */

const PlayerSchema = ProfileSchema.extend({
  id: z.string(),
  /** The browser's secret; never sent to anyone. */
  key: z.string(),
  connected: z.boolean(),
  /** When they dropped out; null while connected. */
  awaySince: z.number().nullable(),
  run: RunSchema.nullable(),
});
type Player = z.infer<typeof PlayerSchema>;

/** A schema because the room is saved: one saved by an older version may no longer fit. */
export const RoomSchema = z.object({
  code: RoomCodeSchema,
  phase: PhaseSchema,
  settings: SettingsSchema,
  /** The host's player id; empty when the next to join becomes the host. */
  hostId: z.string(),
  players: z.array(PlayerSchema),
  /** Counts everyone who joined: player ids are never reused. */
  joined: z.number().int(),
  round: z.number().int(),
  seed: z.number().int(),
  /** When the round's countdown began. */
  startedAt: z.number(),
  createdAt: z.number(),
  /** The last thing any player did. */
  activeAt: z.number(),
  aloneSince: z.number().nullable(),
  emptySince: z.number().nullable(),
  hostAwaySince: z.number().nullable(),
  messages: z.number().int(),
  /** Database rows written. */
  writes: z.number().int(),
});
export type Room = z.infer<typeof RoomSchema>;

interface CreateOptions {
  code: string;
  settings: Settings;
  now: number;
}

/** A new, empty room. Whoever joins first is its host. */
export function createRoom({ code, settings, now }: CreateOptions): Room {
  return {
    code,
    phase: "lobby",
    settings,
    hostId: "",
    players: [],
    joined: 0,
    round: 0,
    seed: 0,
    startedAt: 0,
    createdAt: now,
    activeAt: now,
    aloneSince: null,
    emptySince: now,
    hostAwaySince: null,
    messages: 0,
    writes: 0,
  };
}

function connected(room: Room) {
  return room.players.filter((player) => player.connected);
}

function withRun(player: Player, run: Run): Player {
  return { ...player, run };
}

function withPlayer(room: Room, id: string, change: Partial<Player>): Room {
  const players = room.players.map((p) => (p.id === id ? { ...p, ...change } : p));
  return { ...room, players };
}

/** Restarts or stops the clocks that depend on who is here, after someone came or went. */
function trackPresence(room: Room, now: number): Room {
  const here = connected(room);
  const hostHere = here.some((player) => player.id === room.hostId);

  // An empty room keeps the lone player's clock, so a reload doesn't win them more time.
  let aloneSince = room.aloneSince;
  if (here.length === 1) {
    aloneSince ??= now;
  }
  if (here.length > 1) {
    aloneSince = null;
  }

  return {
    ...room,
    aloneSince,
    emptySince: here.length === 0 ? (room.emptySince ?? now) : null,
    hostAwaySince: hostHere ? null : (room.hostAwaySince ?? now),
  };
}

function closeRound(room: Room): Room {
  const players = room.players.map((player) => {
    return player.run && !player.run.ended
      ? withRun(player, { ...player.run, ended: "left" })
      : player;
  });
  return { ...room, phase: "results", players };
}

/**
 * When the round stops waiting: never while someone here still plays it, else once everyone who
 * dropped out of it had their time to come back. An empty room waits; it closes soon enough.
 */
function roundEndsAt(room: Room) {
  const open = room.players.filter((player) => player.run && !player.run.ended);
  const someonePlays = open.some((player) => player.connected);
  if (room.phase !== "playing" || someonePlays || connected(room).length === 0) {
    return Infinity;
  }

  return Math.max(0, ...open.map((player) => (player.awaySince ?? 0) + AWAY_MS));
}

function settleRound(room: Room, now: number): Room {
  return now >= roundEndsAt(room) ? closeRound(room) : room;
}

/** A name nobody else in the room has: the second "Musala" becomes "Musala 2". */
function freeName(players: Player[], name: string, ownId: string | null) {
  const taken = new Set(players.filter((p) => p.id !== ownId).map((p) => p.name));
  let free = name;
  for (let n = 2; taken.has(free); n++) {
    const suffix = ` ${n}`;
    // Cutting by length can split a letter that takes two units; half of one is no letter.
    const cut = name.slice(0, MAX_NAME_LENGTH - suffix.length).replace(/[\uD800-\uDBFF]$/, "");
    free = cut.trimEnd() + suffix;
  }

  return free;
}

interface JoinOptions {
  key: string;
  profile: Profile;
  now: number;
}

/** Lets a player in, or back in: the same key is the same player. Null when the room is full. */
export function join(room: Room, { key, profile, now }: JoinOptions) {
  const known = room.players.find((player) => player.key === key);
  if (known) {
    const name = freeName(room.players, profile.name, known.id);
    const back = withPlayer(room, known.id, {
      ...profile,
      name,
      connected: true,
      awaySince: null,
    });
    const entered = { ...back, hostId: room.hostId || known.id, activeAt: now };
    return { room: trackPresence(entered, now), playerId: known.id };
  }

  // A place held for someone who dropped out goes to whoever is at the door.
  let players = room.players;
  if (players.length >= MAX_PLAYERS) {
    const gone = players.find((player) => !player.connected);
    players = players.filter((player) => player !== gone);
  }
  if (players.length >= MAX_PLAYERS) {
    return null;
  }

  const joined = room.joined + 1;
  const id = `p${joined}`;
  const name = freeName(players, profile.name, null);
  const here = { connected: true, awaySince: null, run: null };
  const player: Player = { ...profile, ...here, name, id, key };
  const entered = {
    ...room,
    players: [...players, player],
    joined,
    hostId: room.hostId || id,
    activeAt: now,
  };
  return { room: trackPresence(entered, now), playerId: id };
}

/** Makes the longest-standing player who is here the host; with nobody here, whoever comes. */
function passHost(room: Room): Room {
  const next = connected(room).find((player) => player.id !== room.hostId);
  return { ...room, hostId: next?.id ?? "", hostAwaySince: null };
}

/** A lost connection: the player keeps their place and their run, and may come back. */
export function disconnect(room: Room, id: string, now: number): Room {
  if (!room.players.some((player) => player.id === id && player.connected)) {
    return room;
  }

  const away = withPlayer(room, id, { connected: false, awaySince: now });
  return settleRound(trackPresence(away, now), now);
}

/** A player who chose to leave: their place is free, and a host hands the room over. */
export function leave(room: Room, id: string, now: number): Room {
  const players = room.players.filter((player) => player.id !== id);
  const left = { ...room, players, activeAt: now };
  const next = left.hostId === id ? passHost(left) : left;
  return settleRound(trackPresence(next, now), now);
}

/** The host picks the game, between rounds only. */
export function changeSettings(room: Room, id: string, settings: Settings, now: number): Room {
  const refused = room.hostId !== id || room.phase === "playing";
  if (refused || sameGame(room.settings, settings)) {
    return room;
  }

  return { ...room, settings, activeAt: now };
}

/** The host starts a round for everyone here. It takes two: alone, the solo game does it. */
export function startRound(room: Room, id: string, seed: number, now: number): Room {
  const here = connected(room);
  if (room.hostId !== id || room.phase === "playing" || here.length < 2) {
    return room;
  }

  const fresh: Run = { answered: 0, score: 0, ended: null, ms: null };
  return {
    ...room,
    phase: "playing",
    round: room.round + 1,
    seed,
    startedAt: now,
    activeAt: now,
    // Those who dropped out before the round are not in it.
    players: here.map((player) => withRun(player, fresh)),
  };
}

interface ReportOptions {
  /** The round the browser means: a late message from the one before counts for nothing. */
  round: number;
  progress: Progress;
  now: number;
}

/** The round's time so far; negative during the countdown. */
function roundMs(room: Room, now: number) {
  return now - room.startedAt - COUNTDOWN_MS;
}

/** The player's run if this report on it counts: this round, not finished, and possible. */
function openRun(room: Room, id: string, { round, progress, now }: ReportOptions) {
  const run = room.players.find((player) => player.id === id)?.run;
  const current = room.phase === "playing" && room.round === round;
  if (!run || run.ended || !current) {
    return null;
  }

  const ms = roundMs(room, now);
  return ms >= 0 && isPossible(progress, room.settings, ms) ? run : null;
}

/** Progress for the live leaderboard. */
export function report(room: Room, id: string, options: ReportOptions): Room {
  const run = openRun(room, id, options);
  if (!run) {
    return room;
  }

  const moved = withPlayer(room, id, { run: { ...run, ...options.progress } });
  return { ...moved, activeAt: options.now };
}

/** The player is done, found everything or gave up; the room's clock gives the time. */
export function finish(room: Room, id: string, options: ReportOptions): Room {
  if (!openRun(room, id, options)) {
    return room;
  }

  const ms = roundMs(room, options.now);
  const limit = room.settings.mode === "all" ? room.settings.timeLimit : null;
  const run: Run = {
    ...options.progress,
    ended: "finished",
    // The browser's own clock ends a timed game; its message then takes a moment to arrive.
    ms: limit ? Math.min(ms, limit * 1000) : ms,
  };
  return settleRound({ ...withPlayer(room, id, { run }), activeAt: options.now }, options.now);
}

/** The host ends the round for everyone, such as when one player is stuck. */
export function endRound(room: Room, id: string, now: number): Room {
  if (room.hostId !== id || room.phase !== "playing") {
    return room;
  }

  return { ...closeRound(room), activeAt: now };
}

/** From the results back to choosing a game. */
export function backToLobby(room: Room, id: string, now: number): Room {
  if (room.hostId !== id || room.phase !== "results") {
    return room;
  }

  return { ...room, phase: "lobby", activeAt: now };
}

/** Everything that happens by itself, and when. */
function timers(room: Room) {
  const closing: Array<{ at: number; reason: CloseReason }> = [
    { at: room.createdAt + ROOM_MS, reason: "expired" },
    { at: room.activeAt + IDLE_MS, reason: "idle" },
  ];
  if (room.aloneSince !== null) {
    closing.push({ at: room.aloneSince + ALONE_MS, reason: "alone" });
  }
  if (room.emptySince !== null) {
    closing.push({ at: room.emptySince + EMPTY_MS, reason: "idle" });
  }

  const canPass = connected(room).length > 0;
  const passAt = room.hostAwaySince !== null && canPass ? room.hostAwaySince + AWAY_MS : Infinity;
  return { closing, passAt, settleAt: roundEndsAt(room) };
}

/** When the room next needs to be woken, if nothing else happens first. */
export function nextDeadline(room: Room) {
  const { closing, passAt, settleAt } = timers(room);
  return Math.min(passAt, settleAt, ...closing.map((timer) => timer.at));
}

/** Does whatever is due: ends the round, passes the host on, or says why the room must close. */
export function tick(room: Room, now: number): { room: Room; close: CloseReason | null } {
  const { closing, passAt } = timers(room);
  const due = closing.find((timer) => now >= timer.at);
  if (due) {
    return { room, close: due.reason };
  }

  const settled = settleRound(room, now);
  return { room: now >= passAt ? passHost(settled) : settled, close: null };
}

/** Whether the room used up what one room may cost. */
export function isSpent(room: Room) {
  return room.messages >= MAX_MESSAGES || room.writes >= MAX_WRITES;
}

/** The room as its players see it, without anyone's key. */
export function viewOf(room: Room, now: number): RoomView {
  return {
    code: room.code,
    phase: room.phase,
    settings: room.settings,
    hostId: room.hostId,
    players: room.players.map((player) => ({
      id: player.id,
      name: player.name,
      avatar: player.avatar,
      connected: player.connected,
      run: player.run,
    })),
    round: room.round,
    seed: room.seed,
    startsInMs: room.startedAt - now,
    closesInMs: room.aloneSince === null ? null : room.aloneSince + ALONE_MS - now,
  };
}
