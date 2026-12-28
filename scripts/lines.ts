/** How the map data keeps its lines; src/data/lines.ts reads them back. */

export type Point = [number, number];

/**
 * A line as text: its first corner, then the step to each next one, in tenths of a map unit.
 * Steps are short numbers, so this is about half of what whole corners take.
 */
export function packLine(points: Point[]) {
  const steps: number[] = [];
  let [x, y] = [0, 0];
  for (const point of points) {
    const [nextX, nextY] = [Math.round(point[0] * 10), Math.round(point[1] * 10)];
    if (steps.length === 0 || nextX !== x || nextY !== y) {
      steps.push(nextX - x, nextY - y);
    }
    [x, y] = [nextX, nextY];
  }

  return steps.join(" ");
}

const keyOf = ([x, y]: Point) => `${Math.round(x * 10)} ${Math.round(y * 10)}`;

/** A closed shape without its repeated corners, the last (its first again) included. */
function cornersOf(ring: Point[]) {
  return ring.filter((point, i) => keyOf(point) !== keyOf(ring.at(i - 1) ?? point));
}

/**
 * Splits borders into the stretches between the points where three or more meet. Neighbours, and
 * the provinces over their municipalities, share stretches: each is kept once and used by number.
 */
export function createBorders(smallest: Point[][]) {
  const linked = new Map<string, Set<string>>();
  for (const ring of smallest.map(cornersOf)) {
    for (const [i, point] of ring.entries()) {
      const [here, before] = [keyOf(point), keyOf(ring.at(i - 1) ?? point)];
      linked.set(here, (linked.get(here) ?? new Set()).add(before));
      linked.set(before, (linked.get(before) ?? new Set()).add(here));
    }
  }

  const stretches: Point[][] = [];
  const numbers = new Map<string, number>();
  const meets = (point: Point) => (linked.get(keyOf(point))?.size ?? 0) > 2;

  /** A stretch's number; -1 less its number when it runs the other way. */
  function numberOf(stretch: Point[]) {
    const forward = stretch.map(keyOf).join(",");
    const known = numbers.get(forward);
    if (known !== undefined) {
      return known;
    }

    const back = numbers.get(stretch.map(keyOf).toReversed().join(","));
    if (back !== undefined) {
      return -1 - back;
    }

    numbers.set(forward, stretches.length);
    return stretches.push(stretch) - 1;
  }

  function pack(ring: Point[]) {
    const corners = cornersOf(ring);
    // An island meets nothing: any corner will do, as long as every layer picks the same one.
    const lowest = corners.reduce((a, b) => (keyOf(b) < keyOf(a) ? b : a));
    const start = corners.findIndex(meets);
    const from = start === -1 ? corners.indexOf(lowest) : start;
    const turned = [...corners.slice(from), ...corners.slice(0, from + 1)];

    const packed: number[] = [];
    let stretch = turned.slice(0, 1);
    for (const [i, point] of turned.entries()) {
      if (i === 0) {
        continue;
      }

      stretch.push(point);
      if (meets(point) || i === turned.length - 1) {
        packed.push(numberOf(stretch));
        stretch = [point];
      }
    }

    return packed;
  }

  return { pack, stretches };
}
