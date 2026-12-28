import { pointInCountry } from "~/data/border";
import { nearestCity } from "~/data/cities";
import { populationOf } from "~/data/places";
import { connects } from "./graph";
import { closeness, isClose } from "./people";
import type { SavedRun } from "./saved-run";
import {
  type Point,
  type GameKind,
  type Settings,
  type Result,
  type FeedbackKind,
  type Feedback,
  type Route,
  type GameState,
  MAX_TRIES,
  COUNTDOWN_MS,
  PIN_RADIUS_KM,
  initialState,
  menuSettings,
  triesUsed,
} from "./state";

/** Points for a pin on the spot; they halve about every 20 km. */
const PIN_POINTS = 1000;
const PIN_FALLOFF_KM = 30;
/** Points for the right name in "both" mode. */
const NAME_POINTS = 500;
/** Points for the exact number in "estimate". */
const ESTIMATE_POINTS = 1000;
/** Share of the points each hint costs. */
const HINT_COST = 0.2;

interface StartOptions {
  kind: GameKind;
  settings: Settings;
  menu: Settings | null;
  regionIds: string[];
  queue: string[];
  anchor: string | null;
  now: number;
  seed: number;
  route: Route | null;
  /** Count down 3-2-1 first: a timed game, or a room, where everyone starts together. */
  countdown: boolean;
}

export function start(state: GameState, options: StartOptions): GameState {
  return {
    ...initialState(options.settings),
    phase: "playing",
    kind: options.kind,
    menu: options.menu,
    regionIds: options.regionIds,
    queue: options.queue,
    anchor: options.anchor,
    startedAt: options.now,
    clockPending: options.countdown,
    feedback: state.feedback,
    seed: options.seed,
    route: options.route,
  };
}

/** Goes on with a run of this same deal, from before a reload; `now` is when it's resumed. */
export function resume(state: GameState, run: SavedRun, now: number): GameState {
  const route = state.route ? { ...state.route, guesses: run.guesses } : null;
  const { index, tries, townsShown, results } = run;
  const resumed = { ...state, index, tries, townsShown, results, route };
  const asks = state.settings.mode !== "all" && state.settings.mode !== "route";
  if (!asks || index < state.queue.length) {
    return resumed;
  }

  // Its last answer was on screen: the countdown is long over, and the clock ran until now.
  const startedAt = state.clockPending ? state.startedAt + COUNTDOWN_MS : state.startedAt;
  const over = { ...resumed, startedAt, clockPending: false };
  return finish(over, Math.max(now, startedAt), "complete");
}

/** Extra guesses allowed beyond the shortest route. */
export function routeAllowance(interior: number) {
  return interior + Math.max(3, Math.ceil(interior * 0.6));
}

export function currentTarget(state: GameState): string | null {
  const mode = state.settings.mode;
  if (state.phase !== "playing" || mode === "all" || mode === "route") {
    return null;
  }

  return state.queue[state.index] ?? null;
}

function feedback(state: GameState, kind: FeedbackKind, regionId: string | null): Feedback {
  return { kind, regionId, nonce: (state.feedback?.nonce ?? 0) + 1 };
}

/** Feedback that changes nothing else, such as an unknown name. */
export function notify(state: GameState, kind: "unknown" | "needPin"): GameState {
  return { ...state, feedback: feedback(state, kind, null) };
}

function finish(state: GameState, now: number, reason: GameState["endReason"]): GameState {
  // Ending during the countdown took no time at all.
  const startedAt = state.clockPending ? now : state.startedAt;
  return {
    ...state,
    phase: "done",
    startedAt,
    clockPending: false,
    endedAt: now,
    endReason: reason,
    revealing: false,
  };
}

/** Ends the countdown once it has run (see `clockPending`); the clock starts from that moment. */
export function tickCountdown(state: GameState, now: number): GameState {
  const ends = state.startedAt + COUNTDOWN_MS;
  if (!state.clockPending || state.phase !== "playing" || now < ends) {
    return state;
  }

  return { ...state, startedAt: ends, clockPending: false };
}

/** Moves to the next region, or ends the game after the last one. */
export function next(state: GameState, now: number): GameState {
  const index = state.index + 1;
  if (index >= state.queue.length) {
    return finish({ ...state, index }, now, "complete");
  }

  return { ...state, index, tries: 0, townsShown: false, revealing: false, pin: null };
}

function answerRight(state: GameState, target: string, now: number): GameState {
  const results = { ...state.results, [target]: { correct: true, tries: state.tries + 1 } };
  const answered = { ...state, results, feedback: feedback(state, "right", target) };

  return next(answered, now);
}

