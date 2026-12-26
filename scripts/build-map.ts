/**
 * Builds src/data/bulgaria.json, the projected SVG map the game draws, from the raw sources in
 * data/raw/:
 *
 * - geoboundaries-adm2.geojson: the 265 municipalities (geoBoundaries gbOpen, public domain,
 *   traced from Wikimedia's "Bulgaria municipalities" map, 2019).
 * - geoboundaries-adm1.geojson: the 28 provinces, used only to tell which province each
 *   municipality belongs to and to read the ISO codes. The drawn provinces are dissolved from
 *   the municipalities, so both layers share exactly the same borders.
 * - osm-sarnitsa.geojson: Sarnitsa, split from Velingrad in 2015 and missing from the 2019
 *   source (OpenStreetMap relation 4673939, ODbL).
 * - wikidata-municipalities.json: Bulgarian and English names and each municipality's province
 *   (Wikidata, CC0).
 * - wikidata-cities.json: towns of about 10,000 people or more, with their coordinates
 *   (Wikidata, CC0).
 * - wikidata-population.json: how many people live in each municipality and town, all counted on
 *   one day by the National Statistical Institute (from Wikidata, CC0). A province's number is the
 *   sum of its municipalities'. Fetched by scripts/fetch-population.ts.
 * - osm-city-centers.json: each town's centre from OpenStreetMap (ODbL), which is usually the
 *   main square where Wikidata's point can be a kilometre or two off. Fetched by
 *   scripts/fetch-city-centers.ts.
 *
 * and src/data/transport.json with transport-paths.json, the roads and railways on the same map
 * (scripts/transport.ts), and src/data/nature.json with nature-paths.json, the rivers and
 * mountains (scripts/nature.ts).
 *
 * Run with `pnpm map`.
 */
import { writeFileSync } from "node:fs";
import * as turf from "@turf/turf";
import { geoConicConformal } from "d3-geo";
import mapshaper from "mapshaper";
import polylabel from "polylabel";
import { z } from "zod";
import { AreaCollectionSchema, AreaFeatureSchema, readJson } from "./json.ts";
import { createBorders, packLine } from "./lines.ts";
import { PopulationSchema } from "./raw-schemas.ts";
import { buildNature } from "./nature.ts";
import { buildTransport } from "./transport.ts";

type Position = [number, number];
type Ring = Position[];
type PolygonCoords = Ring[];
type Geometry = GeoJSON.Polygon | GeoJSON.MultiPolygon;
type Feature<P> = GeoJSON.Feature<Geometry, P>;
type FeatureCollection<P> = GeoJSON.FeatureCollection<Geometry, P>;

const GbPropsSchema = z.object({ shapeName: z.string(), shapeISO: z.string() });

type GbProps = z.infer<typeof GbPropsSchema>;

const WikidataRowSchema = z.object({
  wikidata: z.string(),
  en: z.string(),
  bg: z.string(),
  provinceEn: z.string(),
  provinceBg: z.string(),
});

interface MunicipalityProps {
  id: string;
  province: string;
  nameBg: string;
  nameEn: string;
  wikidata: string;
}

const WIDTH = 1000;
const PADDING = 12;
/** How much of the source's vertices survive simplification. */
const KEEP = "45%";
/** Shortest shared border, in map units, that makes two regions neighbors. */
const MIN_SHARED = 1.5;
/** The source misspells a few names; these are the spellings Wikidata uses. */
const SOURCE_TYPOS: Record<string, string> = {
  Strumyarni: "Strumyani",
  "Georgi Bamyanovo": "Georgi Damyanovo",
  Ruzhinsi: "Ruzhintsi",
  Dobrichka: "Dobrich-selska",
  Miziya: "Mizia",
  Provadiya: "Provadia",
  "Dolna Mitropoliya": "Dolna Mitropolia",
};
/** Names the game shows where Wikidata's label is not the everyday one. */
const NAME_OVERRIDES: Record<string, { bg: string; en: string }> = {
  "Dobrich-selska": { bg: "Добричка", en: "Dobrichka" },
  Stolichna: { bg: "Столична", en: "Stolichna" },
};
const PROVINCE_NAMES: Record<string, { bg: string; en: string }> = {
  "Sofia City": { bg: "София-град", en: "Sofia City" },
  Sofia: { bg: "Софийска", en: "Sofia Province" },
};

