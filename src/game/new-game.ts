import { citiesFor } from "~/data/cities";
import { stationsFor } from "~/data/metro";
import { regionsFor } from "~/data/regions";
import { newSeed, seededRandom, shuffle } from "~/lib/random";
import { routeAllowance } from "./engine";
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

function newRoute(settings: Settings, pool: string[], random: () => number): Route | null {
  if (settings.mode !== "route") {
    return null;
  }

  let hops = ROUTE_HOPS.provinces;
  if (settings.level === "municipalities") {
    hops = settings.provinces.length > 0 ? ROUTE_HOPS.scope : ROUTE_HOPS.municipalities;
  }
  if (settings.level === "metro") {
    hops = ROUTE_HOPS.metro;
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

/** The places a game with these settings plays with, and the order it asks them in. */
function questionsFor(settings: Settings, random: () => number) {
  if (settings.level === "metro") {
    const ids = stationsFor(settings.lines).map((s) => s.id);
    return { ids, queue: shuffle(ids, random) };
  }

  if (settings.level === "cities") {
    const ids = citiesFor(settings.minPopulation).map((c) => c.id);
    // "Name all" asks for every city; the other modes, a round of them.
    if (settings.mode === "all") {
      return { ids, queue: shuffle(ids, random) };
    }

    const queue = shuffle(ids, random).slice(0, CITY_ROUND);
    return { ids: queue, queue };
  }

  const ids = regionsFor(settings.level, settings.provinces).map((r) => r.id);
  return { ids, queue: shuffle(ids, random) };
}

interface DealOptions {
  settings: Settings;
  /** Decides everything random: the same seed and settings deal the same game anywhere. */
  seed: number;
  /** When the game (or its countdown) starts. */
  now: number;
  countdown: boolean;
  resume?: NewGame["resume"];
}

/**
 * Deals a game: shuffles its questions, picks a route, and reads the best to beat. Null when no
 * route fits (a scope too small to cross).
 */
export function dealGame({
  settings,
  seed,
  now,
  countdown,
  resume = null,
}: DealOptions): NewGame | null {
  const random = seededRandom(seed);
  const { ids, queue } = questionsFor(settings, random);
  const route = newRoute(settings, ids, random);
  if (settings.mode === "route" && !route) {
    return null;
  }

  return {
    settings,
    regionIds: ids,
    queue,
    route,
    seed,
    now,
    countdown,
    resume,
    previousBest: route ? null : loadBest(recordKey(settings)),
  };
}

/** The action that starts a solo game with these settings, or null when none can be dealt. */
export function startAction(settings: Settings): GameAction | null {
  const game = dealGame({ settings, seed: newSeed(), now: Date.now(), countdown: false });
  return game ? { type: "started", game } : null;
}
