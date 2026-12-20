/**
 * Fetches Sofia Metro from Wikidata and writes data/raw/wikidata-metro.json: every station with
 * its names, position, opening date and lines, each line's colour, and which stations are next
 * to each other on which line. Run with `node scripts/fetch-metro.ts`; the map build reads the
 * file. (OpenStreetMap has the exact track shapes, but its Overpass servers were overloaded when
 * this was written; straight segments between stations read fine at city scale.)
 */
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { checkJson, responseJson } from "./json.ts";
import { WikidataMetroSchema } from "./raw-schemas.ts";

const SOFIA_METRO = "Q234707";

/** One result row: each selected variable that has a value. */
const BindingSchema = z.record(z.string(), z.object({ value: z.string() }).optional());

type Binding = z.infer<typeof BindingSchema>;

const SparqlResultsSchema = z.object({ results: z.object({ bindings: z.array(BindingSchema) }) });

async function sparql(query: string): Promise<Binding[]> {
  const url = new URL("https://query.wikidata.org/sparql");
  url.searchParams.set("query", query);
  const response = await fetch(url, {
    headers: { "User-Agent": "bg-finder-map-build/1.0", Accept: "application/sparql-results+json" },
  });
  if (!response.ok) {
    throw new Error(`Wikidata answered ${response.status}`);
  }

  const body = await responseJson(response, SparqlResultsSchema);
  return body.results.bindings;
}

const id = (binding: Binding, name: string) => binding[name]?.value.split("/").at(-1) ?? null;
const text = (binding: Binding, name: string) => binding[name]?.value ?? null;

const lineRows = await sparql(`
  SELECT ?line ?bg ?en ?rgb WHERE {
    ?line wdt:P361|wdt:P16 wd:${SOFIA_METRO} ; wdt:P465 ?rgb .
    OPTIONAL { ?line rdfs:label ?bg FILTER(lang(?bg) = "bg") }
    OPTIONAL { ?line rdfs:label ?en FILTER(lang(?en) = "en") }
  }`);

const lineIds = lineRows.map((row) => id(row, "line")).filter((line) => line !== null);
const values = lineIds.map((line) => `wd:${line}`).join(" ");

const stationRows = await sparql(`
  SELECT ?station ?bg ?en ?coord ?opened ?line WHERE {
    VALUES ?line { ${values} }
    ?station wdt:P81 ?line .
    OPTIONAL { ?station wdt:P625 ?coord }
    OPTIONAL { ?station wdt:P1619 ?opened }
    OPTIONAL { ?station rdfs:label ?bg FILTER(lang(?bg) = "bg") }
    OPTIONAL { ?station rdfs:label ?en FILTER(lang(?en) = "en") }
  }`);

const adjacentRows = await sparql(`
  SELECT ?station ?next ?line WHERE {
    VALUES ?line { ${values} }
    ?station p:P197 ?statement .
    ?statement ps:P197 ?next ; pq:P81 ?line .
  }`);

// Transfers between stations of different lines (Serdika and Serdika II, for one). Wikidata also
// links metro stations to tram and train stops this way; those are dropped below.
const interchangeRows = await sparql(`
  SELECT ?station ?other WHERE {
    VALUES ?line { ${values} }
    ?station wdt:P81 ?line ; wdt:P833 ?other .
    ?other wdt:P81 ?otherLine .
    VALUES ?otherLine { ${values} }
  }`);

interface RawStation {
  bg: string | null;
  en: string | null;
  coord: string | null;
  opened: string | null;
  lines: string[];
}

const stations: Record<string, RawStation> = {};
for (const row of stationRows) {
  const key = id(row, "station");
  const line = id(row, "line");
  if (!key || !line) {
    continue;
  }

  stations[key] ??= {
    bg: text(row, "bg"),
    en: text(row, "en"),
    coord: text(row, "coord"),
    opened: text(row, "opened"),
    lines: [],
  };
  if (!stations[key].lines.includes(line)) {
    stations[key].lines.push(line);
  }
}

const lines = lineRows.map((row) => ({
  id: id(row, "line"),
  bg: text(row, "bg"),
  en: text(row, "en"),
  rgb: text(row, "rgb"),
}));
const adjacent = adjacentRows.map((row) => ({
  station: id(row, "station"),
  next: id(row, "next"),
  line: id(row, "line"),
}));

const transfers = interchangeRows.map((row) => [id(row, "station"), id(row, "other")]);

// Checked before writing, so a Wikidata gap (a line without a colour) never reaches the build.
const metro = checkJson({ lines, stations, adjacent, transfers }, WikidataMetroSchema, "Wikidata");
writeFileSync("data/raw/wikidata-metro.json", JSON.stringify(metro, null, 1));
console.warn(
  `Wrote ${lines.length} lines, ${Object.keys(stations).length} stations, ${adjacent.length} links`,
);