const LonLatSchema = z.object({ lon: z.number(), lat: z.number() });

const CityRowSchema = z.object({
  wikidata: z.string(),
  bg: z.string(),
  en: z.string(),
  ...LonLatSchema.shape,
});

/** Cities left out: Sofia's own districts. */
const CITY_SKIP = new Set(["Novi Iskar", "Bankya"]);
/** The smallest town in the game. */
const CITY_SMALLEST = 10_000;

const raw = <T>(name: string, schema: z.ZodType<T>) => readJson(`data/raw/${name}`, schema);
const adm1: FeatureCollection<GbProps> = raw(
  "geoboundaries-adm1.geojson",
  AreaCollectionSchema(GbPropsSchema),
);
const adm2: FeatureCollection<GbProps> = raw(
  "geoboundaries-adm2.geojson",
  AreaCollectionSchema(GbPropsSchema),
);
const sarnitsaOsm: Feature<object> = raw(
  "osm-sarnitsa.geojson",
  AreaFeatureSchema(z.record(z.string(), z.unknown())),
);
const wikidata = raw("wikidata-municipalities.json", z.array(WikidataRowSchema));
const cityRows = raw("wikidata-cities.json", z.array(CityRowSchema));
const { people } = raw("wikidata-population.json", PopulationSchema);
const cityCenters = raw("osm-city-centers.json", z.record(z.string(), LonLatSchema));

function populationOf(wikidataId: string) {
  const count = people[wikidataId];
  if (!count) {
    throw new Error(`No population for ${wikidataId}`);
  }

  return count;
}

function normalize(name: string) {
  return name
    .toLowerCase()
    .replace(/ municipality$/, "")
    .replaceAll("-", " ")
    .trim();
}

function titleCase(name: string) {
  return name.replaceAll(/(^|[\s-])(\p{L})/gu, (_, sep: string, ch: string) => {
    return sep + ch.toUpperCase();
  });
}

function slug(name: string) {
  return normalize(name).replaceAll(/[^a-z0-9]+/g, "-");
}

/** Drops slivers (parts under `minKm2`) left by clipping. */
function dropSlivers(geometry: Geometry, minKm2: number): Geometry {
  if (geometry.type === "Polygon") {
    return geometry;
  }

  const parts = geometry.coordinates.filter((coords) => {
    return turf.area(turf.polygon(coords)) / 1e6 >= minKm2;
  });

  if (parts.length === 1 && parts[0]) {
    return { type: "Polygon", coordinates: parts[0] };
  }

  return { type: "MultiPolygon", coordinates: parts };
}

// 1. Repair the source: join Zlatitsa's two pieces and cut Sarnitsa out of Velingrad.

const zlatitsa = adm2.features.filter((f) => f.properties.shapeName === "Zlatitsa");
const zlatitsaFirst = zlatitsa[0];
const zlatitsaSecond = zlatitsa[1];
if (!zlatitsaFirst || !zlatitsaSecond) {
  throw new Error("Expected Zlatitsa in two pieces");
}

const zlatitsaJoined = turf.union(turf.featureCollection([zlatitsaFirst, zlatitsaSecond]));
if (!zlatitsaJoined) {
  throw new Error("Could not join Zlatitsa");
}

zlatitsaFirst.geometry = dropSlivers(zlatitsaJoined.geometry, 0.5);
adm2.features = adm2.features.filter((f) => f !== zlatitsaSecond);

const velingrad = adm2.features.find((f) => f.properties.shapeName === "Velingrad");
if (!velingrad) {
  throw new Error("Velingrad is missing");
}

// Grow OSM's Sarnitsa a little so it reaches the source's outer border, then clip it to the old
// Velingrad. The shared inner border moves by about 0.4 km, well under a pixel at game scale.
const sarnitsaGrown = turf.buffer(sarnitsaOsm, 0.4, { units: "kilometers" });
const sarnitsaClipped =
  sarnitsaGrown && turf.intersect(turf.featureCollection([sarnitsaGrown, velingrad]));
