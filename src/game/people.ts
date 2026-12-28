import { populationOf } from "~/data/places";
import { shuffle } from "~/lib/random";
import type { Settings } from "./state";

/*
 * The rules about how many people live somewhere. Everything goes by ratios, not differences:
 * 5,000 more is a lot for a village and nothing for Sofia.
 */

function ratio(a: number, b: number) {
  return Math.max(a, b) / Math.min(a, b);
}

/** A guess this many times off scores about a third of the points, and so on from there. */
const FALLOFF = Math.log(1.65);
/** A guess counts as right within this ratio: a quarter off. */
const CLOSE = 1.25;

/** How good a guess is, from 1 (exact) down towards 0. */
export function closeness(guess: number, actual: number) {
  return Math.exp(-Math.log(ratio(guess, actual)) / FALLOFF);
}

export function isClose(guess: number, actual: number) {
  return ratio(guess, actual) <= CLOSE;
}

/** Closer than this, which place is larger is luck. */
const TOO_CLOSE = 1.1;
/** How far apart two compared places are at most: easy at first, then closer and closer. */
const FIRST_GAP = 5;
const LAST_GAP = 1.6;
/** Orders tried before settling for one with a pair too close to tell. */
const ATTEMPTS = 40;

interface Chain {
  /** The place the first question compares with. */
  anchor: string;
  /** Each is compared with the one before it. */
  queue: string[];
}

/**
 * The next place to compare with `last`: the first within `widest`, or else the nearest. One pass
 * over the places left.
 */
function nextInChain(left: Set<string>, last: string, widest: number) {
  const people = populationOf(last);
  let nearest: string | null = null;
  let nearestGap = Infinity;
  for (const id of left) {
    const gap = ratio(populationOf(id), people);
    if (gap >= TOO_CLOSE && gap <= widest) {
      return id;
    }

    if (gap >= TOO_CLOSE && gap < nearestGap) {
      nearest = id;
      nearestGap = gap;
    }
  }

  return nearest;
}

function chainFrom([anchor, ...rest]: string[], length: number): Chain | null {
  if (!anchor) {
    return null;
  }

  const left = new Set(rest);
  const queue: string[] = [];
  let last = anchor;
  for (let i = 0; i < length; i++) {
    const widest = FIRST_GAP + ((LAST_GAP - FIRST_GAP) * i) / Math.max(1, length - 1);
    const next = nextInChain(left, last, widest);
    if (!next) {
      return null;
    }

    left.delete(next);
    queue.push(next);
    last = next;
  }

  return { anchor, queue };
}

/** Moves the largest place to the front. */
function largestFirst(ids: string[]) {
  const largest = ids.reduce((a, b) => (populationOf(b) > populationOf(a) ? b : a));
  return [largest, ...ids.filter((id) => id !== largest)];
}

/** Deals a "compare" round: places in a row, each to be judged by the one before. */
export function dealChain(ids: string[], length: number, random: () => number): Chain | null {
  if (length < 1) {
    return null;
  }

  // A round of nearly every place has to ask about a main town far larger than the rest. That easy
  // question comes first, or it would be left for last.
  const nearlyAll = ids.length <= length * 1.3;

  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const order = shuffle(ids, random);
    const chain = chainFrom(nearlyAll ? largestFirst(order) : order, length);
    if (chain) {
      return chain;
    }
  }

  const [anchor, ...queue] = shuffle(ids, random).slice(0, length + 1);
  return anchor && queue.length > 0 ? { anchor, queue } : null;
}

/** The smallest and largest number an "estimate" can give. */
export interface Scale {
  min: number;
  max: number;
}

const LARGEST = 2_000_000;

/** The scale fits what is played, so it gives nothing away the menu didn't say. */
export function scaleFor({ level, minPopulation }: Settings): Scale {
  if (level === "cities") {
    return { min: minPopulation, max: LARGEST };
  }

  return { min: level === "municipalities" ? 300 : 50_000, max: LARGEST };
}

/** Where a number is on the scale, from 0 to 1. Every doubling takes the same room. */
export function placeOnScale({ min, max }: Scale, people: number) {
  return Math.log(people / min) / Math.log(max / min);
}

/** The steps the scale moves in, up to each size: finer than anyone can know. */
const STEPS = [
  { below: 2000, step: 10 },
  { below: 20_000, step: 100 },
  { below: 200_000, step: 1000 },
];
const LARGEST_STEP = 5000;

/** The number at a place on the scale, rounded to one a person would say. */
export function numberAt({ min, max }: Scale, place: number) {
  const exact = min * (max / min) ** place;
  const step = STEPS.find(({ below }) => exact < below)?.step ?? LARGEST_STEP;
  return Math.round(exact / step) * step;
}

/** A scale this wide is marked only at 1,000, 10,000 and so on; a narrower one halfway too. */
const WIDE = 50;

/** The numbers written under the scale. */
export function marksOf({ min, max }: Scale) {
  const digits = max / min > WIDE ? [1] : [1, 3];
  const marks: number[] = [];
  for (let power = 100; power <= max; power *= 10) {
    marks.push(...digits.map((digit) => digit * power));
  }

  return marks.filter((mark) => mark >= min && mark <= max);
}

/** The map's five shades: from how many people each next one starts. */
const SHADES: Record<"provinces" | "municipalities", number[]> = {
  provinces: [100_000, 150_000, 225_000, 400_000],
  municipalities: [5000, 10_000, 20_000, 50_000],
};

/** How dark a region is on the map of people, from 1 to 5. */
export function shadeOf(level: keyof typeof SHADES, people: number) {
  return 1 + SHADES[level].filter((from) => people >= from).length;
}
