/**
 * Builds the Sofia Metro level from data/raw/wikidata-metro.json (scripts/fetch-metro.ts) and
 * data/raw/osm-metro.json (scripts/fetch-metro-osm.ts):
 *
 * - src/data/metro.json: every open station with its names, position and lines, the links a
 *   route can take (transfers included), and each line's track as station-to-station segments,
 *   each shaped along OpenStreetMap's real track;
 * - src/data/metro-background.json: the main roads, by class, for the drawn map style, and
 *   the city's outline: OpenStreetMap's border of Sofia itself (about the ring road, out to
 *   the districts under Vitosha), not the municipality with its villages and mountain.
 *
 * Run with `pnpm metro`.
 */
import { writeFileSync } from "node:fs";
import { joinLines, packLine } from "./lines.ts";
import { readJson } from "./json.ts";
import { OsmResponseSchema, WikidataMetroSchema } from "./raw-schemas.ts";

const raw = readJson("data/raw/wikidata-metro.json", WikidataMetroSchema);

type LonLat = [number, number];

const osm = readJson("data/raw/osm-metro.json", OsmResponseSchema);

function metres(a: LonLat, b: LonLat) {
  const toRad = Math.PI / 180;
  const x = (b[0] - a[0]) * toRad * Math.cos(((a[1] + b[1]) / 2) * toRad);
  const y = (b[1] - a[1]) * toRad;
  return Math.hypot(x, y) * 6_371_000;
}

/** Douglas-Peucker: drops points that stay within `tolerance` metres of the simplified line. */
function simplify(points: LonLat[], tolerance: number): LonLat[] {
  if (points.length < 3) {
    return points;
  }

  const first = points[0] as LonLat;
  const last = points.at(-1) as LonLat;
  let farthest = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const distance = offLine(points[i] as LonLat, first, last);
    if (distance > farthest) {
      farthest = distance;
      index = i;
    }
  }

  if (farthest <= tolerance) {
    return [first, last];
  }

  const left = simplify(points.slice(0, index + 1), tolerance);
  return [...left.slice(0, -1), ...simplify(points.slice(index), tolerance)];
}

/** How far `p` is from the segment a–b, in metres (flat at city scale). */
function offLine(p: LonLat, a: LonLat, b: LonLat) {
  const scale = Math.cos((a[1] * Math.PI) / 180);
  const [px, py, ax, ay, bx, by] = [p[0] * scale, p[1], a[0] * scale, a[1], b[0] * scale, b[1]];
  const length = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = length
    ? Math.max(0, Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / length))
    : 0;
  const [cx, cy] = [ax + t * (bx - ax), ay + t * (by - ay)];
  return metres([px / scale, py], [cx / scale, cy]);
}

const round = (point: LonLat): LonLat => [Number(point[0].toFixed(5)), Number(point[1].toFixed(5))];

// The track as a graph: every node of every subway way, joined to the next along its way.
const nodeAt = new Map<number, LonLat>();
for (const element of osm.elements) {
  if (element.type === "node" && element.lon !== undefined && element.lat !== undefined) {
    nodeAt.set(element.id, [element.lon, element.lat]);
  }
}

const trackLinks = new Map<number, Array<{ to: number; length: number }>>();
for (const element of osm.elements) {
  // Rails only: platforms are route members too, but not joined to the track.
  if (element.type !== "way" || !element.nodes || element.tags?.railway !== "subway") {
    continue;
  }

  for (let i = 1; i < element.nodes.length; i++) {
    const a = element.nodes[i - 1] as number;
    const b = element.nodes[i] as number;
    const from = nodeAt.get(a);
    const to = nodeAt.get(b);
    if (!from || !to) {
      continue;
    }

    const length = metres(from, to);
    trackLinks.set(a, [...(trackLinks.get(a) ?? []), { to: b, length }]);
    trackLinks.set(b, [...(trackLinks.get(b) ?? []), { to: a, length }]);
  }
}

