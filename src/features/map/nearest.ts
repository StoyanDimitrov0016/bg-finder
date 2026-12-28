import type { Point } from "~/game/state";
import type { MapPoint } from "~/game/view";
import type { RoadLine } from "~/data/transport-paths";

/** What a click would choose, and where on the map it is. */
export interface Snap {
  id: string;
  point: Point;
}

/** Of the reach: roads this close to a click are both hit, on a shared way or at a crossing. */
const BOTH_HIT = 0.25;

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The closest dot within reach, which is in map units too. */
export function nearestDot(dots: MapPoint[], at: Point, reach: number): Snap | null {
  let best: Snap | null = null;
  let bestDistance = reach;
  for (const { id, point } of dots) {
    const distance = apart(point, at);
    if (distance < bestDistance) {
      best = { id, point };
      bestDistance = distance;
    }
  }

  return best;
}

/** The point of a stretch between two corners that is closest to another. */
function closestOn(a: Point, b: Point, at: Point): Point {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const along = ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.min(1, Math.max(0, along));
  return [a[0] + t * dx, a[1] + t * dy];
}

/** The closest road within reach. Where roads meet or share the way, the one asked for is meant. */
export function nearestRoad(
  roads: Array<{ id: string; line: RoadLine }>,
  asked: string | null,
  at: Point,
  reach: number,
): Snap | null {
  let best: Snap | null = null;
  let bestDistance = reach;
  let askedDistance = Infinity;
  for (const { id, line } of roads) {
    for (const stretch of line.stretches) {
      for (const [i, corner] of stretch.entries()) {
        const point = closestOn(stretch[i - 1] ?? corner, corner, at);
        const distance = apart(point, at);
        if (id === asked) {
          askedDistance = Math.min(askedDistance, distance);
        }
        if (distance < bestDistance) {
          best = { id, point };
          bestDistance = distance;
        }
      }
    }
  }

  const both = asked && askedDistance <= bestDistance + reach * BOTH_HIT;
  return best && both ? { id: asked, point: best.point } : best;
}