const velingradRest =
  sarnitsaClipped && turf.difference(turf.featureCollection([velingrad, sarnitsaClipped]));
if (!sarnitsaClipped || !velingradRest) {
  throw new Error("Could not split Sarnitsa from Velingrad");
}

velingrad.geometry = dropSlivers(velingradRest.geometry, 1);
adm2.features.push({
  type: "Feature",
  properties: { shapeName: "Sarnitsa", shapeISO: "" },
  geometry: dropSlivers(sarnitsaClipped.geometry, 1),
});

// 2. Give every municipality its province and its names.

const provinceOf = new Map<string, Feature<GbProps>>();
const provinceIso = new Map<string, string>();
for (const province of adm1.features) {
  provinceIso.set(province.properties.shapeName, province.properties.shapeISO);
}

const municipalities: Array<Feature<MunicipalityProps>> = adm2.features.map((feature) => {
  const point = turf.pointOnFeature(feature);
  const province = adm1.features.find((p) => turf.booleanPointInPolygon(point, p));
  if (!province) {
    throw new Error(`${feature.properties.shapeName} is in no province`);
  }

  const sourceName = SOURCE_TYPOS[feature.properties.shapeName] ?? feature.properties.shapeName;
  const provinceEn = province.properties.shapeName;
  const candidates = wikidata.filter((row) => {
    return (
      row.provinceEn.replace(/ Province$/, "") === provinceEn &&
      normalize(row.en) === normalize(sourceName)
    );
  });
  const row = candidates[0];
  if (candidates.length !== 1 || !row) {
    throw new Error(`${sourceName} (${provinceEn}): ${candidates.length} Wikidata matches`);
  }

  const override = NAME_OVERRIDES[sourceName];
  const iso = province.properties.shapeISO;
  provinceOf.set(row.wikidata, province);

  return {
    type: "Feature",
    geometry: feature.geometry,
    properties: {
      id: `${iso}-${slug(sourceName)}`,
      province: iso,
      nameBg: override?.bg ?? row.bg.replace(/ община$/, ""),
      nameEn: override?.en ?? titleCase(row.en.replace(/ Municipality$/, "")),
      wikidata: row.wikidata,
    },
  };
});

if (municipalities.length !== 265 || provinceOf.size !== 265) {
  throw new Error(`Expected 265 distinct municipalities, got ${provinceOf.size}`);
}

// 3. Simplify with shared topology (neighbors keep identical borders), then dissolve provinces
//    and the country outline from the simplified municipalities.

async function runMapshaper(command: string, input: object): Promise<FeatureCollection<never>> {
  const output = await mapshaper.applyCommands(command, { "in.json": JSON.stringify(input) });
  const text = output["out.json"];
  if (!text) {
    throw new Error(`mapshaper produced nothing for: ${command}`);
  }

  return JSON.parse(String(text));
}

const simplified: FeatureCollection<MunicipalityProps> = await runMapshaper(
  `-i in.json -clean -simplify ${KEEP} weighted keep-shapes -clean -o out.json`,
  turf.featureCollection(municipalities),
);
const dissolved: FeatureCollection<{ province: string }> = await runMapshaper(
  "-i in.json -dissolve province -o out.json",
  simplified,
);
const outline: FeatureCollection<never> = await runMapshaper(
  "-i in.json -dissolve -o format=geojson geojson-type=FeatureCollection out.json",
  simplified,
);

// 4. Project to SVG coordinates. A conformal conic centred on Bulgaria keeps shapes true.

const allPoints = simplified.features.flatMap((f) => turf.coordAll(f));
const projection = geoConicConformal()
  .parallels([41.8, 43.6])
  .rotate([-25.3, 0])
  .fitWidth(WIDTH - PADDING * 2, { type: "MultiPoint", coordinates: allPoints });
function project(position: GeoJSON.Position): Position {
  const lonLat: Position = [position[0] ?? 0, position[1] ?? 0];
  const point = projection(lonLat);
  if (!point) {
    throw new Error("Point outside projection");
  }

  return [point[0] + PADDING, point[1] + PADDING];
}

function polygonsOf(geometry: Geometry): PolygonCoords[] {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.map((polygon) => polygon.map((ring) => ring.map(project)));
}

