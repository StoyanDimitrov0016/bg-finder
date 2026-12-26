/**
 * The rivers and mountains of the map, from data/raw/osm-nature.json (OpenStreetMap, ODbL;
 * scripts/fetch-nature.ts). build-map.ts calls this with its projection.
 */
import * as turf from "@turf/turf";
import polylabel from "polylabel";
import { readJson } from "./json.ts";
import { type Point, boxAround, packLine } from "./lines.ts";
import { graphOf, joinPieces, roadLines, simplify } from "./network.ts";
import { NatureSchema } from "./raw-schemas.ts";

type Area = GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>;

/** Map units: a river stops being one at a reservoir and goes on after the dam. */
const RESERVOIR = 45;
/** Kilometres: closes the valleys and clearings of an area drawn round its forests. */
const FILL = 2;
/** Kilometres: then takes off its spikes and rounds its corners. */
const ROUND = 0.6;
/** Square kilometres: smaller pieces beside a mountain are left out. */
const SMALLEST_PIECE = 25;

/** The rivers in the game: the longest, and shorter ones that a school atlas names. */
export const RIVERS = (
  [
    ["Дунав", "Danube", ["Dunărea - Дунав", "Дунав"]],
    ["Искър", "Iskar"],
    ["Тунджа", "Tundzha"],
    ["Марица", "Maritsa"],
    ["Струма", "Struma"],
    ["Янтра", "Yantra"],
    ["Арда", "Arda"],
    ["Осъм", "Osam"],
    ["Росица", "Rositsa"],
    ["Камчия", "Kamchia", ["Камчия", "Голяма Камчия"]],
    ["Луда Камчия", "Luda Kamchia"],
    ["Скът", "Skat"],
    ["Вит", "Vit"],
    ["Огоста", "Ogosta"],
    ["Места", "Mesta"],
    ["Тополница", "Topolnitsa"],
    ["Велека", "Veleka"],
    ["Сазлийка", "Sazliyka"],
    ["Стряма", "Stryama"],
    ["Лом", "Lom"],
    ["Русенски Лом", "Rusenski Lom"],
    ["Бели Лом", "Beli Lom"],
    ["Черни Лом", "Cherni Lom"],
    ["Доспат", "Dospat"],
    ["Чепеларска река", "Chepelarska reka"],
    ["Въча", "Vacha"],
    ["Върбица", "Varbitsa"],
    ["Чепинска", "Chepinska"],
    ["Мочурица", "Mochuritsa"],
    ["Цибрица", "Tsibritsa", ["р. Цибрица"]],
    ["Провадийска река", "Provadiyska reka"],
    ["Струмешница", "Strumeshnitsa", ["р. Струмешница"]],
    ["Нишава", "Nishava"],
    ["Ропотамо", "Ropotamo"],
    ["Рилска река", "Rilska reka"],
  ] as Array<[bg: string, en: string, osm?: string[]]>
).map(([nameBg, nameEn, osm]) => ({ nameBg, nameEn, osm: osm ?? [nameBg] }));

/**
 * Where Stara Planina divides into its three parts, from north to south: up a valley, over the
 * pass and down another.
 */
const ZLATITSA_PASS: Point[] = [
  [24.06, 43.05],
  [24.05, 42.95],
  [24.02, 42.9],
  [24, 42.845],
  [23.985, 42.8],
  [24.01, 42.785],
  [24.05, 42.77],
  [24.08, 42.751],
  [24.1, 42.73],
  [24.12, 42.7],
  [24.12, 42.5],
];
const VRATNIK_PASS: Point[] = [
  [26.165, 43.1],
  [26.15, 42.945],
  [26.165, 42.91],
  [26.185, 42.87],
  [26.2, 42.84],
  [26.21, 42.817],
  [26.205, 42.79],
  [26.21, 42.75],
  [26.24, 42.72],
  [26.25, 42.5],
];
/** Past the country on either side. */
const FAR_WEST: Point[] = [
  [20, 45],
  [20, 40],
];
const FAR_EAST: Point[] = [
  [30, 45],
  [30, 40],
];
const STARA_PLANINA = 18_306_789;

