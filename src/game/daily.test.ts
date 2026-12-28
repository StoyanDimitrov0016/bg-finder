import { describe, expect, test } from "vitest";
import {
  type DailyRecord,
  currentStreak,
  dailySeed,
  dailySettings,
  dayOf,
  recordDaily,
  shareText,
} from "./daily";
import { dealGame } from "./new-game";
import { gameReducer } from "./reducer";
import { type GameState, initialState } from "./state";

const WEEK = Array.from({ length: 7 }, (_, i) => `2026-12-${20 + i}`);

function deal(day: string) {
  const settings = dailySettings(day, "drawn");
  const seed = dailySeed(day);
  const game = dealGame({ kind: "daily", settings, seed, now: 0, countdown: false });
  if (!game) {
    throw new Error("No challenge for this day");
  }

  return gameReducer(initialState(settings), { type: "started", game });
}

/** A finished challenge: the first question right at once, the second later, the rest missed. */
function finished(day: string): GameState {
  const state = deal(day);
  const results = Object.fromEntries(
    state.queue.map((id, i) => [id, { correct: i < 2, tries: i + 1 }]),
  );
  return { ...state, phase: "done", results };
}

const RECORD: DailyRecord = {
  day: "2026-12-23",
  marks: ["first"],
  points: null,
  elapsedMs: null,
  streak: 3,
  bestStreak: 5,
};

describe("the day", () => {
  test("changes at midnight in Sofia, in winter and in summer", () => {
    expect(dayOf(Date.parse("2026-12-24T21:59:00Z"))).toBe("2026-12-24");
    expect(dayOf(Date.parse("2026-12-24T22:00:00Z"))).toBe("2026-12-25");
    expect(dayOf(Date.parse("2026-07-01T21:00:00Z"))).toBe("2026-07-02");
  });

  test("asks ten questions every day of the week, the same ones for everyone", () => {
    for (const day of WEEK) {
      expect(deal(day).queue).toHaveLength(10);
      expect(deal(day).queue).toEqual(deal(day).queue);
    }
    const games = WEEK.map((day) => dailySettings(day, "drawn"));
    expect(new Set(games.map((game) => `${game.level} ${game.mode}`)).size).toBe(7);
  });
});

describe("the streak", () => {
  test("grows on the next day, and stands until that day is over", () => {
    expect(currentStreak(RECORD, "2026-12-24")).toBe(3);
    const next = recordDaily(RECORD, "2026-12-24", finished("2026-12-24"));
    expect(next.streak).toBe(4);
    expect(next.bestStreak).toBe(5);
  });

  test("starts over after a skipped day, and carries on into a new year", () => {
    expect(currentStreak(RECORD, "2026-12-25")).toBe(0);
    expect(recordDaily(RECORD, "2026-12-25", finished("2026-12-25")).streak).toBe(1);
    expect(currentStreak({ ...RECORD, day: "2026-12-31" }, "2027-01-01")).toBe(3);
  });

  test("counts a day once, as first played", () => {
    expect(recordDaily(RECORD, RECORD.day, finished(RECORD.day))).toBe(RECORD);
  });
});

describe("the shared text", () => {
  test("shows how each question went, without the answers", () => {
    const record = recordDaily(RECORD, "2026-12-24", finished("2026-12-24"));
    expect(shareText(record, "Plates: Find", "https://example.com/daily")).toBe(
      [
        "BG Finder 24.12",
        "Plates: Find 2/10",
        "🟩🟨🟥🟥🟥🟥🟥🟥🟥🟥 🔥4",
        "https://example.com/daily",
      ].join("\n"),
    );
  });
});
