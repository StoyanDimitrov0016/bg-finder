import { z } from "zod";
import { SavedRunSchema } from "~/game/saved-run";
import type { Lang } from "~/lib/i18n";
import { readStored, removeStored, writeStored } from "~/lib/storage";
import { AVATARS } from "~/room/avatars";
import { randomGuestName } from "~/room/guest-names";
import { type Profile, ProfileSchema, RoomCodeSchema } from "~/room/protocol";

/*
 * Who this browser is in rooms, without an account: a name, an avatar and a secret key that
 * makes it the same player after a reload.
 */

const GUEST_KEY = "guest";
const ROOM_KEY = "room";
const RUN_KEY = "room-run";

const GuestSchema = z.object({ key: z.uuid(), profile: ProfileSchema });
export type Guest = z.infer<typeof GuestSchema>;

const RoomRunSchema = z.object({
  code: RoomCodeSchema,
  round: z.number().int(),
  run: SavedRunSchema,
});
type RoomRun = z.infer<typeof RoomRunSchema>;

/** The guest this browser was last, or a new one with a name and avatar from the dice. */
export function loadGuest(lang: Lang): Guest {
  const saved = readStored(GUEST_KEY, GuestSchema);
  if (saved) {
    return saved;
  }

  const avatar = AVATARS[Math.floor(Math.random() * AVATARS.length)] ?? "bear";
  return { key: crypto.randomUUID(), profile: { name: randomGuestName(lang, ""), avatar } };
}

export function saveGuest(guest: Guest, profile: Profile): Guest {
  const saved = { ...guest, profile };
  writeStored(GUEST_KEY, saved);
  return saved;
}

/** Remembers the room this browser entered, so a reload goes straight back in. */
export function enterRoom(code: string) {
  writeStored(ROOM_KEY, code);
}

export function isInRoom(code: string) {
  return readStored(ROOM_KEY, RoomCodeSchema) === code;
}

export function forgetRoom() {
  removeStored(ROOM_KEY);
  removeStored(RUN_KEY);
}

export function saveRoomRun(run: RoomRun) {
  writeStored(RUN_KEY, run);
}

/** This round's run from before a reload, if there is one. */
export function loadRoomRun(code: string, round: number) {
  const saved = readStored(RUN_KEY, RoomRunSchema);
  return saved?.code === code && saved.round === round ? saved.run : null;
}
