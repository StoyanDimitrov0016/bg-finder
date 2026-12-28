import { stationById } from "~/data/metro";
import { regionById } from "~/data/regions";
import { trainStationById } from "~/data/transport";
import { shuffle } from "~/lib/random";
import type { Route } from "./state";

/** Regions border each other; stations link along the track, and metro ones through passages. */
function neighborsOf(id: string): string[] {
  const place = regionById(id) ?? stationById(id) ?? trainStationById(id);
  return place?.neighbors ?? [];
}

/** Hops from `start` to every region or station reachable inside `pool`. */
export function distancesFrom(start: string, pool: Set<string>): Map<string, number> {
  const distances = new Map([[start, 0]]);
  const queue = [start];

  for (let head = 0; head < queue.length; head++) {
    const id = queue[head] ?? "";
    const distance = distances.get(id) ?? 0;
    for (const neighbor of neighborsOf(id)) {
      if (pool.has(neighbor) && !distances.has(neighbor)) {
        distances.set(neighbor, distance + 1);
        queue.push(neighbor);
      }
    }
  }

  return distances;
}

/**
 * One shortest path from `start` to `end` through `pool`, both ends included.
 * @internal
 */
export function shortestPath(start: string, end: string, pool: Set<string>): string[] {
  const fromEnd = distancesFrom(end, pool);
  const path = [start];
  let current = start;

  while (current !== end) {
    const here = fromEnd.get(current);
    const step = neighborsOf(current).find((id) => {
      return here !== undefined && fromEnd.get(id) === here - 1;
    });
    if (!step) {
      return [];
    }

    path.push(step);
    current = step;
  }

  return path;
}

export interface RoutePick {
  start: string;
  end: string;
  /** One shortest path, both ends included. */
  path: string[];
}

interface PickRouteOptions {
  pool: string[];
  /** Fewest and most hops between start and end. */
  hops: [number, number];
  random: () => number;
}

/** A start and end that are `hops` apart, or as far apart as the pool allows. */
export function pickRoute({ pool, hops, random }: PickRouteOptions): RoutePick | null {
  const poolSet = new Set(pool);
  const starts = shuffle(pool, random);
  let farthest: RoutePick | null = null;
  let farthestHops = 0;

  for (const start of starts) {
    const distances = distancesFrom(start, poolSet);
    const fitting = [...distances].filter(([, d]) => d >= hops[0] && d <= hops[1]);
    const choice = fitting[Math.floor(random() * fitting.length)];
    if (choice) {
      return { start, end: choice[0], path: shortestPath(start, choice[0], poolSet) };
    }

    for (const [end, distance] of distances) {
      if (distance > farthestHops) {
        farthestHops = distance;
        farthest = { start, end, path: [] };
      }
    }
  }

  if (!farthest || farthestHops < 2) {
    return null;
  }

  return { ...farthest, path: shortestPath(farthest.start, farthest.end, poolSet) };
}

/** How a place lies against a route: on a shortest path, one hop off one, or further. */
export function routeFit(route: Route, id: string): "onPath" | "near" | "off" {
  const shortest = route.fromStart.get(route.end) ?? Infinity;
  const via = (route.fromStart.get(id) ?? Infinity) + (route.fromEnd.get(id) ?? Infinity);
  if (via === shortest) {
    return "onPath";
  }

  return via === shortest + 1 ? "near" : "off";
}

/** Whether the revealed regions link start to end. */
export function connects(start: string, end: string, revealed: Set<string>) {
  return distancesFrom(start, new Set([...revealed, start, end])).has(end);
}
