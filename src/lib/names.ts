import { distance } from "fastest-levenshtein";

/** Anything with a name the player can type: a region, a city or a metro station. */
export interface Named {
  id: string;
  nameBg: string;
  nameEn: string;
  /** Other accepted names, kept with the data (metro stations). */
  aliases?: string[];
}

/** Bulgarian's official streamlined transliteration, used to compare any input in Latin. */
const LATIN: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  д: "d",
  е: "e",
  ж: "zh",
  з: "z",
  и: "i",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ф: "f",
  х: "h",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "sht",
  ъ: "a",
  ь: "y",
  ю: "yu",
  я: "ya",
};

/** Other names people type for a region, by region id. */
const ALIASES: Record<string, string[]> = {
  "BG-22": ["София", "София град", "Столица", "Sofia", "Sofia grad", "Sofia City"],
  "BG-23": ["София област", "Софийска област", "Sofia oblast", "Sofiyska", "Sofia Province"],
  "BG-22-stolichna": ["София", "Столична община", "Sofia"],
  "BG-08-dobrich-selska": ["Добрич-селска", "Dobrich-selska"],
  "city-veliko-tarnovo": ["Търново", "Tarnovo", "Turnovo", "Veliko Turnovo"],
  "city-kardzhali": ["Kardjali", "Kurdzhali"],
  "city-gorna-oryahovitsa": ["Горна", "Gorna"],
  "city-asenovgrad": ["Asenovgrad", "Stanimaka"],
};

const NOISE = /община|област|obshtina|oblast|municipality|province/gu;

/** How people write a number after a name, besides the digit: "Сердика II", "НДК две". */
const NUMBER_WORDS = {
  1: "едно един една първа първи първо one first edno edin edna parva parvi parvo purva purvi",
  2: "две два втора втори второ ii two second dve dva vtora vtori vtoro",
  3: "три трета трети трето iii three third tri treta treti treto",
};
const NUMBERS = new Map(
  Object.entries(NUMBER_WORDS).flatMap(([digit, words]) =>
    words.split(" ").map((word) => [word, digit] as const),
  ),
);

/**
 * Reduces a name to a comparable key: lowercase Latin letters only. Accepts Cyrillic, Latin, and
 * "shlyokavitsa" (Bulgarian chat Latin: 4 = ч, 6 = ш, w = в, q = я, x = х).
 */
function nameKey(input: string, keepNoise = false) {
  const lower = keepNoise ? input.toLowerCase() : input.toLowerCase().replaceAll(NOISE, "");
  // A number after a name is part of it ("Младост 1", "Сердика II"), so it becomes digits. Not
  // at the start, where the word belongs to the name: "Две могили".
  const numbered = lower.replaceAll(/(?<=\S[\s.-]+)\p{L}+(?=$|[\s.-])/gu, (word) => {
    return NUMBERS.get(word) ?? word;
  });
  // Inside a word, 4 and 6 are chat letters.
  const chat = numbered
    .replaceAll(/(?<=\p{L})4|4(?=\p{L})/gu, "ch")
    .replaceAll(/(?<=\p{L})6|6(?=\p{L})/gu, "sh")
    .replaceAll("w", "v")
    .replaceAll("q", "ya")
    .replaceAll("x", "h");
  const latin = [...chat].map((ch) => LATIN[ch] ?? ch).join("");

  return latin
    .replaceAll(/[^a-z0-9]/g, "")
    .replaceAll("ia", "ya")
    .replaceAll("iu", "yu")
    .replaceAll("j", "zh");
}

function namesOf(region: Named) {
  return [region.nameBg, region.nameEn, ...(ALIASES[region.id] ?? region.aliases ?? [])];
}

interface NameKeys {
  /** Every accepted name as a key, with words like "oblast" dropped. */
  keys: string[];
  /** The same with those words kept, so "София област" can beat plain "София". */
  fullKeys: string[];
  /** The Bulgarian name's key: two matches with the same one are the same place's names. */
  primary: string;
}

/**
 * Each place's keys, worked out the first time an answer is compared with it. The places are
 * the data's own objects and never change, so every later answer reuses them instead of
 * normalising some 400 names again.
 */
const KEYS = new WeakMap<Named, NameKeys>();

function keysOf(region: Named): NameKeys {
  const known = KEYS.get(region);
  if (known) {
    return known;
  }

  const names = namesOf(region);
  const keys: NameKeys = {
    keys: [...new Set(names.map((name) => nameKey(name)))],
    fullKeys: [...new Set(names.map((name) => nameKey(name, true)))],
    primary: nameKey(region.nameBg),
  };
  KEYS.set(region, keys);
  return keys;
}

/** Small typos are forgiven: one letter in names of 5+ letters, two in names of 9+. */
function tolerance(key: string) {
  if (key.length >= 9) {
    return 2;
  }

  if (key.length >= 5) {
    return 1;
  }

  return 0;
}

/**
 * Finds the regions an answer names. Exact matches win; otherwise the closest names within the
 * typo tolerance. Two municipalities can share a name (Byala), so this returns a list.
 */
export function matchRegions<T extends Named>(input: string, regions: T[]): T[] {
  const key = nameKey(input);
  if (!key) {
    return [];
  }

  const fullKey = nameKey(input, true);
  const exactFull = regions.filter((region) => keysOf(region).fullKeys.includes(fullKey));
  if (exactFull.length > 0) {
    return exactFull;
  }

  const exact = regions.filter((region) => keysOf(region).keys.includes(key));
  if (exact.length > 0) {
    return exact;
  }

  let best = Infinity;
  let matches: T[] = [];
  for (const region of regions) {
    const closest = Math.min(...keysOf(region).keys.map((k) => distance(key, k)));
    if (closest > tolerance(key) || closest > best) {
      continue;
    }

    if (closest < best) {
      best = closest;
      matches = [];
    }

    matches.push(region);
  }

  // A typo close to two different names is ambiguous: accept neither.
  const names = new Set(matches.map((m) => keysOf(m).primary));
  return names.size === 1 ? matches : [];
}