interface Mountain {
  nameBg: string;
  nameEn: string;
  /** Its area in OpenStreetMap, or its outline where there is none there. */
  area: number | Point[];
  /** Only the part between these lines, each from north to south. */
  between?: [west: Point[], east: Point[]];
}

/**
 * The mountains that Wikipedia's "География на България" names, after university textbooks, with
 * Stara Planina, Sredna Gora and the Rhodopes in their usual parts, and the four highest of the
 * many it leaves as "others" in Kraishte, in the west. A list of every range has over two hundred,
 * hills and ridges among them.
 *
 * The smaller first: where two areas overlap, the smaller mountain keeps the place. The outlines
 * given by hand follow the valleys that Wikipedia names as each mountain's limits, read off an
 * elevation map.
 */
const MOUNTAINS: Mountain[] = [
  {
    nameBg: "Руй",
    nameEn: "Ruy",
    area: [
      [22.5, 42.96],
      [22.5, 42.85],
      [22.53, 42.835],
      [22.58, 42.833],
      [22.63, 42.838],
      [22.648, 42.85],
      [22.66, 42.87],
      [22.655, 42.89],
      [22.63, 42.91],
      [22.63, 42.96],
    ],
  },
  {
    nameBg: "Завалска планина",
    nameEn: "Zavalska Planina",
    area: [
      [22.69, 42.885],
      [22.71, 42.905],
      [22.76, 42.88],
      [22.81, 42.855],
      [22.85, 42.825],
      [22.87, 42.79],
      [22.9, 42.765],
      [22.9, 42.75],
      [22.85, 42.755],
      [22.82, 42.765],
      [22.795, 42.775],
      [22.76, 42.8],
      [22.71, 42.835],
      [22.69, 42.865],
    ],
  },
  {
    nameBg: "Вискяр",
    nameEn: "Viskyar",
    area: [
      [22.82, 42.87],
      [22.87, 42.885],
      [22.93, 42.86],
      [22.98, 42.83],
      [23.03, 42.81],
      [23.05, 42.785],
      [23.06, 42.76],
      [23.1, 42.74],
      [23.1, 42.715],
      [23.06, 42.7],
      [23.01, 42.7],
      [22.97, 42.7],
      [22.94, 42.725],
      [22.915, 42.755],
      [22.89, 42.785],
      [22.87, 42.82],
    ],
  },
  {
    nameBg: "Голо бърдо",
    nameEn: "Golo Bardo",
    area: [
      [22.945, 42.585],
      [22.97, 42.592],
      [23.02, 42.588],
      [23.07, 42.572],
      [23.1, 42.55],
      [23.13, 42.515],
      [23.145, 42.49],
      [23.11, 42.49],
      [23.07, 42.51],
      [23.03, 42.53],
      [22.99, 42.55],
      [22.95, 42.56],
    ],
  },
  {
    nameBg: "Земенска планина",
    nameEn: "Zemenska Planina",
    area: [
      [22.6, 42.525],
      [22.64, 42.53],
      [22.67, 42.535],
      [22.7, 42.525],
      [22.735, 42.485],
      [22.715, 42.465],
      [22.7, 42.44],
      [22.69, 42.4],
      [22.685, 42.375],
      [22.65, 42.38],
      [22.61, 42.4],
      [22.58, 42.415],
      [22.585, 42.46],
      [22.57, 42.5],
    ],
  },
  {
    nameBg: "Милевска планина",
    nameEn: "Milevska Planina",
    area: [
      [22.35, 42.61],
      [22.47, 42.61],
      [22.5, 42.59],
      [22.51, 42.56],
      [22.51, 42.52],
      [22.5, 42.495],
      [22.46, 42.48],
      [22.35, 42.48],
    ],
  },
  {
    nameBg: "Кървав камък",
    nameEn: "Karvav Kamak",
    area: [
      [22.35, 42.735],
      [22.51, 42.735],
      [22.53, 42.718],
      [22.525, 42.695],
      [22.527, 42.673],
      [22.555, 42.637],
      [22.567, 42.615],
      [22.579, 42.594],
      [22.591, 42.558],
      [22.551, 42.56],
      [22.538, 42.567],
      [22.52, 42.589],
      [22.512, 42.599],
      [22.492, 42.611],
      [22.463, 42.624],
      [22.35, 42.624],
    ],
  },
  {
    nameBg: "Лисец",
    nameEn: "Lisets",
    area: [
      [22.502, 42.317],
      [22.504, 42.326],
      [22.517, 42.33],
      [22.531, 42.341],
      [22.55, 42.345],
      [22.578, 42.35],
      [22.605, 42.351],
      [22.63, 42.346],
      [22.645, 42.335],
      [22.637, 42.315],
      [22.637, 42.295],
      [22.625, 42.275],
      [22.59, 42.263],
      [22.565, 42.261],
      [22.541, 42.266],
      [22.518, 42.28],
      [22.508, 42.297],
    ],
  },
  {
    nameBg: "Чудинска планина",
    nameEn: "Chudinska Planina",
    area: [
      [22.33, 42.33],
      [22.4425, 42.375],
      [22.459, 42.3985],
      [22.486, 42.4146],
      [22.523, 42.418],
      [22.545, 42.411],
      [22.577, 42.4146],
      [22.592, 42.408],
      [22.609, 42.401],
      [22.622, 42.392],
      [22.638, 42.378],
      [22.63, 42.348],
      [22.605, 42.353],
      [22.578, 42.352],
      [22.55, 42.347],
      [22.531, 42.343],
      [22.517, 42.332],
      [22.503, 42.328],
      [22.5, 42.317],
      [22.478, 42.312],
      [22.464, 42.3156],
      [22.439, 42.307],
      [22.426, 42.3045],
      [22.399, 42.306],
      [22.37, 42.319],
    ],
  },
  {
    nameBg: "Любаш",
    nameEn: "Lyubash",
    area: [
      [22.69, 42.706],
      [22.705, 42.74],
      [22.73, 42.765],
      [22.745, 42.773],
      [22.765, 42.772],
      [22.795, 42.758],
      [22.805, 42.73],
      [22.812, 42.71],
      [22.817, 42.69],
      [22.812, 42.665],
      [22.79, 42.65],
      [22.746, 42.638],
      [22.725, 42.673],
      [22.7, 42.694],
    ],
  },
  {
    nameBg: "Лозенска планина",
    nameEn: "Lozenska Planina",
    area: [
      [23.425, 42.605],
      [23.46, 42.615],
      [23.5, 42.615],
      [23.55, 42.61],
      [23.6, 42.6],
      [23.63, 42.58],
      [23.64, 42.545],
      [23.6, 42.535],
      [23.55, 42.55],
      [23.51, 42.555],
      [23.47, 42.565],
      [23.44, 42.575],
    ],
  },
  { nameBg: "Люлин", nameEn: "Lyulin", area: 1_564_562 },
  { nameBg: "Славянка", nameEn: "Slavyanka", area: 13_504_599 },
  { nameBg: "Плана", nameEn: "Plana", area: 1_411_260 },
  { nameBg: "Верила", nameEn: "Verila", area: 7_147_131 },
  { nameBg: "Витоша", nameEn: "Vitosha", area: 1_407_626 },
  { nameBg: "Конявска планина", nameEn: "Konyavska Planina", area: 1_583_193 },
  { nameBg: "Беласица", nameEn: "Belasitsa", area: 16_196_920 },
  {
    nameBg: "Огражден",
    nameEn: "Ograzhden",
    area: [
      [22.7, 41.5],
      [22.96, 41.515],
      [23, 41.55],
      [23.05, 41.56],
      [23.1, 41.518],
      [23.13, 41.53],
      [23.2, 41.525],
      [23.22, 41.51],
      [23.2, 41.48],
      [23.15, 41.45],
      [23.1, 41.425],
      [23.02, 41.41],
      [22.95, 41.41],
      [22.85, 41.43],
      [22.7, 41.46],
    ],
  },
  {
    nameBg: "Малешевска планина",
    nameEn: "Maleshevska Planina",
    area: [
      [22.7, 41.8],
      [22.95, 41.8],
      [23, 41.82],
      [23.08, 41.83],
      [23.13, 41.83],
      [23.155, 41.8],
      [23.15, 41.73],
      [23.14, 41.65],
      [23.16, 41.61],
      [23.2, 41.585],
      [23.22, 41.55],
      [23.21, 41.535],
      [23.12, 41.54],
      [23.1, 41.528],
      [23.05, 41.57],
      [23, 41.56],
      [22.96, 41.525],
      [22.7, 41.525],
    ],
  },
  {
    nameBg: "Влахина",
    nameEn: "Vlahina",
    area: [
      [22.86, 42.21],
      [22.89, 42.22],
      [22.95, 42.19],
      [22.99, 42.165],
      [22.98, 42.12],
      [22.99, 42.05],
      [23.02, 41.98],
      [23.07, 41.94],
      [23.09, 41.9],
      [23.07, 41.86],
      [23.07, 41.838],
      [23, 41.828],
      [22.95, 41.808],
      [22.7, 41.808],
      [22.7, 42.05],
      [22.8, 42.13],
      [22.85, 42.16],
    ],
  },
  { nameBg: "Осогово", nameEn: "Osogovo", area: 16_226_234 },
  { nameBg: "Сакар", nameEn: "Sakar", area: 16_229_334 },
  { nameBg: "Странджа", nameEn: "Strandzha", area: 1_603_032 },
  { nameBg: "Ихтиманска Средна гора", nameEn: "Ihtimanska Sredna Gora", area: 1_371_387 },
  { nameBg: "Същинска Средна гора", nameEn: "Sashtinska Sredna Gora", area: 1_364_273 },
  {
    nameBg: "Сърнена гора",
    nameEn: "Sarnena Gora",
    area: [
      [24.86, 42.47],
      [24.95, 42.58],
      [25.02, 42.595],
      [25.2, 42.595],
      [25.35, 42.57],
      [25.42, 42.545],
      [25.52, 42.53],
      [25.65, 42.555],
      [25.8, 42.575],
      [26, 42.59],
      [26.16, 42.605],
      [26.1, 42.565],
      [26, 42.57],
      [25.93, 42.545],
      [25.85, 42.51],
      [25.77, 42.485],
      [25.7, 42.465],
      [25.62, 42.44],
      [25.56, 42.4],
      [25.5, 42.37],
      [25.45, 42.29],
      [25.36, 42.27],
      [25.24, 42.31],
      [25.25, 42.36],
      [25.1, 42.4],
      [25, 42.43],
      [24.9, 42.45],
    ],
  },
  { nameBg: "Пирин", nameEn: "Pirin", area: 2_515_485 },
  { nameBg: "Рила", nameEn: "Rila", area: 253_825 },
  { nameBg: "Западни Родопи", nameEn: "Western Rhodopes", area: 18_629_756 },
  { nameBg: "Източни Родопи", nameEn: "Eastern Rhodopes", area: 18_627_976 },
  {
    nameBg: "Западна Стара планина",
    nameEn: "Western Stara Planina",
    area: STARA_PLANINA,
    between: [FAR_WEST, ZLATITSA_PASS],
  },
  {
    nameBg: "Средна Стара планина",
    nameEn: "Central Stara Planina",
    area: STARA_PLANINA,
    between: [ZLATITSA_PASS, VRATNIK_PASS],
  },
  {
    nameBg: "Източна Стара планина",
    nameEn: "Eastern Stara Planina",
    area: STARA_PLANINA,
    between: [VRATNIK_PASS, FAR_EAST],
  },
];

