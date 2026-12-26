import { citiesFor } from "~/data/cities";
import { stationsFor } from "~/data/metro";
import { mountains, rivers } from "~/data/nature";
import { regionsFor } from "~/data/regions";
import { roadsFor, trainStationsFor } from "~/data/transport";
import { type Progress, weakSpots } from "~/progress/progress";
import { newSeed, seededRandom, shuffle } from "~/lib/random";
import { routeAllowance } from "./engine";
import { asksPeople } from "./modes";
import { dealChain } from "./people";
import { questionCount } from "./setup";
import { type GameKind, type GameState, type Route, type Settings, menuSettings } from "./state";
import { distancesFrom, pickRoute } from "./graph";
import type { GameAction, NewGame } from "./reducer";
import { loadBest, recordKey } from "./records";

/** How far apart a route's two ends are, in hops between neighbors. */
const ROUTE_HOPS: Record<
  "provinces" | "scope" | "municipalities" | "trains" | "metro",
  [number, number]
> = {
  provinces: [3, 6],
  scope: [3, 6],
  municipalities: [5, 10],
  trains: [4, 9],
  // Stations sit closer than regions: a route worth playing crosses at least a few of them.
  metro: [5, 12],
};

function newRoute(settings: Settings, pool: string[], random: () => number): Route | null {
  if (settings.mode !== "route") {
    return null;
  }

  let hops = ROUTE_HOPS.provinces;
  if (settings.level === "municipalities") {
    hops = settings.provinces.length > 0 ? ROUTE_HOPS.scope : ROUTE_HOPS.municipalities;
  }
  if (settings.level === "metro" || settings.level === "trains") {
    hops = ROUTE_HOPS[settings.level];
  }

  const picked = pickRoute({ pool, hops, random });
  if (!picked) {
    return null;
  }

  const interior = picked.path.length - 2;
  const inPlay = new Set(pool);
  return {
    ...picked,
    maxGuesses: routeAllowance(interior),
    guesses: [],
    fromStart: distancesFrom(picked.start, inPlay),
    fromEnd: distancesFrom(picked.end, inPlay),
  };
}

/** The ids of every place these settings play with. */
function placesOf(settings: Settings) {
  if (settings.level === "metro") {
    return stationsFor(settings.lines).map((s) => s.id);
  }

  if (settings.level === "cities") {
    return citiesFor(settings.minPopulation).map((c) => c.id);
  }

  if (settings.level === "roads") {
    return roadsFor(settings.roads).map((road) => road.id);
  }

  if (settings.level === "trains") {
    return trainStationsFor(settings.railways).map((station) => station.id);
  }

  if (settings.level === "rivers") {
    return rivers.map(({ id }) => id);
  }

  if (settings.level === "mountains") {
    return mountains.map(({ id }) => id);
  }

  return regionsFor(settings.level, settings.provinces).map((r) => r.id);
}

interface DealOptions {
  settings: Settings;
  /** Decides everything random: the same seed and settings deal the same game anywhere. */
  seed: number;
  /** When the game (or its countdown) starts. */
  now: number;
  countdown: boolean;
  resume?: NewGame["resume"];
  kind?: GameKind;
  /** What the menu goes back to, when it isn't `settings`. */
  menu?: Settings | null;
  /** Practice: ask about exactly these places, in this order. */
  only?: string[] | null;
}

/**
 * Deals a game: shuffles its questions, picks a route, and reads the best to beat. Null when no
 * route fits (a scope too small to cross), or there is nothing to compare with.
 */
export function dealGame({
  settings,
  seed,
  now,
  countdown,
  resume = null,
  kind = "free",
  menu = null,
  only = null,
}: DealOptions): NewGame | null {
  const random = seededRandom(seed);
  const ids = placesOf(settings);
  const count = questionCount(settings);
  const chain = settings.mode === "compare" ? dealChain(ids, count, random) : null;
  const queue = only ?? chain?.queue ?? shuffle(ids, random).slice(0, count);
  const route = newRoute(settings, ids, random);
  if ((settings.mode === "route" && !route) || (settings.mode === "compare" && !chain)) {
    return null;
  }

  return {
    kind,
    settings,
    menu,
    regionIds: ids,
    queue,
    anchor: chain?.anchor ?? null,
    route,
    seed,
    now,
    countdown,
    resume,
    previousBest: route || kind !== "free" ? null : loadBest(recordKey(settings)),
  };
}

/** The action that starts a solo game with these settings, or null when none can be dealt. */
export function startAction(settings: Settings): GameAction | null {
  const countdown = settings.mode === "all" && settings.timeLimit !== null;
  const game = dealGame({ settings, seed: newSeed(), now: Date.now(), countdown });
  return game ? { type: "started", game } : null;
}

function practiceMode(mode: Settings["mode"]): Settings["mode"] {
  if (mode === "all") {
    return "name";
  }

  return mode === "compare" ? "estimate" : mode;
}

/** Practice asks about at most this many places; there is always another round. */
export const PRACTICE_ROUND = 20;

/**
 * Starts a practice round of the places in `ids`, or of some when there are many. What "name
 * all" missed is asked one by one: the map shows a place, and the player names it. What
 * "compare" missed is learnt by its number.
 */
export function practiceAction(state: GameState, ids: string[]): GameAction | null {
  return practise(
    { ...state.settings, mode: practiceMode(state.settings.mode) },
    menuSettings(state),
    ids,
  );
}

/** Starts a practice round, from the menu, of the places of a level the player knows the least. */
export function weakSpotsAction(state: GameState, level: Settings["level"], progress: Progress) {
  const { settings } = state;
  const { mode: chosen } = settings;
  // The knowledge map is about where places are.
  const asks = chosen !== "all" && chosen !== "route" && !asksPeople(chosen);
  const mode = settings.level === level && asks ? chosen : "find";
  // Every place the knowledge map shows, whatever the menu narrows it to.
  const practice: Settings = {
    ...settings,
    level,
    mode,
    provinces: [],
    lines: [],
    roads: [],
    railways: [],
    minPopulation: 10_000,
  };
  // Shuffled first: places nobody asked about yet are all equally unknown.
  const places = shuffle(placesOf(practice), Math.random);
  return practise(practice, menuSettings(state), weakSpots(progress, level, places));
}

function practise(settings: Settings, menu: Settings, ids: string[]): GameAction | null {
  const seed = newSeed();
  const game = dealGame({
    kind: "practice",
    settings: { ...settings, timeLimit: null, roundSize: null },
    menu,
    only: shuffle(ids, seededRandom(seed)).slice(0, PRACTICE_ROUND),
    seed,
    now: Date.now(),
    countdown: false,
  });
  return game ? { type: "started", game } : null;
}
