import { z } from "zod";

/**
 * What this browser remembers: settings, language and best results. Every key starts with
 * `bgq:` (from the game's first name), kept so nobody's saved records are lost. Storage can
 * throw (private windows, a full quota, blocked cookies): reading then returns null, and
 * writing is skipped, so the game still plays, it just forgets.
 *
 * Each entry is stored with when it was first written and last updated, so old entries can be
 * found and cleared later. Storage is a boundary (other versions of the game, other tabs, the
 * player's own edits write to it), so every read checks the value against a schema.
 */
const PREFIX = "bgq:";

const EntrySchema = z.object({
  value: z.unknown(),
  /** Milliseconds since the epoch, as `Date.now()` gives them. */
  createdAt: z.number(),
  updatedAt: z.number(),
});

/** A saved entry's dates; null for one saved before entries had them. */
export interface StoredEntry {
  key: string;
  createdAt: number | null;
  updatedAt: number | null;
}

/** The raw entry: the value with its dates, or a bare value saved before entries had dates. */
function readEntry(key: string) {
  const saved = localStorage.getItem(PREFIX + key);
  if (saved === null) {
    return null;
  }

  const json: unknown = JSON.parse(saved);
  const entry = EntrySchema.safeParse(json);
  return entry.success ? entry.data : { value: json, createdAt: null, updatedAt: null };
}

/** The value saved under `key`, or null when there is none or it doesn't fit `schema`. */
export function readStored<T>(key: string, schema: z.ZodType<T>): T | null {
  try {
    const entry = readEntry(key);
    if (!entry) {
      return null;
    }

    const parsed = schema.safeParse(entry.value);
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Saves `value` under `key`, keeping the date it was first saved. */
export function writeStored(key: string, value: unknown) {
  try {
    const now = Date.now();
    const createdAt = readEntry(key)?.createdAt ?? now;
    localStorage.setItem(PREFIX + key, JSON.stringify({ value, createdAt, updatedAt: now }));
  } catch {
    // Remembering is a convenience; see above.
  }
}

export function removeStored(key: string) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // Nothing to forget if storage can't be reached.
  }
}

/** Every entry the game saved, with its dates: what a cleanup or a "forget me" goes through. */
export function storedEntries(): StoredEntry[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((full) => {
        const key = full.slice(PREFIX.length);
        const entry = readEntry(key);
        return { key, createdAt: entry?.createdAt ?? null, updatedAt: entry?.updatedAt ?? null };
      });
  } catch {
    return [];
  }
}