/** Track nodes within 250 m of a station, with how far each is: both rails pass every station. */
function nodesNear(point: LonLat) {
  const near = new Map<number, number>();
  for (const id of trackLinks.keys()) {
    const distance = metres(point, nodeAt.get(id) as LonLat);
    if (distance < 250) {
      near.set(id, distance);
    }
  }

  return near;
}

/**
 * Shortest way along the track from any node near one station to any node near the other
 * (Dijkstra from all of them at once). Starting from a single nearest node could put the two
 * ends on opposite rails, and since the rails join only at the termini, the path would run out to
 * the end of the line and back.
 */
function alongTrack(a: LonLat, b: LonLat): { points: LonLat[]; length: number } | null {
  const distance = nodesNear(a);
  const targets = nodesNear(b);
  const previous = new Map<number, number>();
  const done = new Set<number>();
  const queue = [...distance.keys()];

  while (queue.length > 0) {
    queue.sort((x, y) => (distance.get(x) ?? 0) - (distance.get(y) ?? 0));
    const id = queue.shift() as number;
    if (done.has(id)) {
      continue;
    }

    done.add(id);
    for (const link of trackLinks.get(id) ?? []) {
      const next = (distance.get(id) ?? 0) + link.length;
      if (next < (distance.get(link.to) ?? Infinity)) {
        distance.set(link.to, next);
        previous.set(link.to, id);
        queue.push(link.to);
      }
    }
  }

  let end: number | null = null;
  let length = Infinity;
  for (const [id, offset] of targets) {
    const total = (distance.get(id) ?? Infinity) + offset;
    if (total < length) {
      end = id;
      length = total;
    }
  }

  if (end === null) {
    return null;
  }

  const points: LonLat[] = [];
  for (let id: number | undefined = end; id !== undefined; id = previous.get(id)) {
    points.unshift(nodeAt.get(id) as LonLat);
  }

  return { points, length };
}

let shaped = 0;
let straight = 0;
/** A segment's shape: along the real track when it makes sense, else a straight line. */
function shapeBetween(a: LonLat, b: LonLat): LonLat[] {
  const track = alongTrack(a, b);
  // A path much longer than the gap went the wrong way round (a missing piece of track).
  const direct = metres(a, b);
  if (!track || track.length > direct * 1.8 + 300) {
    straight++;
    if (process.env.DEBUG_METRO) {
      console.warn(
        "straight",
        a,
        b,
        Math.round(direct),
        track ? Math.round(track.length) : "no path",
      );
    }
    return [a, b];
  }

  shaped++;
  return simplify([a, ...track.points, b], 4).map(round);
}

/** Wikidata gives no line names; Sofia's lines are known by colour. */
const LINE_BY_COLOR: Record<string, string> = {
  CC0000: "M1",
  "0066CC": "M2",
  "41B24B": "M3",
  FDD304: "M4",
};

/**
 * Names as the operator (Metropolitan) shows them, where Wikidata's differ, and other names
 * people type. Keyed by Wikidata id.
 */
