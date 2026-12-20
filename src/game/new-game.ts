import { citiesFor } from "~/data/cities";
import { stations } from "~/data/metro";
import { regionsFor } from "~/data/regions";
import { routeAllowance, shuffle } from "./engine";
import { CITY_ROUND, type Route, type Settings } from "./state";
import { distancesFrom, pickRoute } from "./graph";
import type { GameAction, NewGame } from "./reducer";
import { loadBest, recordKey } from "./records";

/** How far apart a route's two ends are, in hops between neighbors. */
const ROUTE_HOPS: Record<"provinces" | "scope" | "municipalities" | "metro", [number, number]> = {
  provinces: [3, 6],
  scope: [3, 6],
  municipalities: [5, 10],
  // Stations sit closer than regions: a route worth playing crosses at least a few of them.
  metro: [5, 12],
};

function newRoute(settings: Settings, pool: string[]): Route | null {
  if (settings.mode !== "route") {
    return null;
  }

  let hops = ROUTE_HOPS.provinces;
  if (settings.level === "municipalities") {
    hops = settings.scope ? ROUTE_HOPS.scope : ROUTE_HOPS.municipalities;
  }
  if (settings.level === "metro") {
    hops = ROUTE_HOPS.metro;
  }

  const picked = pickRoute({ pool, hops, random: Math.random });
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

/** The places a game with these settings plays with, and the order it asks them in. */
function questionsFor(settings: Settings) {
  if (settings.level === "metro") {
    const ids = stations.map((s) => s.id);
    return { ids, queue: shuffle(ids) };
  }

  if (settings.level === "cities") {
    const ids = citiesFor(settings.minPopulation).map((c) => c.id);
    // "Name all" asks for every city; the other modes, a round of them.
    if (settings.mode === "all") {
      return { ids, queue: shuffle(ids) };
    }

    const queue = shuffle(ids).slice(0, CITY_ROUND);
    return { ids: queue, queue };
  }

  const ids = regionsFor(settings.level, settings.scope).map((r) => r.id);
  return { ids, queue: shuffle(ids) };
}

/**
 * Deals a new game: shuffles its questions, picks a route, and reads the best to beat. Not
 * pure (randomness, the clock, storage), so it runs in event handlers and its result goes into
 * a "started" action. Null when no route fits (a scope too small to cross).
 */
function newGame(settings: Settings): NewGame | null {
  const { ids, queue } = questionsFor(settings);
  const route = newRoute(settings, ids);
  if (settings.mode === "route" && !route) {
    return null;
  }

  return {
    regionIds: ids,
    queue,
    route,
    seed: Math.floor(Math.random() * 2 ** 31),
    now: Date.now(),
    previousBest: route ? null : loadBest(recordKey(settings)),
  };
}

/** The action that starts a game with these settings, or null when none can be dealt. */
export function startAction(settings: Settings): GameAction | null {
  const game = newGame(settings);
  return game ? { type: "started", game } : null;
}