function answerWrong(state: GameState, target: string, regionId: string | null): GameState {
  const tries = state.tries + 1;
  const kind = regionId ? "wrong" : "unknown";
  if (tries < MAX_TRIES) {
    return { ...state, tries, feedback: feedback(state, kind, regionId) };
  }

  return reveal({ ...state, tries }, target);
}

function reveal(state: GameState, target: string): GameState {
  const results = { ...state.results, [target]: { correct: false, tries: state.tries } };
  return { ...state, results, revealing: true, feedback: feedback(state, "reveal", target) };
}

/** "Find" mode: the player clicked a region. */
export function clickRegion(state: GameState, regionId: string, now: number): GameState {
  const target = currentTarget(state);
  if (!target || state.revealing || state.settings.mode !== "find") {
    return state;
  }

  if (regionId === target) {
    return answerRight(state, target, now);
  }

  return answerWrong(state, target, regionId);
}

/** "Name" mode: the player typed an answer; `matches` are the regions it names. */
export function nameCurrent(state: GameState, matches: string[], now: number): GameState {
  const target = currentTarget(state);
  if (!target || state.revealing || state.settings.mode !== "name") {
    return state;
  }

  if (matches.includes(target)) {
    return answerRight(state, target, now);
  }

  return answerWrong(state, target, matches[0] ?? null);
}

export function skip(state: GameState): GameState {
  const target = currentTarget(state);
  if (!target || state.revealing) {
    return state;
  }

  return reveal(state, target);
}

/** Whether a question pins its city on the map. */
export function isPinning(state: GameState) {
  const { level, mode } = state.settings;
  return state.phase === "playing" && level === "cities" && (mode === "find" || mode === "both");
}

/** A hint costs a try, and the last one can't be spent. */
export function canTakeHint(state: GameState) {
  return currentTarget(state) !== null && !state.revealing && triesUsed(state) < MAX_TRIES - 1;
}

/** Satellite hint: zooms the image out. */
export function widen(state: GameState): GameState {
  return canTakeHint(state) ? { ...state, tries: state.tries + 1 } : state;
}

/** Map hint: shows the towns, and the pin snaps to them, also one already down. */
export function showTowns(state: GameState): GameState {
  if (!isPinning(state) || state.townsShown || !canTakeHint(state)) {
    return state;
  }

  return { ...state, townsShown: true, pin: state.pin && nearestCity(state.pin).point };
}

/** How far outside the country, in map units, a pin still lands: on the border, for the coast. */
const PIN_SLACK = 30;

/**
 * Pinned city rounds: puts the pin down, or moves it; nothing counts until it's confirmed. A
 * click outside the country changes nothing.
 */
export function placePin(state: GameState, point: Point): GameState {
  if (!isPinning(state) || state.revealing) {
    return state;
  }

  const inCountry = pointInCountry(point, PIN_SLACK);
  if (!inCountry) {
    return state;
  }

  return { ...state, pin: state.townsShown ? nearestCity(inCountry).point : inCountry };
}

function pinPoints(distanceKm: number) {
  return Math.round(PIN_POINTS * Math.exp(-distanceKm / PIN_FALLOFF_KM));
}

interface CityAnswer {
  pin: Point;
  distanceKm: number;
  /** "Both" mode: the cities the typed name matches; null when only pinning. */
  matches: string[] | null;
}

/** A pinned city round ("find" or "both"): scores it and shows the answer. */
export function answerCity(state: GameState, answer: CityAnswer): GameState {
  const target = currentTarget(state);
  if (!target || state.revealing) {
    return state;
  }

  const nameRight = answer.matches?.includes(target) ?? false;
  const correct = answer.matches ? nameRight : answer.distanceKm <= PIN_RADIUS_KM;
  const earned = pinPoints(answer.distanceKm) + (nameRight ? NAME_POINTS : 0);
  const points = Math.round(earned * (1 - HINT_COST * triesUsed(state)));
  const result: Result = {
    correct,
    tries: triesUsed(state) + 1,
    distanceKm: answer.distanceKm,
    points,
  };

  return {
    ...state,
    pin: answer.pin,
    results: { ...state.results, [target]: result },
    revealing: true,
    feedback: feedback(state, "pinned", target),
  };
}

/** "Compare": the place whose number is known, to judge the current one by. */
export function comparedWith(state: GameState): string | null {
  if (state.settings.mode !== "compare") {
    return null;
  }

  return state.index === 0 ? state.anchor : (state.queue[state.index - 1] ?? null);
}

