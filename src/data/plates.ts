import { EmptyDataError } from "./data.errors";
import plateSeries from "./plate-series.json";

/**
 * Registration plate codes by province (Cyrillic letters chosen to read the same in Latin).
 * Source: Wikipedia, "Vehicle registration plates of Bulgaria". Electric vehicles carry "ЕА"
 * (cars) or "ЕМ" (motorcycles) instead of a province code, so they are not part of the game.
 */
export const PLATE_CODES: Record<string, string[]> = {
  "BG-01": ["Е"],
  "BG-02": ["А"],
  "BG-03": ["В"],
  "BG-04": ["ВТ"],
  "BG-05": ["ВН"],
  "BG-06": ["ВР"],
  "BG-07": ["ЕВ"],
  "BG-08": ["ТХ"],
  "BG-09": ["К"],
  "BG-10": ["КН"],
  "BG-11": ["ОВ"],
  "BG-12": ["М"],
  "BG-13": ["РА"],
  "BG-14": ["РК"],
  "BG-15": ["ЕН"],
  "BG-16": ["РВ"],
  "BG-17": ["РР"],
  "BG-18": ["Р"],
  "BG-19": ["СС"],
  "BG-20": ["СН"],
  "BG-21": ["СМ"],
  "BG-22": ["С", "СА", "СВ"],
  "BG-23": ["СО"],
  "BG-24": ["СТ"],
  "BG-25": ["Т"],
  "BG-26": ["Х"],
  "BG-27": ["Н"],
  "BG-28": ["У"],
};

/**
 * Codes a shown plate uses, where they differ from all the codes a province has. Sofia's newest
 * series, "СВ", has been issued since 2012, so the game shows that one; "С" and "СА" still count
 * as typed answers.
 */
const SHOWN_CODES: Record<string, string[]> = {
  "BG-22": ["СВ"],
};

/** Letters a car series uses (Е, О and У are left out; Е marks trailers). */
const SERIES_LETTERS = ["А", "В", "К", "М", "Н", "Р", "С", "Т", "Х"];

/**
 * The series each code has issued, oldest first, from plate spotters' sheet (`pnpm plates`
 * refreshes it), so a shown plate is one that could be on the road.
 */
const ISSUED: Record<string, { issued: string[]; current: string[] } | undefined> = plateSeries;

/** A code's issued series, or null when the sheet has none for it. */
export function issuedSeries(code: string) {
  const series = ISSUED[code]?.issued ?? [];
  return series.length > 0 ? series : null;
}

/**
 * A code's newest series: the one being issued now, or for a code no longer issued (Sofia's С
 * and СА), the last one it issued.
 */
export function latestSeries(code: string) {
  const series = issuedSeries(code);
  const current = ISSUED[code]?.current ?? [];
  return series?.findLast((item) => current.includes(item)) ?? series?.at(-1) ?? null;
}

/** Latin keys that type the Cyrillic plate letters. */
const LATIN_TO_CYRILLIC: Record<string, string> = {
  A: "А",
  B: "В",
  E: "Е",
  K: "К",
  M: "М",
  H: "Н",
  O: "О",
  P: "Р",
  C: "С",
  T: "Т",
  Y: "У",
  X: "Х",
};

export interface Plate {
  code: string;
  digits: string;
  series: string;
}

function plateCodes(provinceId: string) {
  return PLATE_CODES[provinceId] ?? [];
}

/** All of a province's codes as one label, such as "С · СА · СВ". */
export function plateLabel(provinceId: string) {
  return plateCodes(provinceId).join(" · ");
}

/** A small deterministic generator, so a question's plate stays the same on every render. */
function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: T[], next: () => number, what: string): T {
  const item = items[Math.floor(next() * items.length)];
  if (item === undefined) {
    throw new EmptyDataError(what);
  }

  return item;
}

/**
 * A series picked by issue order: the newest is the most likely and the oldest the least (weights
 * 1, 2, 3...), since newer series have more cars still on the road.
 */
function pickByAge(series: string[], next: () => number) {
  const total = (series.length * (series.length + 1)) / 2;
  let ticket = next() * total;
  for (const [i, item] of series.entries()) {
    ticket -= i + 1;
    if (ticket < 0) {
      return item;
    }
  }

  // Only floating-point rounding gets here; the newest series is where the ticket ran out.
  const newest = series.at(-1);
  if (newest === undefined) {
    throw new EmptyDataError("plate series");
  }

  return newest;
}

/** A believable plate with this code. */
function plateWith(code: string, next: () => number): Plate {
  const digits = String(Math.floor(next() * 9999) + 1).padStart(4, "0");
  const issued = issuedSeries(code);
  const series = issued
    ? pickByAge(issued, next)
    : pick(SERIES_LETTERS, next, "series letters") + pick(SERIES_LETTERS, next, "series letters");

  return { code, digits, series };
}

/** A believable plate from a province, the same for the same seed. */
export function plateFor(provinceId: string, seed: number): Plate {
  const next = random(seed);
  return plateWith(
    pick(SHOWN_CODES[provinceId] ?? plateCodes(provinceId), next, `${provinceId} plate codes`),
    next,
  );
}

/**
 * Reads a typed plate code: Latin look-alikes become Cyrillic, and only the leading letters
 * count, so "CA", "са" and "CA 1234 AB" all read as "СА".
 */
function readPlateCode(input: string) {
  const letters = [...input.trim().toUpperCase()].map((ch) => LATIN_TO_CYRILLIC[ch] ?? ch);
  const code = [];
  for (const ch of letters) {
    if (ch === " " && code.length === 0) {
      continue;
    }

    if (!/\p{L}/u.test(ch)) {
      break;
    }

    code.push(ch);
  }

  return code.join("");
}

/** The provinces whose plates start with the typed code. */
export function matchPlate(input: string, provinceIds: string[]) {
  const code = readPlateCode(input);
  return provinceIds.filter((id) => plateCodes(id).includes(code));
}

/**
 * The plates the hover card shows for a province, the same every time, each with its code's
 * newest series: one, or for Sofia, one of each of its three codes, newest first (the one
 * exception, so all of them can be learned).
 */
export function hoverPlates(provinceId: string): Plate[] {
  const seed = [...provinceId].reduce((sum, ch) => sum * 31 + (ch.codePointAt(0) ?? 0), 7);
  const next = random(seed);
  const codes = SHOWN_CODES[provinceId]
    ? plateCodes(provinceId).toReversed()
    : plateCodes(provinceId);
  return codes.map((code) => {
    const plate = plateWith(code, next);
    return { code, digits: plate.digits, series: latestSeries(code) ?? plate.series };
  });
}
