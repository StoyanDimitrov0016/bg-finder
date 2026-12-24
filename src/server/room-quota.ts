import { DurableObject } from "cloudflare:workers";
import { z } from "zod";
import { ROOMS_PER_DAY, ROOMS_PER_VISITOR } from "~/room/limits";

const DAY_KEY = "day";
const DaySchema = z.object({
  day: z.string(),
  rooms: z.number().int(),
  /** The rooms each visitor opened; the next day's first room clears them. */
  visitors: z.record(z.string(), z.number().int()),
});

type Day = z.infer<typeof DaySchema>;

function emptyDay(day: string): Day {
  return { day, rooms: 0, visitors: {} };
}

/**
 * Counts the rooms opened today, in one object for the whole game. Only opening a room asks it;
 * playing in one never does. The day is UTC's, when Cloudflare's own daily limits start over.
 */
export class RoomQuota extends DurableObject<Env> {
  /** Takes one of today's rooms; says why when there is none left, for everyone or this visitor. */
  take(visitor: string): "dayFull" | "yoursFull" | null {
    const day = new Date().toISOString().slice(0, 10);
    const saved = DaySchema.safeParse(this.ctx.storage.kv.get(DAY_KEY));
    const today: Day = saved.success && saved.data.day === day ? saved.data : emptyDay(day);
    const { rooms, visitors } = today;
    if (rooms >= ROOMS_PER_DAY) {
      return "dayFull";
    }

    const opened = visitors[visitor] ?? 0;
    if (opened >= ROOMS_PER_VISITOR) {
      return "yoursFull";
    }

    this.ctx.storage.kv.put(DAY_KEY, {
      day,
      rooms: rooms + 1,
      visitors: { ...visitors, [visitor]: opened + 1 },
    });
    return null;
  }
}
