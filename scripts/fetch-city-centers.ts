/**
 * Looks up each city's centre in OpenStreetMap (Nominatim) and writes
 * data/raw/osm-city-centers.json. Wikidata's coordinate is sometimes at the edge of town; OSM's
 * place node is usually the main square. Nominatim allows one request a second, so this takes
 * about a minute. Run with `node scripts/fetch-city-centers.ts`; the map build reads the file.
 */
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { readJson, responseJson } from "./json.ts";

const CityRowSchema = z.object({ wikidata: z.string(), en: z.string() });

const NominatimHitSchema = z.object({
  lat: z.string(),
  lon: z.string(),
  extratags: z.record(z.string(), z.string()).nullish(),
});

const rows = readJson("data/raw/wikidata-cities.json", z.array(CityRowSchema));
const centers: Record<string, { lon: number; lat: number }> = {};

// Nominatim allows one request a second, so the lookups must run one after another.
/* oxlint-disable no-await-in-loop */
for (const row of rows) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    q: row.en,
    countrycodes: "bg",
    featureType: "settlement",
    format: "jsonv2",
    extratags: "1",
    limit: "5",
  }).toString();
  const response = await fetch(url, { headers: { "User-Agent": "bg-finder-map-build/1.0" } });
  const hits = await responseJson(response, z.array(NominatimHitSchema));
  // Prefer the hit that Wikidata links back to this city.
  const hit = hits.find((h) => h.extratags?.wikidata === row.wikidata) ?? null;
  if (hit) {
    centers[row.wikidata] = { lon: Number(hit.lon), lat: Number(hit.lat) };
  } else {
    console.warn(`No OSM match for ${row.en}`);
  }

  await new Promise((resolve) => setTimeout(resolve, 1100));
}

/* oxlint-enable no-await-in-loop */

writeFileSync("data/raw/osm-city-centers.json", JSON.stringify(centers, null, 1));
console.warn(`Wrote ${Object.keys(centers).length} of ${rows.length} centres`);
