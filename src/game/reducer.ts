import { cities, cityById, pinDistanceKm } from "~/data/cities";
import { lines, stations } from "~/data/metro";
import { mountains, rivers } from "~/data/nature";
import { matchPlate } from "~/data/plates";
import { regionsFor } from "~/data/regions";
import { matchRegions } from "~/lib/names";
import {
  answerCity,
  clickRegion,
  compare,
  currentTarget,
  end,
  estimate,
  guessRoute,
  nameAny,
  nameCurrent,
  next,
  notify,
  placePin,
  showTowns,
  resume,
  skip,
  start,
  tickCountdown,
  toSetup,
  widen,
} from "./engine";
import { RAIL_LINES } from "~/data/rail-lines";
import { roadById, roadsFor, trainStations } from "~/data/transport";
import type { BestRecord, GameKind, GameState, Point, Route, Settings } from "./state";
import { compareBest, keepsBest } from "./records";
import type { SavedRun } from "./saved-run";
import { toggleLine, toggleProvince, toggleRailway, toggleRoads } from "./setup";

/**
 * How long a shown answer stays before the next question: the map moves to it, and it and the
 * guess are worth a look.
 * @internal
 */
export const REVEAL_MS = 2800;
/** The map and the number settle a comparison at a glance when it was right. */
const COMPARED_REVEAL_MS = 1600;

function revealMs(state: GameState) {
  const { feedback, results } = state;
  const right = feedback?.regionId && results[feedback.regionId]?.correct;
  return feedback?.kind === "compared" && right ? COMPARED_REVEAL_MS : REVEAL_MS;
}

/** Everything a new game needs that isn't pure: its shuffled questions, route and seed. */
export interface NewGame {
  kind: GameKind;
  settings: Settings;
  /** What the menu goes back to, when it isn't these settings. */
  menu: Settings | null;
  regionIds: string[];
  queue: string[];
  /** "Compare": the place the first question compares with. */
  anchor: string | null;
  route: Route | null;
  seed: number;
  now: number;
  /** Count down 3-2-1 before the clock and the answers start. */
  countdown: boolean;
  /** A run of this deal to go on with, and when. */
  resume: { run: SavedRun; at: number } | null;
  /** The best played the same way so far, from this browser's storage. */
  previousBest: BestRecord | null;
}

/**
 * Everything that can happen to a game. Actions carry the time and anything random, so the
 * reducer stays pure: the same state and action always give the same next state.
 */
export type GameAction =
  | { type: "settingsChanged"; change: Partial<Settings> }
  | { type: "started"; game: NewGame }
  | { type: "regionClicked"; regionId: string; now: number }
  /** A region clicked on the country map, in the menu or during a game. */
  | { type: "mapSelected"; regionId: string; now: number }
  | { type: "pinPlaced"; point: Point }
  | { type: "pinConfirmed"; now: number }
  | { type: "answered"; text: string; now: number }
  /** "Compare": the place picked as the one with more people. */
  | { type: "compared"; regionId: string; now: number }
  | { type: "estimated"; people: number; now: number }
  | { type: "hintUsed" }
  | { type: "townsShown" }
  | { type: "skipped"; now: number }
  | { type: "gaveUp"; now: number }
  | { type: "quit" }
  | { type: "ticked"; now: number };

/** The places a typed answer names, among what the game's level plays with. */
function matchesFor(settings: Settings, text: string) {
  const { level, provinces } = settings;
  if (level === "cities") {
    // Every city counts, so naming one outside the game's tier still says which it was.
    return matchRegions(text, cities).map((c) => c.id);
  }

  if (level === "metro") {
    return matchRegions(text, stations).map((s) => s.id);
  }

  if (level === "roads") {
    return matchRegions(text, roadsFor([])).map((road) => road.id);
  }

  if (level === "trains") {
    return matchRegions(text, trainStations).map((station) => station.id);
  }

  if (level === "rivers") {
    return matchRegions(text, rivers).map(({ id }) => id);
  }

  if (level === "mountains") {
    return matchRegions(text, mountains).map(({ id }) => id);
  }

  if (level === "plates") {
    return matchPlate(
      text,
      regionsFor(level, provinces).map((r) => r.id),
    );
  }

  return matchRegions(text, regionsFor(level, provinces)).map((r) => r.id);
}

/** "Both" mode: a name counts only together with a pin. */
function answerBoth(state: GameState, matches: string[]) {
  const target = currentTarget(state);
  const city = target ? cityById(target) : null;
  if (matches.length === 0) {
    return notify(state, "unknown");
  }

  if (!state.pin || !city) {
    return notify(state, "needPin");
  }

  return answerCity(state, { pin: state.pin, distanceKm: pinDistanceKm(state.pin, city), matches });
}

function answer(state: GameState, text: string, now: number) {
  const matches = matchesFor(state.settings, text);
  const { mode } = state.settings;
  if (mode === "both") {
    return answerBoth(state, matches);
  }

  if (mode === "all") {
    return nameAny(state, matches, now);
  }

  if (mode === "route") {
    return guessRoute(state, matches, now);
  }

  return nameCurrent(state, matches, now);
}

