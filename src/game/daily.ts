import { z } from "zod";
import { summarize } from "./engine";
import type { GameState, MetroStyle, Settings } from "./state";
import { isScored } from "./scoring";

/** How many questions a day's challenge asks. */
export const DAILY_LENGTH = 10;

/*
 * The daily challenge: ten questions, the same for everyone that day, played once. The date picks
 * the game and its seed, so no server is needed. A day runs from midnight to midnight in Sofia.
 */

const sofiaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Sofia",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** The date in Sofia at that moment, such as "2026-12-24". */
export function dayOf(now: number) {
  return sofiaDate.format(now);
}

const DAY_MS = 86_400_000;

/** The day's number since 1970: consecutive days differ by one. */
function dayNumber(day: string) {
  return Date.parse(day) / DAY_MS;
}

/** One game for each day of the week, from Thursday (the first day of 1970) on. */
const LINEUP = [
  { level: "plates", mode: "find" },
  { level: "cities", mode: "find" },
  { level: "metro", mode: "name" },
  { level: "municipalities", mode: "find" },
  { level: "provinces", mode: "name" },
  { level: "cities", mode: "name" },
  { level: "metro", mode: "find" },
] as const satisfies Array<Pick<Settings, "level" | "mode">>;

export function dailySettings(day: string, metroStyle: MetroStyle): Settings {
  const game = LINEUP[dayNumber(day) % LINEUP.length] ?? LINEUP[0];
  return {
    ...game,
    provinces: [],
    lines: [],
    roads: [],
    railways: [],
    timeLimit: null,
    roundSize: DAILY_LENGTH,
    minPopulation: 50_000,
    freeView: false,
    metroStyle,
  };
}

/** Far apart from day to day: a plate is drawn from the seed plus the question's number. */
export function dailySeed(day: string) {
  return dayNumber(day) * 1000;
}

const MarkSchema = z.enum(["first", "later", "missed"]);
/** How one question went: right at once, right after a miss, or missed. */
export type Mark = z.infer<typeof MarkSchema>;

export const DailyRecordSchema = z.object({
  /** The last day played, and how it went. */
  day: z.iso.date(),
  marks: z.array(MarkSchema),
  /** Pinned city games are scored in points; null for the rest. */
  points: z.number().nullable(),
  /** Null in the records kept before this was. */
  elapsedMs: z.number().nonnegative().nullable().default(null),
  /** Days in a row, up to and including `day`. */
  streak: z.number().int().positive(),
  bestStreak: z.number().int().positive(),
});
export type DailyRecord = z.infer<typeof DailyRecordSchema>;

/** How each question of a game went, in the order they were asked. */
function marksOf(state: GameState): Mark[] {
  return state.queue.map((id) => {
    const result = state.results[id];
    if (!result?.correct) {
      return "missed";
    }

    return result.tries === 1 ? "first" : "later";
  });
}

/** The days in a row still standing on `today`: a day not played yet doesn't break it. */
export function currentStreak(record: DailyRecord | null, today: string) {
  if (!record) {
    return 0;
  }

  const skipped = dayNumber(today) - dayNumber(record.day) > 1;
  return skipped ? 0 : record.streak;
}

/** The record after the challenge of `day` is over. A day counts once, as first played. */
export function recordDaily(
  before: DailyRecord | null,
  day: string,
  state: GameState,
): DailyRecord {
  if (before && before.day >= day) {
    return before;
  }

  const streak = currentStreak(before, day) + 1;
  return {
    day,
    marks: marksOf(state),
    points: isScored(state.settings) ? summarize(state, state.now).points : null,
    elapsedMs: summarize(state, state.now).elapsedMs,
    streak,
    bestStreak: Math.max(streak, before?.bestStreak ?? 0),
  };
}

const SQUARES: Record<Mark, string> = { first: "🟩", later: "🟨", missed: "🟥" };

export function rightAnswers(record: DailyRecord) {
  return record.marks.filter((mark) => mark !== "missed").length;
}

/** The result as text to send to friends: squares show how it went without giving answers away. */
export function shareText(record: DailyRecord, title: string, url: string) {
  const [, month = "", date = ""] = record.day.split("-");
  const squares = record.marks.map((mark) => SQUARES[mark]).join("");
  return [
    `BG Finder ${date}.${month}`,
    `${title} ${rightAnswers(record)}/${record.marks.length}`,
    record.streak > 1 ? `${squares} 🔥${record.streak}` : squares,
    url,
  ].join("\n");
}