const round = (value: number) => Math.round(value * 10) / 10;

const borders = createBorders(simplified.features.flatMap((f) => polygonsOf(f.geometry).flat()));

/** Its shapes, each as the numbers of the border stretches around it (scripts/lines.ts). */
function toRings(polygons: PolygonCoords[]) {
  return polygons.flat().map(borders.pack);
}

function ringArea(ring: Ring) {
  let sum = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i];
    const b = ring[i + 1];
    if (a && b) {
      sum += a[0] * b[1] - b[0] * a[1];
    }
  }

  return Math.abs(sum / 2);
}

interface Names {
  id: string;
  nameBg: string;
  nameEn: string;
  province: string | null;
}

/** Every border segment by its two (rounded) ends, with its length in map units. */
function edgesOf(polygons: PolygonCoords[]) {
  const edges = new Map<string, number>();
  for (const ring of polygons.flat()) {
    for (let i = 0; i < ring.length - 1; i++) {
      const a = ring[i];
      const b = ring[i + 1];
      if (a && b) {
        const ends = [`${round(a[0])},${round(a[1])}`, `${round(b[0])},${round(b[1])}`].toSorted();
        edges.set(ends.join("|"), Math.hypot(b[0] - a[0], b[1] - a[1]));
      }
    }
  }

  return edges;
}

/** Length of border two shapes share. Shared topology makes shared borders identical. */
function sharedLength(a: Map<string, number>, b: Map<string, number>) {
  let length = 0;
  for (const [key, segment] of a) {
    if (b.has(key)) {
      length += segment;
    }
  }

  return length;
}

function shapeOf(names: Names, geometry: Geometry) {
  const polygons = polygonsOf(geometry);
  const largest = polygons.toSorted((a, b) => ringArea(b[0] ?? []) - ringArea(a[0] ?? []))[0];
  const label = polylabel(largest ?? [], 0.5);
  const xs = polygons.flat(2).map((p) => p[0]);
  const ys = polygons.flat(2).map((p) => p[1]);

  return {
    id: names.id,
    nameBg: names.nameBg,
    nameEn: names.nameEn,
    province: names.province,
    rings: toRings(polygons),
    label: [round(label[0]), round(label[1])],
    box: [
      round(Math.min(...xs)),
      round(Math.min(...ys)),
      round(Math.max(...xs)),
      round(Math.max(...ys)),
    ],
    areaKm2: Math.round(turf.area(geometry) / 1e6),
    edges: edgesOf(polygons),
  };
}

/** Greedy coloring so that neighbors (regions sharing a vertex) get different color slots. */
/**
 * Neighbors share a real stretch of border (MIN_SHARED map units, about 0.8 km), not just a
 * corner: the route game must not let you pass through a single point.
 */
function colorSlots(shapes: Array<{ edges: Map<string, number>; id: string }>, slots: number) {
  const neighbors = shapes.map((shape, i) => {
    return shapes
      .map((other, j) => ({ other, j }))
      .filter(({ other, j }) => {
        if (j === i) {
          return false;
        }

        const shared = sharedLength(shape.edges, other.edges);
        if (shared > 0 && shared < MIN_SHARED && i < j) {
          console.warn(`Not neighbors (${shared.toFixed(1)} units): ${shape.id} / ${other.id}`);
        }

        return shared >= MIN_SHARED;
      })
      .map(({ j }) => j);
  });
  const order = shapes
    .map((_, i) => i)
    .toSorted((a, b) => (neighbors[b]?.length ?? 0) - (neighbors[a]?.length ?? 0));
  const slotOf: number[] = Array.from({ length: shapes.length }, () => -1);

  for (const i of order) {
    const taken = new Set((neighbors[i] ?? []).map((j) => slotOf[j]));
    let slot = 0;
    while (taken.has(slot) && slot < slots - 1) {
      slot++;
    }

    slotOf[i] = slot;
  }

  return { slotOf, neighbors };
}

/** Everyone in each region, by its id: a province has the people of its municipalities. */
const residents = new Map<string, number>();
for (const { properties } of municipalities) {
  const count = populationOf(properties.wikidata);
  residents.set(properties.id, count);
  residents.set(properties.province, (residents.get(properties.province) ?? 0) + count);
}