/** "Find" with cities: locks in the pin where it stands. */
function confirmPin(state: GameState) {
  const target = currentTarget(state);
  const city = target ? cityById(target) : null;
  if (!city || !state.pin) {
    return state;
  }

  return answerCity(state, {
    pin: state.pin,
    distanceKm: pinDistanceKm(state.pin, city),
    matches: null,
  });
}

/** The menu picks provinces to play their municipalities, or railway lines; a game takes the click as an answer. */
function selectOnMap(state: GameState, regionId: string, now: number) {
  const { level } = state.settings;
  if (state.phase === "setup" && level === "municipalities") {
    const change = toggleProvince(state.settings, regionId);
    return { ...state, settings: { ...state.settings, ...change } };
  }

  if (state.phase === "setup" && level === "trains") {
    const line = RAIL_LINES.find((id) => id === regionId);
    const change = line ? toggleRailway(state.settings, line) : {};
    return { ...state, settings: { ...state.settings, ...change } };
  }

  if (state.phase === "setup" && level === "roads") {
    const road = roadById(regionId);
    const change = road ? toggleRoads(state.settings, road.kind) : {};
    return { ...state, settings: { ...state.settings, ...change } };
  }

  if (state.phase === "setup" && level === "metro") {
    const line = lines.find(({ id }) => id === regionId);
    const change = line ? toggleLine(state.settings, line.id) : {};
    return { ...state, settings: { ...state.settings, ...change } };
  }

  if (state.settings.mode === "compare") {
    return compare(state, regionId);
  }

  // Cities are answered with a pin, not by the province under it.
  return level === "cities" ? state : clickRegion(state, regionId, now);
}

/** The clock: ends the countdown, ends a timed game, and moves on from a shown answer. */
function tick(state: GameState, now: number) {
  if (state.phase !== "playing") {
    return state;
  }

  if (state.clockPending) {
    return tickCountdown(state, now);
  }

  const { timeLimit } = state.settings;
  if (timeLimit && now - state.startedAt >= timeLimit * 1000) {
    return end(state, now, "timeUp");
  }

  if (state.revealEndsAt !== null && now >= state.revealEndsAt) {
    return next(state, now);
  }

  return state;
}

/** What a player does to answer: none of it counts while the countdown runs. */
const ANSWERING = new Set<GameAction["type"]>([
  "regionClicked",
  "mapSelected",
  "pinPlaced",
  "pinConfirmed",
  "answered",
  "compared",
  "estimated",
  "hintUsed",
  "townsShown",
  "skipped",
]);

function transition(state: GameState, action: GameAction): GameState {
  if (state.clockPending && ANSWERING.has(action.type)) {
    return state;
  }

  switch (action.type) {
    case "settingsChanged": {
      const menu = state.menu && { ...state.menu, ...action.change };
      return { ...state, settings: { ...state.settings, ...action.change }, menu };
    }
    case "started": {
      const { game } = action;
      const fresh = start(state, game);
      const started = game.resume ? resume(fresh, game.resume.run, game.resume.at) : fresh;
      return { ...started, previousBest: game.previousBest };
    }
    case "regionClicked": {
      return clickRegion(state, action.regionId, action.now);
    }
    case "mapSelected": {
      return selectOnMap(state, action.regionId, action.now);
    }
    case "pinPlaced": {
      return placePin(state, action.point);
    }
    case "pinConfirmed": {
      return confirmPin(state);
    }
    case "answered": {
      return answer(state, action.text, action.now);
    }
    case "compared": {
      return compare(state, action.regionId);
    }
    case "estimated": {
      return estimate(state, action.people);
    }
    case "townsShown": {
      return showTowns(state);
    }
    case "hintUsed": {
      return widen(state);
    }
    case "skipped": {
      return skip(state);
    }
    case "gaveUp": {
      return end(state, action.now, "gaveUp");
    }
    case "quit": {
      return toSetup(state);
    }
    case "ticked": {
      return tick(state, action.now);
    }
  }
}

/** Which second of the game, or of the countdown before it, a moment is in. */
function secondOf({ startedAt }: GameState, now: number) {
  return Math.floor((now - startedAt) / 1000);
}

function timeOf(action: GameAction) {
  if (action.type === "started") {
    return action.game.now;
  }

  return "now" in action ? action.now : null;
}

/**
 * The game's reducer. After each transition it keeps the clock's time, schedules the move on
 * from a newly shown answer, and compares a finished quiz with the best before it.
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  const changed = transition(state, action);
  const now = timeOf(action) ?? changed.now;
  let revealEndsAt = changed.revealing ? changed.revealEndsAt : null;
  if (changed.revealing && !state.revealing) {
    revealEndsAt = now + revealMs(changed);
  }

  let best = changed.best;
  if (changed.phase === "done" && state.phase !== "done" && keepsBest(changed)) {
    best = compareBest(changed, changed.previousBest);
  }

  // The clock shows whole seconds: between them nothing on the screen changes.
  if (changed === state && secondOf(state, now) === secondOf(state, state.now)) {
    return state;
  }

  return { ...changed, now, revealEndsAt, best };
}
