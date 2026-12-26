/**
 * Fetches the country's rivers and the areas of its mountains from OpenStreetMap (Overpass) and
 * writes data/raw/osm-nature.json. Run with `node scripts/fetch-nature.ts`; `pnpm map` reads the
 * file. Of each line only what shows on a map of the whole country is kept: the answer is 25 MB.
 */
import { writeFileSync } from "node:fs";
import * as turf from "@turf/turf";
import { z } from "zod";
import { responseJson } from "./json.ts";
import { AREAS, RIVERS } from "./nature.ts";
import type { NatureSchema } from "./raw-schemas.ts";

/** Degrees: some 40 metres. */
const DETAIL = 0.0004;

const names = RIVERS.flatMap(({ osm }) => osm).map(
  (name) => `way(area.bg)[waterway=river][name="${name}"];`,
);
const QUERY = `
[out:json][timeout:180];
area["ISO3166-1"="BG"][admin_level=2]->.bg;
(${names.join("\n")});
out tags geom;
rel(id:${AREAS.join()});
out geom;
`;

type Line = Array<[number, number]>;

const GeometrySchema = z.array(z.object({ lat: z.number(), lon: z.number() }));
const AnswerSchema = z.object({
  osm3s: z.object({ timestamp_osm_base: z.string() }),
  elements: z
    .array(
      z.union([
        z.object({ tags: z.object({ name: z.string() }), geometry: GeometrySchema }),
        z.object({
          id: z.number(),
          members: z.array(z.object({ role: z.string(), geometry: GeometrySchema.optional() })),
        }),
      ]),
    )
    .min(100),
});

function toLine(geometry: z.infer<typeof GeometrySchema>): Line {
  return geometry.map(({ lon, lat }) => [lon, lat]);
}

function lighter(line: Line): Line {
  const { geometry } = turf.simplify(turf.lineString(line), { tolerance: DETAIL });
  return geometry.coordinates.map(([lon = 0, lat = 0]) => [
    Math.round(lon * 1e4) / 1e4,
    Math.round(lat * 1e4) / 1e4,
  ]);
}

/** Joins ways end to end into closed rings; what doesn't close is left out. */
function ringsOf(ways: Line[]): Line[] {
  const rings: Line[] = [];
  const left = [...ways];
  while (left.length > 0) {
    const ring = left.pop() ?? [];
    const end = () => ring.at(-1)?.join();
    while (ring[0]?.join() !== end()) {
      const next = left.findIndex(
        (way) => way[0]?.join() === end() || way.at(-1)?.join() === end(),
      );
      const [way] = next === -1 ? [] : left.splice(next, 1);
      if (!way) {
        break;
      }

      ring.push(...(way[0]?.join() === end() ? way : way.toReversed()).slice(1));
    }
    if (ring.length > 3 && ring[0]?.join() === end()) {
      rings.push(ring);
    }
  }

  return rings;
}

const response = await fetch("https://overpass-api.de/api/interpreter", {
  method: "POST",
  headers: {
    "User-Agent": "bg-finder-map-build/1.0",
    "Content-Type": "application/x-www-form-urlencoded",
  },
  body: new URLSearchParams({ data: QUERY }),
});
if (!response.ok) {
  throw new Error(`Overpass answered ${response.status}; try again later`);
}

const answer = await responseJson(response, AnswerSchema);
const raw: z.infer<typeof NatureSchema> = {
  date: answer.osm3s.timestamp_osm_base,
  rivers: {},
  areas: {},
};
for (const element of answer.elements) {
  if ("members" in element) {
    const ways = element.members
      .filter(({ role }) => role !== "inner")
      .flatMap(({ geometry }) => (geometry ? [toLine(geometry)] : []));
    raw.areas[element.id] = ringsOf(ways)
      .map(lighter)
      .filter((ring) => ring.length > 3);
  } else {
    (raw.rivers[element.tags.name] ??= []).push(lighter(toLine(element.geometry)));
  }
}

const text = JSON.stringify(raw);
writeFileSync("data/raw/osm-nature.json", text);
console.warn(
  `Wrote ${Object.keys(raw.rivers).length} rivers and ${Object.keys(raw.areas).length} areas ` +
    `(OpenStreetMap as of ${raw.date}, ${Math.round(text.length / 1024)} KB)`,
);
for (const [id, rings] of Object.entries(raw.areas)) {
  if (rings.length === 0) {
    console.warn(`Area ${id} has no closed ring`);
  }
}