const NAMES: Record<string, { bg?: string; en?: string; aliases?: string[] }> = {
  // The operator calls it Krasno selo; Wikidata, and some maps, by its boulevard.
  Q98753934: { bg: "Красно село", en: "Krasno Selo", aliases: ["Цар Борис III", "Tsar Boris III"] },
  Q3623870: { en: "National Palace of Culture", aliases: ["НДК", "NDK"] },
  Q2750622: {
    en: "Inter Expo Center – Tsarigradsko Shose",
    aliases: ["Цариградско шосе", "Интер Експо", "Tsarigradsko shose", "Inter Expo"],
  },
  Q2626582: {
    bg: "Софийски университет",
    en: "Sofia University",
    aliases: [
      "СУ",
      "Софийски университет Св. Климент Охридски",
      "Sofia University St. Kliment Ohridski",
    ],
  },
  Q2626568: { aliases: ["Васил Левски", "Vasil Levski"] },
  Q19702051: {
    bg: "Академик Александър Теодоров-Балан",
    en: "Akademik Aleksandar Teodorov-Balan",
    aliases: ["Балан", "Академик Балан", "Teodorov-Balan", "Balan"],
  },
  Q19701061: { aliases: ["Малинов", "Malinov"] },
  Q19701063: { aliases: ["Бизнес парк", "Business Park"] },
  Q3624028: { aliases: ["Централна гара", "Central Station", "Central Railway Station"] },
  Q19700822: { aliases: ["Летище", "Airport"] },
  Q19700823: { aliases: ["Света гора", "Sveta gora"] },
  Q2623585: { aliases: ["Величков", "Velichkov"] },
  Q3624070: { aliases: ["Мария Луиза", "Maria Luiza"] },
  Q140921129: {
    bg: "Генерал Владимир Вазов",
    en: "General Vladimir Vazov",
    aliases: ["Ген. Владимир Вазов", "Владимир Вазов", "Vladimir Vazov"],
  },
  Q98713477: { aliases: ["Патриарх Евтимий", "Patriarch Evtimiy"] },
  Q140920987: { aliases: ["Георги Аспарухов", "Georgi Asparuhov"] },
  Q368375: { en: "G. M. Dimitrov", aliases: ["ГМ Димитров", "GM Dimitrov"] },
};

