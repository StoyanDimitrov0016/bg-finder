import { z } from "zod";
import { municipalities } from "~/data/regions";
import { MOST_POINTS } from "~/game/scoring";
import { SettingsSchema } from "~/game/settings-schema";
import { AVATARS } from "./avatars";

/*
 * What a browser and a room say to each other. Both sides check every message against these
 * schemas. The room deals a seed, not questions: each browser deals the same game from it.
 */

/** Letters and digits nobody mixes up when a code is read out loud: no 0/O, 1/I/L. */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 5;
export const RoomCodeSchema = z.string().regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`));

/** Cyrillic letters that look like a code's Latin ones, for a code typed as it is seen. */
const LOOKALIKES: Record<string, string> = {
  А: "A",
  В: "B",
  Е: "E",
  К: "K",
  М: "M",
  Н: "H",
  Р: "P",
  С: "C",
  Т: "T",
  У: "Y",
  Х: "X",
};

/** The room code in what someone typed or pasted, a whole link included; "" when there is none. */
export function readRoomCode(text: string) {
  const typed = text.split("/room/").at(-1) ?? "";
  return [...typed.toUpperCase()]
    .map((letter) => LOOKALIKES[letter] ?? letter)
    .filter((letter) => CODE_ALPHABET.includes(letter))
    .slice(0, CODE_LENGTH)
    .join("");
}

export const MAX_NAME_LENGTH = 20;
export const PlayerNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(MAX_NAME_LENGTH)
  .regex(/^[\p{L}\p{M}\p{N} ._'’-]+$/u);

/** A name as it is typed, without the characters a name can't have. */
export function readPlayerName(text: string) {
  return text.replaceAll(/[^\p{L}\p{M}\p{N} ._'’-]/gu, "");
}

export const ProfileSchema = z.object({ name: PlayerNameSchema, avatar: z.enum(AVATARS) });
export type Profile = z.infer<typeof ProfileSchema>;

/**
 * How far a player is in a round, within what any game allows. What the room's own game allows
 * takes more than the message to tell: possible-progress.ts.
 */
const ProgressSchema = z.object({
  /** Questions answered, or a route's guesses; no level has more places than there are municipalities. */
  answered: z.number().int().min(0).max(municipalities.length),
  /** What the round is ranked by: right answers, a city game's points, or a route's score. */
  score: z.number().int().min(0).max(MOST_POINTS),
});
export type Progress = z.infer<typeof ProgressSchema>;

export const CreateRoomSchema = z.object({ settings: SettingsSchema });

/** Why a room couldn't be made: rooms are off, today's (or this visitor's) are used up, or too many too fast. */
export type CreateRefusal = "off" | "dayFull" | "yoursFull" | "tooFast" | "failed";

export const ClientMessageSchema = z.discriminatedUnion("type", [
  // `key` is this browser's secret: whoever knows it is that player, also after a reload.
  z.object({ type: z.literal("join"), key: z.uuid(), profile: ProfileSchema }),
  z.object({ type: z.literal("settings"), settings: SettingsSchema }),
  // With the settings on the host's screen, so a change made just before is never missed.
  z.object({ type: z.literal("start"), settings: SettingsSchema }),
  z.object({ type: z.literal("progress"), round: z.number().int(), progress: ProgressSchema }),
  z.object({ type: z.literal("finish"), round: z.number().int(), progress: ProgressSchema }),
  z.object({ type: z.literal("endRound") }),
  z.object({ type: z.literal("backToLobby") }),
  z.object({ type: z.literal("leave") }),
]);
export type ClientMessage = z.infer<typeof ClientMessageSchema>;

export const RunSchema = ProgressSchema.extend({
  /** Null while playing; "left" for one the round ended without. */
  ended: z.enum(["finished", "left"]).nullable(),
  /** The time a finished run took, by the room's clock. */
  ms: z.number().nonnegative().nullable(),
});
export type Run = z.infer<typeof RunSchema>;

const PlayerViewSchema = ProfileSchema.extend({
  id: z.string(),
  connected: z.boolean(),
  /** This round's run; null for a player who came after it started. */
  run: RunSchema.nullable(),
});
export type PlayerView = z.infer<typeof PlayerViewSchema>;

export const PhaseSchema = z.enum(["lobby", "playing", "results"]);

const RoomViewSchema = z.object({
  code: RoomCodeSchema,
  phase: PhaseSchema,
  settings: SettingsSchema,
  hostId: z.string(),
  players: z.array(PlayerViewSchema),
  round: z.number().int(),
  seed: z.number().int(),
  /** From now to the round's countdown; negative once it began. Not a date: clocks differ. */
  startsInMs: z.number(),
  /** When a lone player's room closes; null while there is company. */
  closesInMs: z.number().nullable(),
});
export type RoomView = z.infer<typeof RoomViewSchema>;

export const ServerMessageSchema = z.object({
  type: z.literal("room"),
  /** Which player the receiver is. */
  you: z.string(),
  room: RoomViewSchema,
});
export type ServerMessage = z.infer<typeof ServerMessageSchema>;

/** Why a room let go of a connection, as WebSocket close codes (4000-4999 are the app's own). */
export const CLOSE_CODES = {
  notFound: 4000,
  full: 4001,
  alone: 4002,
  idle: 4003,
  expired: 4004,
  tooMuch: 4005,
  /** The same player connected again, from another tab or after a drop. */
  replaced: 4006,
  left: 4007,
  invalid: 4008,
  /** Rooms are switched off. */
  off: 4009,
} as const;
export type CloseReason = keyof typeof CLOSE_CODES;

/** The room's own reason for a close; null for a dropped connection, which is retried. */
export function closeReason(code: number): CloseReason | null {
  const reasons = Object.keys(CLOSE_CODES) as CloseReason[];
  return reasons.find((reason) => CLOSE_CODES[reason] === code) ?? null;
}
