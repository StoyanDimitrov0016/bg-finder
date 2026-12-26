import type { Point } from "~/game/state";
import type { MapPoint } from "~/game/view";

/** What a click would choose, and where on the map it is. */
export interface Snap {
  id: string;
  point: Point;
}

/** Of the reach: roads this close to a click are both hit, on a shared way or at a crossing. */
export const BOTH_HIT = 0.25;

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

/** The closest road or railway within reach. Where roads meet or share the way, the one asked for is meant. */
export function nearestLine(
  lines: Array<{ id: string; stretches: Point[][] }>,
  asked: string | null,
  at: Point,
  reach: number,
): Snap | null {
  let best: Snap | null = null;
  let bestDistance = reach;
  let askedDistance = Infinity;
  for (const { id, stretches } of lines) {
    for (const stretch of stretches) {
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

/** Whether a point lies inside a closed shape: a line from it to the right crosses it an odd number of times. */
function isInside([x, y]: Point, ring: Point[]) {
  return ring.reduce((inside, [x1, y1], i) => {
    const [x0, y0] = ring.at(i - 1) ?? [x1, y1];
    const crosses = y0 > y !== y1 > y && x < x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
    return crosses ? !inside : inside;
  }, false);
}

/**
 * The shape a click is in, or else the closest within reach. Right beside the one asked for, that
 * one is meant: on a phone a small mountain inside a big one is a few pixels wide. The ring goes
 * round its middle.
 */
export function nearestArea(
  areas: Array<{ id: string; stretches: Point[][]; middle: Point }>,
  asked: string | null,
  at: Point,
  reach: number,
): Snap | null {
  const beside = nearestLine(
    areas.filter(({ id }) => id === asked),
    null,
    at,
    reach * BOTH_HIT,
  );
  const under = areas.find(({ stretches }) => stretches.some((ring) => isInside(at, ring)));
  const id = beside?.id ?? under?.id ?? nearestLine(areas, null, at, reach)?.id;
  const area = areas.find((each) => each.id === id);
  return area ? { id: area.id, point: area.middle } : null;
}
