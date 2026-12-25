/*
 * The map data holds each border as corners joined by straight lines. Here the corners between
 * two junctions become one smooth line: each bends the curve, and the curve passes halfway
 * between neighbouring corners. A junction, where three borders meet, stays where it is. So the
 * two regions beside a border, and the province and country borders over it, get the same curve.
 */

/** A path's closed shapes, each as its corners, "x y". */
function ringsOf(path: string) {
  return path
    .split("Z")
    .filter((ring) => ring !== "")
    .map((ring) => {
      const corners = ring.slice(1).split("L");
      return corners.filter((corner, i) => corner !== corners.at(i - 1));
    });
}

/** The corners where three or more borders meet, among shapes that cover the map. */
export function junctionsOf(paths: string[]): Set<string> {
  const linked = new Map<string, Set<string>>();

  function link(from: string, to: string) {
    const known = linked.get(from);
    if (known) {
      known.add(to);
    } else {
      linked.set(from, new Set([to]));
    }
  }

  for (const ring of paths.flatMap(ringsOf)) {
    let previous = ring.at(-1) ?? "";
    for (const corner of ring) {
      link(previous, corner);
      link(corner, previous);
      previous = corner;
    }
  }

  return new Set([...linked].filter(([, others]) => others.size > 2).map(([corner]) => corner));
}

const round = (value: number) => Math.round(value * 100) / 100;

/** The same shapes with smooth sides, sharp only at the junctions. */
export function curved(path: string, junctions: Set<string>): string {
  return ringsOf(path)
    .map((ring) => {
      const corners = ring.map((at) => {
        const space = at.indexOf(" ");
        const [x, y] = [Number(at.slice(0, space)), Number(at.slice(space + 1))];
        return { at, x, y, fixed: junctions.has(at) };
      });

      // Where the curve is between each corner and the next.
      const ends = corners.map((corner, i) => {
        const next = corners[(i + 1) % corners.length] ?? corner;
        if (next.fixed || corner.fixed) {
          return next.fixed ? next.at : corner.at;
        }

        return `${round((corner.x + next.x) / 2)} ${round((corner.y + next.y) / 2)}`;
      });
      const sides = corners.map(({ at, fixed }, i) => {
        return fixed ? `L${ends[i]}` : `Q${at} ${ends[i]}`;
      });
      return `M${ends.at(-1)}${sides.join("")}Z`;
    })
    .join("");
}