const provinceShapes = dissolved.features
  .map((feature) => {
    const iso = feature.properties.province;
    const sourceName = [...provinceIso].find(([, code]) => code === iso)?.[0] ?? "";
    const row = wikidata.find((r) => r.provinceEn.replace(/ Province$/, "") === sourceName);
    const names = PROVINCE_NAMES[sourceName] ?? {
      bg: row?.provinceBg ?? sourceName,
      en: sourceName,
    };

    const props = { id: iso, nameBg: names.bg, nameEn: names.en, province: null };
    return shapeOf(props, feature.geometry);
  })
  .toSorted((a, b) => a.id.localeCompare(b.id));

const municipalityShapes = simplified.features
  .map((feature) => shapeOf(feature.properties, feature.geometry))
  .toSorted((a, b) => a.id.localeCompare(b.id));

const provinceColors = colorSlots(provinceShapes, 5);
const municipalityColors = colorSlots(municipalityShapes, 5);
const outlineGeometry = outline.features[0]?.geometry;
if (!outlineGeometry) {
  throw new Error("No outline");
}

const height = Math.ceil(Math.max(...allPoints.map((p) => project(p)[1]))) + PADDING;
type Shape = ReturnType<typeof shapeOf>;

function toJson(shapes: Shape[], colors: ReturnType<typeof colorSlots>) {
  return shapes.map((shape, i) => {
    const neighbors = (colors.neighbors[i] ?? []).map((j) => shapes[j]?.id ?? "");
    const json: Record<string, unknown> = {
      id: shape.id,
      nameBg: shape.nameBg,
      nameEn: shape.nameEn,
      rings: shape.rings,
      label: shape.label,
      box: shape.box,
      areaKm2: shape.areaKm2,
      population: residents.get(shape.id),
      color: colors.slotOf[i],
      neighbors,
    };
    if (shape.province) {
      json.province = shape.province;
    }

    return json;
  });
}

const cities = cityRows
  .filter((row) => !CITY_SKIP.has(row.en) && populationOf(row.wikidata) >= CITY_SMALLEST)
  .map((cityRow) => {
    const center = cityCenters[cityRow.wikidata];
    const row = center ? { ...cityRow, lon: center.lon, lat: center.lat } : cityRow;
    const point = turf.point([row.lon, row.lat]);
    // Seaside towns on a peninsula (Nesebar) can fall just outside the traced coast.
    const province = adm1.features
      .map((p) => ({ p, km: turf.pointToPolygonDistance(point, p, { units: "kilometers" }) }))
      .toSorted((a, b) => a.km - b.km)[0]?.p;
    if (!province) {
      throw new Error(`${row.en} is in no province`);
    }

    const [x, y] = project([row.lon, row.lat]);
    return {
      id: `city-${slug(row.en)}`,
      nameBg: row.bg,
      nameEn: row.en,
      population: populationOf(row.wikidata),
      province: province.properties.shapeISO,
      lonLat: [row.lon, row.lat],
      point: [round(x), round(y)],
    };
  });

const map = {
  width: WIDTH,
  height,
  outline: toRings(polygonsOf(outlineGeometry)),
  provinces: toJson(provinceShapes, provinceColors),
  municipalities: toJson(municipalityShapes, municipalityColors),
  cities,
  // Last, once every shape above has added its stretches.
  borders: borders.stretches.map(packLine).join(","),
};

writeFileSync("src/data/bulgaria.json", JSON.stringify(map));

const transport = buildTransport((lonLat) => project(lonLat));
writeFileSync("src/data/transport.json", JSON.stringify(transport.places));
writeFileSync("src/data/transport-paths.json", JSON.stringify(transport.paths));

const nature = buildNature((lonLat) => project(lonLat), outlineGeometry);
writeFileSync("src/data/nature.json", JSON.stringify(nature.places));
writeFileSync("src/data/nature-paths.json", JSON.stringify(nature.paths));
const size = Math.round(JSON.stringify(map).length / 1024);
console.warn(
  `Wrote ${map.provinces.length} provinces, ${map.municipalities.length} municipalities and ` +
    `${cities.length} cities ` +
    `(${WIDTH}x${height}, ${size} KB)`,
);
