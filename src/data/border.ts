import { OUTLINE_PATH } from "./regions";

type Point = [number, number];

/** Bulgaria's border as corners, from the one closed shape the map draws. */
const CORNERS = [...OUTLINE_PATH.matchAll(/(-?[\d.]+)[ ,](-?[\d.]+)/g)].map(([, x, y]): Point => [
  Number(x),
  Number(y),
]);
const SIDES = CORNERS.map((from, i) => [from, CORNERS[(i + 1) % CORNERS.length] ?? from] as const);

/** Whether a ray to the right crosses the border an odd number of times. */
function isInside([x, y]: Point) {
  const crossed = SIDES.filter(([a, b]) => {
    return a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
  });
  return crossed.length % 2 === 1;
}

function nearestOnSide([x, y]: Point, a: Point, b: Point): Point {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : ((x - a[0]) * dx + (y - a[1]) * dy) / length;
  const t = Math.min(1, Math.max(0, along));
  return [a[0] + t * dx, a[1] + t * dy];
}

/**
 * The point itself inside Bulgaria, the nearest point of the border from up to `slack` map units
 * outside it, or null from further away.
 */
export function pointInCountry(point: Point, slack: number): Point | null {
  if (isInside(point)) {
    return point;
  }

  let best: Point | null = null;
  let bestDistance = slack;
  for (const [a, b] of SIDES) {
    const near = nearestOnSide(point, a, b);
    const distance = Math.hypot(near[0] - point[0], near[1] - point[1]);
    if (distance <= bestDistance) {
      best = near;
      bestDistance = distance;
    }
  }

  return best;
}
