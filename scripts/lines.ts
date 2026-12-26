/** How the map data keeps its lines; src/data/lines.ts reads them back. */

export type Point = [number, number];

/** The box around some points: minX, minY, maxX, maxY, in tenths of a map unit. */
export function boxAround(points: Point[]) {
  const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return box.map((value) => Math.round(value * 10) / 10);
}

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

/**
 * Joins lines that share an end into as few as possible. A town's streets come as thousands of
 * short ways: in long lines they take half the room, and are quicker to draw.
 */
export function joinLines(lines: Point[][]): Point[][] {
  const at = new Map<string, number[]>();
  for (const [i, line] of lines.entries()) {
    for (const end of [line[0], line.at(-1)]) {
      const key = String(end);
      at.set(key, [...(at.get(key) ?? []), i]);
    }
  }

  const left = new Set(lines.keys());

  /** Goes on from the last corner for as long as another line starts or ends there. */
  function extend(line: Point[]) {
    const end = String(line.at(-1));
    const next = at.get(end)?.find((i) => left.has(i));
    const other = next === undefined ? null : lines[next];
    if (next === undefined || !other) {
      return false;
    }

    left.delete(next);
    line.push(...(String(other[0]) === end ? other : other.toReversed()).slice(1));
    return true;
  }

  return [...lines.keys()].flatMap((i) => {
    if (!left.delete(i)) {
      return [];
    }

    const joined = [...(lines[i] ?? [])];
    while (extend(joined)) {
      // Each time one line longer.
    }
    joined.reverse();
    while (extend(joined)) {
      // The same from the other end.
    }
    return [joined];
  });
}