function cleanBg(name: string) {
  return name
    .replace(/^Метростанция\s*/u, "")
    .replaceAll(/[„“”"]/gu, "")
    .trim();
}

function cleanEn(name: string) {
  return name.replace(/\s*Metro Station$/iu, "").trim();
}

function slug(name: string) {
  return name
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");
}

function lonLat(coord: string): [number, number] {
  const match = /Point\(([-\d.]+) ([-\d.]+)\)/u.exec(coord);
  if (!match) {
    throw new Error(`Bad coordinate: ${coord}`);
  }

  return [Number(Number(match[1]).toFixed(5)), Number(Number(match[2]).toFixed(5))];
}

const lineOf = new Map(raw.lines.map((line) => [line.id, LINE_BY_COLOR[line.rgb] ?? line.id]));
const today = new Date().toISOString();
const open = Object.entries(raw.stations).filter(([, s]) => {
  return s.coord && s.bg && s.en && s.opened && s.opened <= today;
});

const idOf = new Map<string, string>();
const stations = open.map(([qid, s]) => {
  const names = NAMES[qid] ?? {};
  const nameEn = names.en ?? cleanEn(s.en ?? "");
  const id = `metro-${slug(nameEn)}`;
  idOf.set(qid, id);

  return {
    id,
    nameBg: names.bg ?? cleanBg(s.bg ?? ""),
    nameEn,
    aliases: names.aliases ?? [],
    lonLat: lonLat(s.coord ?? ""),
    lines: s.lines.map((line) => lineOf.get(line) ?? line).toSorted(),
    neighbors: new Set<string>(),
    transfers: new Set<string>(),
  };
});

const byId = new Map(stations.map((station) => [station.id, station]));
const segments = new Map<string, Set<string>>();
for (const link of raw.adjacent) {
  const a = idOf.get(link.station);
  const b = idOf.get(link.next);
  const line = lineOf.get(link.line);
  if (!a || !b || !line) {
    continue;
  }

  byId.get(a)?.neighbors.add(b);
  byId.get(b)?.neighbors.add(a);
  const key = [a, b].toSorted().join("|");
  segments.set(line, (segments.get(line) ?? new Set()).add(key));
}

for (const [from, to] of raw.transfers) {
  const a = idOf.get(from);
  const b = idOf.get(to);
  if (a && b) {
    byId.get(a)?.transfers.add(b);
    byId.get(b)?.transfers.add(a);
  }
}

const lines = Object.values(LINE_BY_COLOR)
  .toSorted()
  .map((id) => ({
    id,
    color: `#${raw.lines.find((line) => LINE_BY_COLOR[line.rgb] === id)?.rgb ?? "888888"}`,
    segments: [...(segments.get(id) ?? [])].map((key) => {
      const [from = "", to = ""] = key.split("|");
      const shape = shapeBetween(byId.get(from)?.lonLat ?? [0, 0], byId.get(to)?.lonLat ?? [0, 0]);
      return { from, to, shape };
    }),
  }));

const output = {
  lines,
  stations: stations
    .map((s) => ({
      id: s.id,
      nameBg: s.nameBg,
      nameEn: s.nameEn,
      aliases: s.aliases,
      lonLat: s.lonLat,
      lines: s.lines,
      neighbors: [...s.neighbors].toSorted(),
      transfers: [...s.transfers],
    }))
    .toSorted((a, b) => a.id.localeCompare(b.id)),
};

writeFileSync("src/data/metro.json", JSON.stringify(output));

// The drawn map's background: the main roads by class.
const background: Record<string, LonLat[][]> = {
  motorway: [],
  trunk: [],
  primary: [],
  secondary: [],
};
for (const element of osm.elements) {
  if (element.type !== "way" || !element.geometry) {
    continue;
  }

  const points = element.geometry.map((p): LonLat => [p.lon, p.lat]);
  background[element.tags?.highway ?? ""]?.push(simplify(points, 15).map(round));
}

/**
 * Joins a border's ways into closed rings: each way is added where its first or last point
 * meets the ring's end, turned around when needed.
 */
function rings(ways: LonLat[][]) {
  const same = (a: LonLat | undefined, b: LonLat | undefined) =>
    a !== undefined && b !== undefined && a[0] === b[0] && a[1] === b[1];
  const left = [...ways];
  const result: LonLat[][] = [];
  while (left.length > 0) {
    const ring = [...(left.shift() ?? [])];
    while (!same(ring[0], ring.at(-1))) {
      const at = left.findIndex(
        (way) => same(way[0], ring.at(-1)) || same(way.at(-1), ring.at(-1)),
      );
      if (at === -1) {
        throw new Error("The city border has a gap");
      }

      const [way = []] = left.splice(at, 1);
      ring.push(...(same(way[0], ring.at(-1)) ? way : way.toReversed()).slice(1));
    }

    result.push(ring);
  }

  return result;
}

const city = osm.elements.find((e) => e.type === "relation" && e.tags?.admin_level === "8");
const outer = (city?.members ?? [])
  .filter((member) => member.role === "outer" && member.geometry)
  .map((member) => (member.geometry ?? []).map((p): LonLat => [p.lon, p.lat]));
if (outer.length === 0) {
  throw new Error("OpenStreetMap gave no border for the city");
}

background.outline = rings(outer).map((ring) => simplify(ring, 10).map(round));

/** Lines as the country's map keeps them (scripts/lines.ts), in units of 0.0001 degrees. */
const packed = Object.entries(background).map(([kind, pieces]) => {
  const scaled = joinLines(pieces).map((line) =>
    line.map(([lon, lat]): LonLat => [lon * 1e4, lat * 1e4]),
  );
  return [kind, scaled.map(packLine).join(",")];
});
writeFileSync("src/data/metro-background.json", JSON.stringify(Object.fromEntries(packed)));
console.warn(`Track: ${shaped} segments shaped along OpenStreetMap, ${straight} straight`);
const lonely = output.stations.filter((s) => s.neighbors.length === 0).map((s) => s.nameEn);
console.warn(
  `${output.stations.length} stations, ${lines.map((l) => `${l.id} ${l.segments.length}`).join(", ")} segments, ` +
    `${output.stations.filter((s) => s.transfers.length).length / 2} transfers` +
    (lonely.length ? `; no neighbours: ${lonely.join(", ")}` : ""),
);
