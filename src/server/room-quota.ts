import { DurableObject } from "cloudflare:workers";
import { z } from "zod";
import { ROOMS_PER_DAY } from "~/room/limits";

const DAY_KEY = "day";
const DaySchema = z.object({ day: z.string(), rooms: z.number().int() });

/**
 * Counts the rooms opened today, in one object for the whole game. Only opening a room asks it;
 * playing in one never does. The day is UTC's, when Cloudflare's own daily limits start over.
 */
export class RoomQuota extends DurableObject<Env> {
  /** Takes one of today's rooms; false when they are used up. */
  take() {
    const day = new Date().toISOString().slice(0, 10);
    const saved = DaySchema.safeParse(this.ctx.storage.kv.get(DAY_KEY));
    const rooms = saved.success && saved.data.day === day ? saved.data.rooms : 0;
    if (rooms >= ROOMS_PER_DAY) {
      return false;
    }

    this.ctx.storage.kv.put(DAY_KEY, { day, rooms: rooms + 1 });
    return true;
  }
}
