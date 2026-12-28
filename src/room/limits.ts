/*
 * The rooms' limits, set so that a full day of rooms stays inside Cloudflare's free plan even if
 * every room is used to its cap (limits.test.ts does the sums). They can't stop someone who only
 * wants to use up the day's 100,000 requests, from many addresses: every website has that
 * problem. On the free plan it makes rooms fail until midnight UTC; nothing is ever charged.
 */

const MINUTE = 60_000;

export const MAX_PLAYERS = 8;
/** Open connections to one room, counting those that haven't said who they are yet. */
export const MAX_SOCKETS = 16;
/** Rooms anyone can open in one UTC day, all players together. */
export const ROOMS_PER_DAY = 150;
/** Of those, how many one visitor (or one home or school) can open. */
export const ROOMS_PER_VISITOR = 20;
/** Messages one room takes in its whole life; about ten long games with everyone playing. */
export const MAX_MESSAGES = 6000;
/** Database rows one room may write: about forty rounds with everyone playing. */
export const MAX_WRITES = 480;
/**
 * What a room can write beyond that: alarms that rang early and were set again.
 * @internal
 */
export const EXTRA_WRITES = 20;
/** Messages one connection may send in a `RATE_WINDOW_MS`; a fast typist sends a handful. */
export const RATE_MESSAGES = 30;
export const RATE_WINDOW_MS = 10_000;
/** The longest message a room reads, in characters. */
export const MAX_MESSAGE_LENGTH = 2000;

/** A room with one player in it closes after this. */
export const ALONE_MS = 3 * MINUTE;
/** A room everyone has dropped out of; long enough for a reload. */
export const EMPTY_MS = MINUTE;
/** A room where nobody does anything. */
export const IDLE_MS = 15 * MINUTE;
/** The longest a room lives. */
export const ROOM_MS = 4 * 60 * MINUTE;
/** Someone who dropped out keeps their part (as the host, or in a round) this long. */
export const AWAY_MS = 15_000;

/** How often a player's progress is sent while they play. */
export const PROGRESS_MS = 1500;
/** How often the host's changes to the game are sent while they choose. */
export const SETTINGS_MS = 600;
