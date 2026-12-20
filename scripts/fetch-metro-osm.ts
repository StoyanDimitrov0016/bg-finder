/**
 * Fetches Sofia from OpenStreetMap (Overpass) and writes data/raw/osm-metro.json: the metro's
 * track (every way of every `route=subway` relation, with its nodes), and for the drawn map
 * style, the city's border (Sofia itself, not the whole municipality with its villages) and the
 * main roads down to the secondary boulevards that collect the city's traffic. Run with `node scripts/fetch-metro-osm.ts`; the metro
 * build reads the file. Overpass is often at capacity, so this tries a few servers, waiting
 * longer after each refusal.
 */
import { writeFileSync } from "node:fs";
import type { z } from "zod";
import { responseJson } from "./json.ts";
import { OsmResponseSchema } from "./raw-schemas.ts";

/** South, west, north, east: the city with a margin, so the roads reach past its border. */
const BBOX = "42.52,23.12,42.90,23.67";

const QUERY = `
[out:json][timeout:180];
relation["route"="subway"](${BBOX})->.lines;
way(r.lines)->.track;
way["highway"~"^(motorway|trunk|primary|secondary)$"](${BBOX})->.background;
rel["boundary"="administrative"]["admin_level"="8"]["name"="София"](${BBOX})->.city;
.lines out body;
.track out body;
node(w.track);
out skel qt;
.background out geom qt;
.city out geom;
`;

const SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

async function fetchFrom(server: string) {
  const response = await fetch(server, {
    method: "POST",
    headers: {
      "User-Agent": "bg-finder-map-build/1.0",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!response.ok) {
    throw new Error(`${server} answered ${response.status}`);
  }

  return responseJson(response, OsmResponseSchema);
}

let body: z.infer<typeof OsmResponseSchema> | null = null;
// Each server is tried in turn; a refusal is worth waiting out rather than hammering the next.
/* oxlint-disable no-await-in-loop */
for (const [attempt, server] of SERVERS.entries()) {
  try {
    body = await fetchFrom(server);
    break;
  } catch (error) {
    console.warn(String(error));
    await new Promise((resolve) => setTimeout(resolve, 5000 * 2 ** attempt));
  }
}
/* oxlint-enable no-await-in-loop */

if (!body) {
  throw new Error("Every Overpass server refused; try again later");
}

writeFileSync("data/raw/osm-metro.json", JSON.stringify(body));
// Mirrors can lag the main server by months, missing newer track: the date tells.
const base = body.osm3s?.timestamp_osm_base;
console.warn(`Wrote data/raw/osm-metro.json (OpenStreetMap as of ${base ?? "an unknown date"})`);