export const AREAS = [
  ...new Set(MOUNTAINS.flatMap(({ area }) => (typeof area === "number" ? [area] : []))),
];

const round = (value: number) => Math.round(value * 10) / 10;
const slug = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");

function smooth(area: Area): Area {
  let shape = area;
  for (const by of [FILL, -FILL - ROUND, ROUND]) {
    const next = turf.buffer(shape, by, { units: "kilometers", steps: 16 });
    if (!next) {
      throw new Error("Nothing is left of a mountain");
    }

    shape = next;
  }

  return shape;
}

/** An area's pieces worth drawing, the largest first, each as its outer ring. */
function piecesOf(area: Area): Point[][] {
  const pieces = turf
    .flatten(area)
    .features.map(({ geometry }) => ({ ring: geometry.coordinates[0] ?? [], geometry }))
    .toSorted((a, b) => turf.area(b.geometry) - turf.area(a.geometry));
  return pieces
    .filter(({ geometry }, i) => i === 0 || turf.area(geometry) >= SMALLEST_PIECE * 1e6)
    .map(({ ring }) => ring.map(([lon = 0, lat = 0]) => [lon, lat]));
}

export function buildNature(
  project: (lonLat: Point) => Point,
  country: GeoJSON.Polygon | GeoJSON.MultiPolygon,
) {
  const raw = readJson("data/raw/osm-nature.json", NatureSchema);

  const riverPaths: Record<string, string> = {};
  const rivers = RIVERS.map(({ nameBg, nameEn, osm }) => {
    const id = `river-${slug(nameEn)}`;
    const pieces = osm.flatMap((name) => raw.rivers[name] ?? []);
    const graph = graphOf(
      pieces.map((piece) => piece.map((at) => ({ key: at.join(), point: project(at) }))),
    );
    joinPieces(graph, RESERVOIR);
    // Another river of the same name, and the arms around islands, come after the longest line.
    const [line] = roadLines(graph);
    if (!line) {
      throw new Error(`${nameEn} isn't in OpenStreetMap`);
    }

    riverPaths[id] = packLine(line);
    return { id, nameBg, nameEn, box: boxAround(line) };
  });

  const mountainPaths: Record<string, { shape: string; label: number[] }> = {};
  let taken: Area | null = null;
  const mountains = [];
  for (const { nameBg, nameEn, area, between } of MOUNTAINS) {
    const rings =
      typeof area === "number" ? (raw.areas[area] ?? []) : [[...area, area[0] ?? [0, 0]]];
    const polygons = rings.map((ring) => turf.polygon([ring]));
    let shape: Area | null =
      polygons.length > 1 ? turf.union(turf.featureCollection(polygons)) : (polygons[0] ?? null);
    if (shape && between) {
      const [west, east] = between;
      const strip = turf.polygon([[...west, ...east.toReversed(), ...west.slice(0, 1)]]);
      shape = turf.intersect(turf.featureCollection([shape, strip]));
    }
    shape = shape && turf.intersect(turf.featureCollection([smooth(shape), turf.feature(country)]));
    if (shape && taken) {
      shape = turf.difference(turf.featureCollection([shape, taken]));
    }
    if (!shape) {
      throw new Error(`${nameEn} has no area in the country`);
    }

    taken = taken ? turf.union(turf.featureCollection([taken, shape])) : shape;
    const id = `mountain-${slug(nameEn)}`;
    const pieces = piecesOf(shape).map((ring) => simplifyRing(ring.map(project)));
    const label = polylabel([pieces[0] ?? []], 0.5);
    mountainPaths[id] = {
      shape: pieces.map(packLine).join(","),
      label: [round(label[0]), round(label[1])],
    };
    mountains.push({ id, nameBg, nameEn, box: boxAround(pieces.flat()) });
  }

  return { places: { rivers, mountains }, paths: { rivers: riverPaths, mountains: mountainPaths } };
}

/** A closed line has no two ends to simplify between: its halves have. */
function simplifyRing(ring: Point[]) {
  const half = Math.floor(ring.length / 2);
  return [...simplify(ring.slice(0, half + 1)).slice(0, -1), ...simplify(ring.slice(half))];
}
