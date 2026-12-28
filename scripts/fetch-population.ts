/**
 * Writes data/raw/wikidata-population.json: how many people live in every municipality and town
 * of the map, all counted on the same day. The numbers are the National Statistical Institute's
 * yearly ones, read from Wikidata (CC0). Run with `node scripts/fetch-population.ts`, then
 * `pnpm map`; a new year's numbers come out in spring.
 */
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { readJson, responseJson } from "./json.ts";
import type { PopulationSchema } from "./raw-schemas.ts";

const RowSchema = z.object({ wikidata: z.string() });
const municipalities = readJson("data/raw/wikidata-municipalities.json", z.array(RowSchema));
const towns = readJson("data/raw/wikidata-cities.json", z.array(RowSchema));

const ValueSchema = z.object({ value: z.string() });
const CountsSchema = z.object({
  results: z.object({
    bindings: z.array(z.object({ place: ValueSchema, people: ValueSchema, day: ValueSchema })),
  }),
});

const places = [...municipalities, ...towns].map((row) => `wd:${row.wikidata}`).join(" ");
const oldest = new Date().getFullYear() - 3;
const query = `
  SELECT ?place ?people ?day WHERE {
    VALUES ?place { ${places} }
    ?place p:P1082 ?count .
    ?count ps:P1082 ?people ; pq:P585 ?day .
    FILTER(YEAR(?day) >= ${oldest})
  }`;

const response = await fetch("https://query.wikidata.org/sparql", {
  method: "POST",
  headers: { "User-Agent": "bg-finder-map-build/1.0", Accept: "application/sparql-results+json" },
  body: new URLSearchParams({ query }),
});
if (!response.ok) {
  throw new Error(`Wikidata answered ${response.status}`);
}

const { results } = await responseJson(response, CountsSchema);
const byDay = new Map<string, Map<string, number>>();
for (const { place, people, day } of results.bindings) {
  const date = day.value.slice(0, 10);
  const counts = byDay.get(date) ?? new Map<string, number>();
  counts.set(place.value.split("/").at(-1) ?? "", Number(people.value));
  byDay.set(date, counts);
}

// The newest day that counts every municipality: a comparison needs both numbers from one day.
const day = [...byDay.keys()]
  .toSorted()
  .findLast((date) => municipalities.every((row) => byDay.get(date)?.has(row.wikidata)));
const counts = day ? byDay.get(day) : null;
if (!day || !counts) {
  throw new Error("No day has a count for every municipality");
}

const sorted = [...counts].toSorted(([a], [b]) => a.localeCompare(b));
const population: z.infer<typeof PopulationSchema> = { day, people: Object.fromEntries(sorted) };
writeFileSync("data/raw/wikidata-population.json", `${JSON.stringify(population, null, 1)}\n`);

const missing = towns.filter((row) => !counts.has(row.wikidata)).map((row) => row.wikidata);
console.warn(`Wrote ${counts.size} counts of ${day}; no count for ${missing.join(", ") || "none"}`);