/** "Compare": the player picks the one of the two with more people. */
export function compare(state: GameState, picked: string): GameState {
  const target = currentTarget(state);
  const known = comparedWith(state);
  const pair = [target, known];
  if (!target || !known || !pair.includes(picked) || state.revealing) {
    return state;
  }

  const other = picked === target ? known : target;
  const correct = populationOf(picked) >= populationOf(other);
  return {
    ...state,
    results: { ...state.results, [target]: { correct, tries: 1 } },
    revealing: true,
    feedback: feedback(state, "compared", target),
  };
}

/** "Estimate": scores the player's number by how close it is, and shows the real one. */
export function estimate(state: GameState, guess: number): GameState {
  const target = currentTarget(state);
  if (!target || state.revealing || state.settings.mode !== "estimate") {
    return state;
  }

  const actual = populationOf(target);
  const points = Math.round(ESTIMATE_POINTS * closeness(guess, actual));
  const result: Result = { correct: isClose(guess, actual), tries: 1, points, guess };
  return {
    ...state,
    results: { ...state.results, [target]: result },
    revealing: true,
    feedback: feedback(state, "estimated", target),
  };
}

/** "Name all" mode: marks the first not-yet-found region the answer names. */
export function nameAny(state: GameState, matches: string[], now: number): GameState {
  if (state.phase !== "playing" || state.settings.mode !== "all" || state.clockPending) {
    return state;
  }

  if (matches.length === 0) {
    return { ...state, feedback: feedback(state, "unknown", null) };
  }

  // Cities match by name across every size, so a smaller town can name one outside the game.
  const inGame = matches.filter((id) => state.regionIds.includes(id));
  if (inGame.length === 0) {
    return { ...state, feedback: feedback(state, "wrong", matches[0] ?? null) };
  }

  const fresh = inGame.find((id) => !state.results[id]);
  if (!fresh) {
    return { ...state, feedback: feedback(state, "already", inGame[0] ?? null) };
  }

  const results = { ...state.results, [fresh]: { correct: true, tries: 1 } };
  const found = { ...state, results, feedback: feedback(state, "right", fresh) };
  if (Object.keys(results).length >= state.regionIds.length) {
    return finish(found, now, "complete");
  }

  return found;
}

/** "Route" mode: reveals the region the answer names; wins once start and end connect. */
export function guessRoute(state: GameState, matches: string[], now: number): GameState {
  const route = state.route;
  if (state.phase !== "playing" || !route) {
    return state;
  }

  // A place that isn't in play, such as a station on a line left out, costs no guess.
  const inPlay = matches.filter((id) => state.regionIds.includes(id));
  if (inPlay.length === 0) {
    return { ...state, feedback: feedback(state, "unknown", null) };
  }

  const taken = new Set([route.start, route.end, ...route.guesses]);
  const fresh = inPlay.find((id) => !taken.has(id));
  if (!fresh) {
    return { ...state, feedback: feedback(state, "already", inPlay[0] ?? null) };
  }

  const guesses = [...route.guesses, fresh];
  const guessed = {
    ...state,
    route: { ...route, guesses },
    feedback: feedback(state, "right", fresh),
  };
  if (connects(route.start, route.end, new Set(guesses))) {
    return finish(guessed, now, "complete");
  }

  if (guesses.length >= route.maxGuesses) {
    return finish(guessed, now, "outOfGuesses");
  }

  return guessed;
}

/** Ends the game early; everything not yet answered counts as missed. */
export function end(state: GameState, now: number, reason: "timeUp" | "gaveUp"): GameState {
  if (state.phase !== "playing") {
    return state;
  }

  const results = { ...state.results };
  for (const id of state.queue) {
    results[id] ??= { correct: false, tries: 0 };
  }

  return finish({ ...state, results }, now, reason);
}

export function toSetup(state: GameState): GameState {
  return initialState(menuSettings(state));
}

export interface Summary {
  correct: number;
  firstTry: number;
  total: number;
  elapsedMs: number;
  missed: string[];
  /** In the games that score them. */
  points: number;
  /** Pinned city rounds only. */
  averageKm: number | null;
}

export function summarize(state: GameState, now: number): Summary {
  const results = Object.entries(state.results);
  const distances = results.flatMap(([, r]) => (r.distanceKm === undefined ? [] : [r.distanceKm]));

  return {
    correct: results.filter(([, r]) => r.correct).length,
    firstTry: results.filter(([, r]) => r.correct && r.tries === 1).length,
    total: state.queue.length,
    elapsedMs: (state.endedAt ?? now) - state.startedAt,
    missed: state.queue.filter((id) => !state.results[id]?.correct),
    points: results.reduce((sum, [, r]) => sum + (r.points ?? 0), 0),
    averageKm: distances.length
      ? distances.reduce((sum, km) => sum + km, 0) / distances.length
      : null,
  };
}
