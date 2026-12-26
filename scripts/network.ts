/**
 * One line out of many pieces: OpenStreetMap has a road, a railway or a river as hundreds of ways.
 * They become a graph, and the longest way through it is the line.
 */
import type { Point } from "./lines.ts";

/** Map units; one is about half a kilometre. */
const SAME_ROAD = 1;
const LOOP = 40;
const SHORTEST_STRETCH = 4;
const DETAIL = 0.3;
export const lengthOf = (line: Point[]) => {
  return line.reduce((sum, point, i) => sum + apart(point, line[i - 1] ?? point), 0);
};

export const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function toSegment(p: Point, a: Point, b: Point) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length;
  const t = Math.min(1, Math.max(0, along));
  return apart(p, [a[0] + t * dx, a[1] + t * dy]);
}

/** Drops the corners that say little (Douglas-Peucker). */
export function simplify(points: Point[]): Point[] {
  const [first, last] = [points[0], points.at(-1)];
  if (points.length < 3 || !first || !last) {
    return points;
  }

  let [far, farthest] = [0, 0];
  for (const [i, point] of points.entries()) {
    const distance = toSegment(point, first, last);
    if (distance > farthest) {
      [far, farthest] = [i, distance];
    }
  }
  if (farthest <= DETAIL) {
    return [first, last];
  }

  return [...simplify(points.slice(0, far + 1)).slice(0, -1), ...simplify(points.slice(far))];
}

/** Pieces of road or track, joined where they share a point. */
interface Graph {
  points: Point[];
  links: Array<Array<{ to: number; length: number }>>;
}

export function graphOf(pieces: Array<Array<{ key: string; point: Point }>>): Graph {
  const numbers = new Map<string, number>();
  const graph: Graph = { points: [], links: [] };

  function numberOf({ key, point }: { key: string; point: Point }) {
    const known = numbers.get(key);
    if (known !== undefined) {
      return known;
    }

    numbers.set(key, graph.points.length);
    graph.links.push([]);
    return graph.points.push(point) - 1;
  }

  for (const piece of pieces) {
    let before: number | null = null;
    for (const node of piece) {
      const here = numberOf(node);
      if (before !== null && before !== here) {
        const length = apart(graph.points[before] ?? node.point, node.point);
        graph.links[before]?.push({ to: here, length });
        graph.links[here]?.push({ to: before, length });
      }
      before = here;
    }
  }

  return graph;
}

/**
 * Joins the pieces of one line into one, the closest first, over gaps at most this wide. One link
 * at a time between two separate pieces: it never closes a loop.
 */
export function joinPieces(graph: Graph, widest: number) {
  const nodes = [...graph.points.keys()];
  const ends = nodes.filter((node) => graph.links[node]?.length === 1);
  const pieceOf = new Map<number, number>();
  for (const node of nodes.filter((each) => !pieceOf.has(each))) {
    for (const reached of walk(graph, [node], () => false).distance.keys()) {
      pieceOf.set(reached, node);
    }
  }

  const gaps = ends
    .flatMap((end) => {
      const from = graph.points[end] ?? [0, 0];
      return graph.points.map((point, node) => ({ end, node, length: apart(from, point) }));
    })
    .filter(({ end, node, length }) => length <= widest && pieceOf.get(end) !== pieceOf.get(node))
    .toSorted((a, b) => a.length - b.length);
  for (const { end, node, length } of gaps) {
    const [one, other] = [pieceOf.get(end), pieceOf.get(node)];
    if (one === undefined || other === undefined || one === other) {
      continue;
    }

    graph.links[end]?.push({ to: node, length });
    graph.links[node]?.push({ to: end, length });
    for (const [each, piece] of pieceOf) {
      if (piece === other) {
        pieceOf.set(each, one);
      }
    }
  }
}

/**
 * Joins each loose end to the nearest line it isn't joined to yet, over a gap at most this wide. Track
 * that leads back to the end only after a long detour counts as another line.
 */
export function closeGaps(graph: Graph, widest: number) {
  const ends = [...graph.points.keys()].filter((node) => graph.links[node]?.length === 1);
  for (const end of ends) {
    const from = graph.points[end] ?? [0, 0];
    const near = graph.points
      .map((point, node) => ({ node, length: apart(from, point) }))
      .filter(({ node, length }) => node !== end && length <= widest);
    // What the track already reaches within a short walk is its own line, not the other side.
    const own = walk(graph, [end], () => false).distance;
    const other = near.filter(({ node, length }) => (own.get(node) ?? Infinity) > length + LOOP);
    if (other.length > 0) {
      const { node, length } = other.reduce((a, b) => (b.length < a.length ? b : a));
      graph.links[end]?.push({ to: node, length });
      graph.links[node]?.push({ to: end, length });
    }
  }
}

interface Walk {
  distance: Map<number, number>;
  previous: Map<number, number>;
}

/** Shortest ways over the graph (Dijkstra), not going on from where `stop` says so. */
export function walk(graph: Graph, from: number[], stop: (node: number) => boolean): Walk {
  const distance = new Map(from.map((node) => [node, 0]));
  const previous = new Map<number, number>();
  const done = new Set<number>();
  const heap: Array<[number, number]> = from.map((node) => [0, node]);

  while (heap.length > 0) {
    // The nearest first; the list stays short, as a line rarely forks.
    let nearest = 0;
    for (const [i, [length]] of heap.entries()) {
      if (length < (heap[nearest]?.[0] ?? Infinity)) {
        nearest = i;
      }
    }
    const [[length, node] = [0, 0]] = heap.splice(nearest, 1);
    if (done.has(node)) {
      continue;
    }

    done.add(node);
    if (stop(node)) {
      continue;
    }

    for (const link of graph.links[node] ?? []) {
      const next = length + link.length;
      if (next < (distance.get(link.to) ?? Infinity)) {
        distance.set(link.to, next);
        previous.set(link.to, node);
        heap.push([next, link.to]);
      }
    }
  }

  return { distance, previous };
}

export function pathTo(graph: Graph, { previous }: Walk, end: number) {
  const points: Point[] = [];
  for (let node: number | undefined = end; node !== undefined; node = previous.get(node)) {
    const point = graph.points[node];
    if (point) {
      points.unshift(point);
    }
  }

  return points;
}

const farthestOf = ({ distance }: Walk) => {
  return [...distance].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0] as [number, number]);
};

/** A road's pieces as the fewest lines: the longest way through, then what lies away from it. */
export function roadLines(graph: Graph): Point[][] {
  const lines: Point[][] = [];
  let left = new Set(graph.points.keys());

  while (left.size > 0) {
    let longest: { points: Point[]; length: number } = { points: [], length: 0 };
    const seen = new Set<number>();
    for (const start of left) {
      if (seen.has(start)) {
        continue;
      }

      const outside = (node: number) => !left.has(node);
      const [end] = farthestOf(walk(graph, [start], outside));
      const across = walk(graph, [end], outside);
      const [far, length] = farthestOf(across);
      for (const node of across.distance.keys()) {
        seen.add(node);
      }
      if (length > longest.length) {
        longest = { points: pathTo(graph, across, far), length };
      }
    }
    if (longest.length < SHORTEST_STRETCH) {
      break;
    }

    const line = simplify(longest.points);
    lines.push(line);
    // The other direction, and the slip roads, run along the line already taken.
    const away = [...left].filter((node) => {
      const point = graph.points[node];
      return point && line.every((b, i) => toSegment(point, line[i - 1] ?? b, b) > SAME_ROAD);
    });
    left = new Set(away);
  }

  return lines;
}
