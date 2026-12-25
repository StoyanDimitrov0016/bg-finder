import { expect, test } from "vitest";
import { bordersFor } from "./borders";
import { municipalities, provinces } from "./regions";

/** Each curve between two points as "from control to", the same in both directions. */
function curvesOf(path: string) {
  return [...path.matchAll(/(?<=([\d.]+ [\d.]+))Q([\d.]+ [\d.]+) ([\d.]+ [\d.]+)/g)].map(
    ([, from = "", control = "", to = ""]) => [...[from, to].toSorted(), control].join(" "),
  );
}

test.each([
  { showMunicipalities: false, regions: provinces },
  { showMunicipalities: true, regions: municipalities },
])("neighbours share their curves, $regions.length regions", ({ showMunicipalities, regions }) => {
  const borders = bordersFor(showMunicipalities);
  const seen = new Map<string, number>();
  for (const curve of regions.flatMap((r) => curvesOf(borders.regions.get(r.id) ?? ""))) {
    seen.set(curve, (seen.get(curve) ?? 0) + 1);
  }

  // A curve with a region on one side only is the country's border.
  const country = new Set(curvesOf(borders.country));
  const alone = [...seen].filter(([, times]) => times === 1).map(([curve]) => curve);
  expect(country.size).toBeGreaterThan(300);
  expect(alone.filter((curve) => !country.has(curve))).toEqual([]);
});
