/**
 * Fetches the country's roads and railways from OpenStreetMap (Overpass) and writes
 * data/raw/osm-transport.json: the motorways, the European and the first-class national roads
 * (as their route relations), every railway line, and the train stations. Run with
 * `node scripts/fetch-transport.ts`, when a new stretch of motorway opens; `pnpm map` reads the
 * file. Only what the map needs is kept: the whole answer is some 15 MB. A line being rebuilt counts
 * as a railway, but a motorway only where it is open: its relation also follows the ordinary
 * road wherever the motorway is still missing.
 */
import { writeFileSync } from "node:fs";
import { z } from "zod";
import { responseJson } from "./json.ts";
import type { TransportSchema } from "./raw-schemas.ts";

const QUERY = `
[out:json][timeout:180];
area["ISO3166-1"="BG"][admin_level=2]->.bg;
(
  rel(area.bg)[type=route][route=road][network~"^(e-road|bg:motorway)$"][ref];
  rel(area.bg)[type=route][route=road][network="bg:national"][ref~"^[1-9]$"];
)->.roads;
.roads out body;
way(r.roads)(area.bg);
out geom qt;
(
  way(area.bg)[railway~"^(rail|narrow_gauge)$"][!service];
  way(area.bg)[railway=construction][construction=rail][!service];
);
out geom qt;
nwr(area.bg)[railway~"^(station|halt)$"][name][station!=subway];
out tags center;
`;

const SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

const TagsSchema = z.record(z.string(), z.string()).default({});
const PointSchema = z.object({ lat: z.number(), lon: z.number() });
/** A road with its ways, a way with its shape, or a station, as a point or a building. */
const ElementSchema = z.union([
  z.object({
    tags: TagsSchema,
    members: z.array(z.object({ type: z.string(), ref: z.number() })),
  }),
  z.object({ id: z.number(), tags: TagsSchema, geometry: z.array(PointSchema) }),
  z.object({ tags: TagsSchema, center: PointSchema }),
  PointSchema.extend({ tags: TagsSchema }),
]);
const AnswerSchema = z.object({
  osm3s: z.object({ timestamp_osm_base: z.string() }),
  elements: z.array(ElementSchema).min(1000),
});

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

  return responseJson(response, AnswerSchema);
}

let answer: z.infer<typeof AnswerSchema> | null = null;
// One server at a time: the second is only for when the first is full.
/* oxlint-disable no-await-in-loop */
for (const server of SERVERS) {
  try {
    answer = await fetchFrom(server);
    break;
  } catch (error) {
    console.warn(String(error));
  }
}
/* oxlint-enable no-await-in-loop */

if (!answer) {
  throw new Error("Every Overpass server refused; try again later");
}

/** About a metre: ways that meet still share the point. */
const round = (value: number) => Math.round(value * 1e5) / 1e5;

const raw: z.infer<typeof TransportSchema> = {
  date: answer.osm3s.timestamp_osm_base,
  roads: [],
  ways: {},
  rails: [],
  stations: [],
};
function toPoint({ lon, lat }: z.infer<typeof PointSchema>): [number, number] {
  return [round(lon), round(lat)];
}

/** The ways open as motorway today. */
const open = new Set<number>();

for (const element of answer.elements) {
  const { tags } = element;
  if ("members" in element) {
    const ways = element.members.filter(({ type }) => type === "way").map(({ ref }) => ref);
    raw.roads.push({ ref: tags.ref ?? "", network: tags.network ?? "", ways });
  } else if ("geometry" in element) {
    const points = element.geometry.map(toPoint);
    if (tags.railway) {
      raw.rails.push(points);
    } else {
      raw.ways[element.id] = points;
      if (tags.highway === "motorway") {
        open.add(element.id);
      }
    }
  } else {
    const lonLat = toPoint("center" in element ? element.center : element);
    raw.stations.push({ name: tags["name:bg"] ?? tags.name ?? "", lonLat });
  }
}

for (const road of raw.roads.filter(({ network }) => network === "bg:motorway")) {
  road.ways = road.ways.filter((way) => open.has(way));
}

const text = JSON.stringify(raw);
writeFileSync("data/raw/osm-transport.json", text);
console.warn(
  `Wrote ${raw.roads.length} roads, ${raw.rails.length} pieces of railway and ` +
    `${raw.stations.length} stations (OpenStreetMap as of ${raw.date}, ` +
    `${Math.round(text.length / 1024)} KB)`,
);
