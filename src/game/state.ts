import type { CityTier } from "~/data/city-tiers";
import type { MetroLine } from "~/data/metro";
import type { Level } from "~/data/regions";
import type { RailLine } from "~/data/rail-lines";
import type { RoadKind } from "~/data/road-kinds";

/*
 * The game's domain model: its settings, its state and the rules' fixed numbers. The rules that
 * change the state live in engine.ts.
 */

/**
 * "route": link two regions across a map with no inner borders, in as few guesses as you can.
 * "both" (cities only): pin the city on the map and type its name.
 * "compare": which has more people, the next place or the last one, whose number is known?
 * "estimate": how many people live there, on a scale.
 */
export type Mode = "find" | "name" | "all" | "route" | "both" | "compare" | "estimate";

/** How many questions a "find" or "name" round asks at most; cities have their own round. */
export const ROUND_SIZES = [10, 20] as const;
type RoundSize = (typeof ROUND_SIZES)[number];

/**
 * "free": played from the menu or in a room. "practice": a round of picked places, such as the
 * ones just missed. "daily": the day's challenge. Only free games keep a best result.
 */
export type GameKind = "free" | "practice" | "daily";

export type Point = [number, number];

/** The map under the metro: drawn, or from space. */
export type MetroStyle = "drawn" | "satellite";

export interface Settings {
  level: Level;
  /** Municipalities: the provinces whose municipalities are played; empty is all of them. */
  provinces: string[];
  /** Metro: the lines whose stations are played; empty is all four. */
  lines: MetroLine[];
  /** Roads: the kinds that are played; empty is all of them. */
  roads: RoadKind[];
  /** Trains: the main lines that are played; empty is all of them. */
  railways: RailLine[];
  mode: Mode;
  /** Seconds, for "name all" mode; null plays without a clock. */
  timeLimit: number | null;
  /** "Find" and "name", except cities: a round this long; null asks about every place. */
  roundSize: RoundSize | null;
  /** Smallest town a city game includes. */
  minPopulation: CityTier;
  /** City rounds: pan and zoom the satellite image anywhere, instead of near the city. */
  freeView: boolean;
  /** The metro level's map style. */
  metroStyle: MetroStyle;
}

export interface Result {
  correct: boolean;
  /** Attempts it took, counting the right one. */
  tries: number;
  /** Pinned city rounds: how far the pin landed. Those and "estimate" score points. */
  distanceKm?: number;
  points?: number;
  /** "Estimate": the number the player gave. */
  guess?: number;
}

/** A finished quiz, as the best results keep it. */
export interface BestRecord {
  /** Right answers, or points in the games that score them. */
  correct: number;
  ms: number;
}

export interface BestResult {
  /** This game's own result. */
  record: BestRecord;
  /** The best before this game. */
  previous: BestRecord | null;
  improved: boolean;
  /** How much slower than the best, negative when faster; null when there is no fair race. */
  behindMs: number | null;
}

export type FeedbackKind =
  | "right"
  | "wrong"
  | "unknown"
  | "already"
  | "reveal"
  | "pinned"
  | "compared"
  | "estimated"
  // "Both" mode: a name was sent before the pin was placed.
  | "needPin";

export interface Feedback {
  kind: FeedbackKind;
  /** The region the feedback is about: the one clicked, named or revealed. */
  regionId: string | null;
  /** Changes on every feedback, so the same kind twice in a row still animates. */
  nonce: number;
}

export interface Route {
  start: string;
  end: string;
  /** One shortest path, both ends included. */
  path: string[];
  maxGuesses: number;
  /** Regions named so far, in order. */
  guesses: string[];
  /**
   * Hops from each end to every place in play, measured once when the route is dealt: the pool
   * doesn't change during a game, and the map and the feedback read them on every tick.
   */
  fromStart: ReadonlyMap<string, number>;
  fromEnd: ReadonlyMap<string, number>;
}

export interface GameState {
  phase: "setup" | "playing" | "done";
  kind: GameKind;
  settings: Settings;
  /** What the menu goes back to, when this game's settings are not the player's choice. */
  menu: Settings | null;
  /** Every place in play; a short round asks only about those in `queue`. */
  regionIds: string[];
  /** The places the game is about, in the order "find" and "name" ask them. */
  queue: string[];
  /** "Compare": the place the first question compares with; the rest go by the one before. */
  anchor: string | null;
  index: number;
  /** Wrong attempts on the current region. */
  tries: number;
  /** Pinned city rounds: the towns' dots are on the map, and the pin snaps to them. */
  townsShown: boolean;
  /** The last wrong place picked for this question: it stays marked until the next one. */
  guess: string | null;
  /** True while the answer is shown after a miss; input is ignored until `next`. */
  revealing: boolean;
  results: Record<string, Result>;
  feedback: Feedback | null;
  startedAt: number;
  /**
   * Timed "name all" and every room game: a 3-2-1 countdown runs from `startedAt` before the
   * clock starts, so reading the prompt costs no time. Answers wait for it too.
   */
  clockPending: boolean;
  endedAt: number | null;
  endReason: "complete" | "timeUp" | "gaveUp" | "outOfGuesses" | null;
  /** Fixes the random parts of a game (which plate is shown) across renders. */
  seed: number;
  route: Route | null;
  /** City rounds: where the player's pin is, in map units. */
  pin: Point | null;
  /** The time of the last action or clock tick: what the clock shows. */
  now: number;
  /** While an answer is shown: when the game moves on to the next question. */
  revealEndsAt: number | null;
  /** Quiz games: the best played the same way before this game, read when it starts. */
  previousBest: BestRecord | null;
  /** Once a quiz ends: how it compares with `previousBest`. */
  best: BestResult | null;
}

export const MAX_TRIES = 3;
/** The countdown before a timed "name all" or a room game starts. */
export const COUNTDOWN_MS = 3000;
/** Cities asked in one game (except "name all", which asks for every one). */
export const CITY_ROUND = 10;
/** Questions in a round about how many people live somewhere. */
export const PEOPLE_ROUND = 10;
/** A pin this close to the city counts as found. */
export const PIN_RADIUS_KM = 15;

export function initialState(settings: Settings): GameState {
  return {
    phase: "setup",
    kind: "free",
    settings,
    menu: null,
    regionIds: [],
    queue: [],
    anchor: null,
    index: 0,
    tries: 0,
    townsShown: false,
    guess: null,
    revealing: false,
    results: {},
    feedback: null,
    startedAt: 0,
    clockPending: false,
    endedAt: null,
    endReason: null,
    seed: 0,
    route: null,
    pin: null,
    now: 0,
    revealEndsAt: null,
    previousBest: null,
    best: null,
  };
}

/** Tries used on this question: wrong answers, and hints, which cost a try each. */
export function triesUsed(state: GameState) {
  return state.tries + (state.townsShown ? 1 : 0);
}

/** The settings the player chose in the menu, whatever game is on. */
export function menuSettings(state: GameState) {
  return state.menu ?? state.settings;
}
