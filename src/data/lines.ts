/*
 * The generated map data keeps a line as its first corner, then the step to each next one, in
 * tenths of a map unit, and a border shared by neighbours once (scripts/lines.ts). Here they
 * become corners again.
 */

/** Lines joined by commas, as their corners, each "x y". */
export function readLines(packed: string): string[][] {
  return packed.split(",").map((line) => {
    const steps = line.split(" ").map(Number);
    const corners: string[] = [];
    let [x, y] = [0, 0];
    for (let i = 0; i < steps.length; i += 2) {
      x += steps[i] ?? 0;
      y += steps[i + 1] ?? 0;
      corners.push(`${x / 10} ${y / 10}`);
    }

    return corners;
  });
}

/**
 * The SVG path of a shape, from the numbers of the stretches of border around it. A negative
 * number is the stretch before it, -1 for 0, taken backwards.
 */
export function shapePath(rings: number[][], borders: string[][]) {
  return rings
    .map((ring) => {
      const corners = ring.flatMap((number) => {
        const stretch = number < 0 ? borders[-1 - number]?.toReversed() : borders[number];
        // Each stretch ends on the corner the next one starts from.
        return stretch?.slice(0, -1) ?? [];
      });
      return `M${corners.join("L")}Z`;
    })
    .join("");
}
