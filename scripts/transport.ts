/**
 * The roads and railways of the map, from data/raw/osm-transport.json (OpenStreetMap, ODbL;
 * scripts/fetch-transport.ts). OpenStreetMap has a road as hundreds of pieces, each direction of a
 * motorway on its own; the game needs one line. build-map.ts calls this with its projection.
 */
import { type Point, packLine } from "./lines.ts";
import { readJson } from "./json.ts";
import { TransportSchema } from "./raw-schemas.ts";

/** Map units; one is about half a kilometre. */
const SAME_ROAD = 1;
const SHORTEST_STRETCH = 4;
const DETAIL = 0.3;
/** How close the track passes a station. */
const AT_STATION = 0.8;
/** Two stations aren't next to each other when a third is this little out of the way between them. */
const DETOUR = { times: 1.25, plus: 16 };
/** The widest gap in the track to close: OpenStreetMap has some where a line is being rebuilt. */
const GAP = 4;
/** Too short to see on the map: E675 is only the last few kilometres to a border. */
const SHORTEST_ROAD = 12;

const NETWORKS: Record<string, string> = {
  "bg:motorway": "motorway",
  "e-road": "european",
  "bg:national": "national",
};

const MOTORWAYS: Record<string, [bg: string, en: string]> = {
  A1: ["Тракия", "Trakia"],
  A2: ["Хемус", "Hemus"],
  A3: ["Струма", "Struma"],
  A4: ["Марица", "Maritsa"],
  A5: ["Черно море", "Cherno More"],
  A6: ["Европа", "Europe"],
};

/**
 * The stations in the game: those a railway map of the country names, without closed lines and the
 * ends of short branches for freight, and towns on the way where two of them lie far apart. The last item is OpenStreetMap's name, where it differs, or the point
 * when two stations share it.
 */
const STATIONS: Array<[bg: string, en: string, osm?: string | Point]> = [
  ["Видин", "Vidin"],
  ["Орешец", "Oreshets"],
  ["Брусарци", "Brusartsi"],
  ["Лом", "Lom"],
  ["Бойчиновци", "Boychinovtsi"],
  ["Монтана", "Montana"],
  ["Берковица", "Berkovitsa"],
  ["Враца", "Vratsa", [23.55773, 43.20876]],
  ["Мездра", "Mezdra"],
  ["Роман", "Roman"],
  ["Червен бряг", "Cherven Bryag"],
  ["Своге", "Svoge"],
  ["Ясен", "Yasen"],
  ["Плевен", "Pleven"],
  ["Левски", "Levski"],
  ["Свищов", "Svishtov"],
  ["Ловеч", "Lovech"],
  ["Троян", "Troyan"],
  ["Павликени", "Pavlikeni"],
  ["Ресен", "Resen"],
  ["Горна Оряховица", "Gorna Oryahovitsa"],
  ["Велико Търново", "Veliko Tarnovo"],
  ["Царева ливада", "Tsareva Livada"],
  ["Габрово", "Gabrovo"],
  ["Трявна", "Tryavna"],
  ["Дъбово", "Dabovo"],
  ["Тулово", "Tulovo"],
  ["Казанлък", "Kazanlak"],
  ["Сливен", "Sliven"],
  ["Зимница", "Zimnitsa"],
  ["Карнобат", "Karnobat"],
  ["Айтос", "Aytos"],
  ["Бургас", "Burgas", "Централна гара Бургас"],
  ["Комунари", "Komunari"],
  ["Синдел", "Sindel", "Синдел Разпределителна"],
  ["Провадия", "Provadia"],
  ["Каспичан", "Kaspichan"],
  ["Шумен", "Shumen"],
  ["Търговище", "Targovishte"],
  ["Попово", "Popovo"],
  ["Разград", "Razgrad"],
  ["Самуил", "Samuil"],
  ["Русе", "Ruse", "Централна гара Русе"],
  ["Бяла", "Byala"],
  ["Полски Тръмбеш", "Polski Trambesh"],
  ["Силистра", "Silistra"],
  ["Добрич", "Dobrich"],
  ["Кардам", "Kardam"],
  ["Варна", "Varna"],
  ["Карлово", "Karlovo"],
  ["Хисаря", "Hisarya", "Хисар"],
  ["София", "Sofia", "Централна гара София"],
  ["Перник", "Pernik"],
  ["Радомир", "Radomir"],
  ["Кюстендил", "Kyustendil"],
  ["Гюешево", "Gyueshevo"],
  ["Дупница", "Dupnitsa"],
  ["Благоевград", "Blagoevgrad"],
  ["Сандански", "Sandanski"],
  ["Петрич", "Petrich"],
  ["Кулата", "Kulata"],
  ["Ихтиман", "Ihtiman"],
  ["Септември", "Septemvri"],
  ["Пазарджик", "Pazardzhik"],
  ["Стамболийски", "Stamboliyski"],
  ["Пещера", "Peshtera"],
  ["Панагюрище", "Panagyurishte"],
  ["Пловдив", "Plovdiv", "Централна гара Пловдив"],
  ["Асеновград", "Asenovgrad"],
  ["Чирпан", "Chirpan"],
  ["Първомай", "Parvomay"],
  ["Димитровград", "Dimitrovgrad"],
  ["Хасково", "Haskovo"],
  ["Кърджали", "Kardzhali"],
  ["Подкова", "Podkova"],
  ["Симеоновград", "Simeonovgrad"],
  ["Харманли", "Harmanli"],
  ["Свиленград", "Svilengrad"],
  ["Стара Загора", "Stara Zagora"],
  ["Нова Загора", "Nova Zagora"],
  ["Раднево", "Radnevo"],
  ["Ямбол", "Yambol"],
  ["Велинград", "Velingrad"],
  ["Разлог", "Razlog"],
  ["Добринище", "Dobrinishte"],
  ["Калотина", "Kalotina"],
  ["Исперих", "Isperih"],
  ["Дулово", "Dulovo"],
  ["Алфатар", "Alfatar"],
  ["Хитрино", "Hitrino"],
  ["Копривщица", "Koprivshtitsa"],
  ["Пирдоп", "Pirdop"],
  ["Горна Малина", "Gorna Malina"],
  ["Люляково", "Lyulyakovo"],
  ["Стрелча", "Strelcha"],
  ["Съединение", "Saedinenie"],
  ["Ветово", "Vetovo"],
  ["Вълчи дол", "Valchi Dol"],
  ["Девня", "Devnya"],
  ["Якоруда", "Yakoruda"],
  ["Аврамово", "Avramovo"],
  ["Банско", "Bansko"],
  ["Гурково", "Gurkovo"],
  ["Твърдица", "Tvarditsa"],
  ["Калояново", "Kaloyanovo"],
  ["Две могили", "Dve Mogili"],
  ["Симитли", "Simitli"],
  ["Кресна", "Kresna"],
  ["Стражица", "Strazhitsa"],
  ["Белозем", "Belozem"],
  ["Калофер", "Kalofer"],
  ["Павел баня", "Pavel Banya"],
  ["Михайлово", "Mihaylovo"],
  ["Елин Пелин", "Elin Pelin"],
  ["Димово", "Dimovo"],
  ["Земен", "Zemen"],
  ["Драгоман", "Dragoman"],
  ["Сливница", "Slivnitsa"],
  ["Лакатник", "Lakatnik"],
  ["Смядово", "Smyadovo"],
  ["Летница", "Letnitsa"],
  ["Долни Дъбник", "Dolni Dabnik"],
  ["Садово", "Sadovo"],
  ["Кермен", "Kermen"],
  ["Белово", "Belovo"],
  ["Момчилград", "Momchilgrad"],
  ["Генерал Тошево", "General Toshevo"],
  ["Гълъбово", "Galabovo"],
  ["Стралджа", "Straldzha"],
  ["Дряново", "Dryanovo"],
  ["Любимец", "Lyubimets"],
  ["Криводол", "Krivodol"],
  ["Дългопол", "Dalgopol"],
];

/**
 * The main lines by their official numbers: their stations from end to end, then those on their
 * branches (a branch has its line's number in front: 71 and 72 leave line 7).
 */
const LINES: Record<string, { along: string[]; branches: string[] }> = {
  L1: {
    along: [
      "Kalotina",
      "Dragoman",
      "Slivnitsa",
      "Sofia",
      "Elin Pelin",
      "Ihtiman",
      "Belovo",
      "Septemvri",
      "Pazardzhik",
      "Stamboliyski",
      "Plovdiv",
      "Sadovo",
      "Parvomay",
      "Dimitrovgrad",
      "Simeonovgrad",
      "Harmanli",
      "Lyubimets",
      "Svilengrad",
    ],
    branches: [
      "Velingrad",
      "Avramovo",
      "Yakoruda",
      "Razlog",
      "Bansko",
      "Dobrinishte",
      "Peshtera",
      "Asenovgrad",
    ],
  },
  L2: {
    along: [
      "Sofia",
      "Svoge",
      "Lakatnik",
      "Mezdra",
      "Roman",
      "Cherven Bryag",
      "Dolni Dabnik",
      "Yasen",
      "Pleven",
      "Levski",
      "Pavlikeni",
      "Resen",
      "Gorna Oryahovitsa",
      "Strazhitsa",
      "Popovo",
      "Targovishte",
      "Shumen",
      "Kaspichan",
      "Provadia",
      "Sindel",
      "Devnya",
      "Varna",
    ],
    branches: [
      "Svishtov",
      "Letnitsa",
      "Lovech",
      "Troyan",
      "Smyadovo",
      "Komunari",
      "Valchi Dol",
      "Dobrich",
      "General Toshevo",
      "Kardam",
    ],
  },
  L3: {
    along: [
      "Sofia",
      "Gorna Malina",
      "Pirdop",
      "Koprivshtitsa",
      "Karlovo",
      "Kalofer",
      "Pavel Banya",
      "Kazanlak",
      "Tulovo",
      "Dabovo",
      "Gurkovo",
      "Tvarditsa",
      "Sliven",
      "Zimnitsa",
      "Straldzha",
      "Karnobat",
      "Lyulyakovo",
      "Komunari",
      "Dalgopol",
      "Sindel",
      "Devnya",
      "Varna",
    ],
    branches: [],
  },
  L4: {
    along: [
      "Ruse",
      "Dve Mogili",
      "Byala",
      "Polski Trambesh",
      "Gorna Oryahovitsa",
      "Veliko Tarnovo",
      "Dryanovo",
      "Tsareva Livada",
      "Tryavna",
      "Dabovo",
      "Tulovo",
      "Stara Zagora",
      "Mihaylovo",
      "Dimitrovgrad",
      "Haskovo",
      "Kardzhali",
      "Momchilgrad",
      "Podkova",
    ],
    branches: ["Gabrovo"],
  },
  L5: {
    along: [
      "Sofia",
      "Pernik",
      "Radomir",
      "Dupnitsa",
      "Blagoevgrad",
      "Simitli",
      "Kresna",
      "Sandanski",
      "Kulata",
    ],
    branches: ["Petrich"],
  },
  L6: { along: ["Radomir", "Zemen", "Kyustendil", "Gyueshevo"], branches: [] },
  L7: {
    along: [
      "Mezdra",
      "Vratsa",
      "Krivodol",
      "Boychinovtsi",
      "Brusartsi",
      "Oreshets",
      "Dimovo",
      "Vidin",
    ],
    branches: ["Montana", "Berkovitsa", "Lom"],
  },
  L8: {
    along: [
      "Plovdiv",
      "Belozem",
      "Chirpan",
      "Mihaylovo",
      "Stara Zagora",
      "Nova Zagora",
      "Kermen",
      "Yambol",
      "Zimnitsa",
      "Straldzha",
      "Karnobat",
      "Aytos",
      "Burgas",
    ],
    branches: [
      "Saedinenie",
      "Strelcha",
      "Panagyurishte",
      "Kaloyanovo",
      "Karlovo",
      "Hisarya",
      "Radnevo",
      "Galabovo",
      "Simeonovgrad",
    ],
  },
  L9: {
    along: ["Ruse", "Vetovo", "Razgrad", "Samuil", "Hitrino", "Kaspichan"],
    branches: ["Isperih", "Dulovo", "Alfatar", "Silistra"],
  },
};

const lengthOf = (line: Point[]) => {
  return line.reduce((sum, point, i) => sum + apart(point, line[i - 1] ?? point), 0);
};

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

function toSegment(p: Point, a: Point, b: Point) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  const along = length === 0 ? 0 : ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length;
  const t = Math.min(1, Math.max(0, along));
  return apart(p, [a[0] + t * dx, a[1] + t * dy]);
}

/** Drops the corners that say little (Douglas-Peucker). */
function simplify(points: Point[]): Point[] {
  const [first, last] = [points[0], points.at(-1)];
  if (points.length < 3 || !first || !last) {
    return points;
  }

  let [far, farthest] = [0, 0];
  for (const [i, point] of points.entries()) {
    const distance = toSegment(point, first, last);
    if (distance > farthest) {
      [far, farthest] = [i, distance];
    }
  }
  if (farthest <= DETAIL) {
    return [first, last];
  }

  return [...simplify(points.slice(0, far + 1)).slice(0, -1), ...simplify(points.slice(far))];
}

/** Pieces of road or track, joined where they share a point. */
interface Graph {
  points: Point[];
  links: Array<Array<{ to: number; length: number }>>;
}

function graphOf(pieces: Array<Array<{ key: string; point: Point }>>): Graph {
  const numbers = new Map<string, number>();
  const graph: Graph = { points: [], links: [] };

  function numberOf({ key, point }: { key: string; point: Point }) {
    const known = numbers.get(key);
    if (known !== undefined) {
      return known;
    }

    numbers.set(key, graph.points.length);
    graph.links.push([]);
    return graph.points.push(point) - 1;
  }

  for (const piece of pieces) {
    let before: number | null = null;
    for (const node of piece) {
      const here = numberOf(node);
      if (before !== null && before !== here) {
        const length = apart(graph.points[before] ?? node.point, node.point);
        graph.links[before]?.push({ to: here, length });
        graph.links[here]?.push({ to: before, length });
      }
      before = here;
    }
  }

  return graph;
}

/** Joins each loose end to the nearest track it isn't joined to yet, over a gap at most this wide. */
function closeGaps(graph: Graph, widest: number) {
  const ends = [...graph.points.keys()].filter((node) => graph.links[node]?.length === 1);
  for (const end of ends) {
    const from = graph.points[end] ?? [0, 0];
    const near = graph.points
      .map((point, node) => ({ node, length: apart(from, point) }))
      .filter(({ node, length }) => node !== end && length <= widest);
    // What the track already reaches within a short walk is its own line, not the other side.
    const own = walk(graph, [end], () => false).distance;
    const other = near.filter(({ node, length }) => (own.get(node) ?? Infinity) > length + 40);
    if (other.length > 0) {
      const { node, length } = other.reduce((a, b) => (b.length < a.length ? b : a));
      graph.links[end]?.push({ to: node, length });
      graph.links[node]?.push({ to: end, length });
    }
  }
}

/** The same piece with a point at least every half unit, so that a station finds one near it. */
function withPoints(piece: Array<{ key: string; point: Point }>) {
  return piece.flatMap((node, i) => {
    const before = piece[i - 1];
    const steps = before ? Math.ceil(apart(before.point, node.point) / (AT_STATION / 2)) : 1;
    const [x, y] = before?.point ?? node.point;
    const between = Array.from({ length: steps - 1 }, (_, n) => {
      const t = (n + 1) / steps;
      const point: Point = [x + t * (node.point[0] - x), y + t * (node.point[1] - y)];
      return { key: point.join(), point };
    });
    return [...between, node];
  });
}

interface Walk {
  distance: Map<number, number>;
  previous: Map<number, number>;
}

/** Shortest ways over the graph (Dijkstra), not going on from where `stop` says so. */
function walk(graph: Graph, from: number[], stop: (node: number) => boolean): Walk {
  const distance = new Map(from.map((node) => [node, 0]));
  const previous = new Map<number, number>();
  const done = new Set<number>();
  const heap: Array<[number, number]> = from.map((node) => [0, node]);

  while (heap.length > 0) {
    // The nearest first; the list stays short, as a line rarely forks.
    let nearest = 0;
    for (const [i, [length]] of heap.entries()) {
      if (length < (heap[nearest]?.[0] ?? Infinity)) {
        nearest = i;
      }
    }
    const [[length, node] = [0, 0]] = heap.splice(nearest, 1);
    if (done.has(node)) {
      continue;
    }

    done.add(node);
    if (stop(node)) {
      continue;
    }

    for (const link of graph.links[node] ?? []) {
      const next = length + link.length;
      if (next < (distance.get(link.to) ?? Infinity)) {
        distance.set(link.to, next);
        previous.set(link.to, node);
        heap.push([next, link.to]);
      }
    }
  }

  return { distance, previous };
}

function pathTo(graph: Graph, { previous }: Walk, end: number) {
  const points: Point[] = [];
  for (let node: number | undefined = end; node !== undefined; node = previous.get(node)) {
    const point = graph.points[node];
    if (point) {
      points.unshift(point);
    }
  }

  return points;
}

const farthestOf = ({ distance }: Walk) => {
  return [...distance].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0] as [number, number]);
};

/** A road's pieces as the fewest lines: the longest way through, then what lies away from it. */
function roadLines(graph: Graph): Point[][] {
  const lines: Point[][] = [];
  let left = new Set(graph.points.keys());

  while (left.size > 0) {
    let longest: { points: Point[]; length: number } = { points: [], length: 0 };
    const seen = new Set<number>();
    for (const start of left) {
      if (seen.has(start)) {
        continue;
      }

      const outside = (node: number) => !left.has(node);
      const [end] = farthestOf(walk(graph, [start], outside));
      const across = walk(graph, [end], outside);
      const [far, length] = farthestOf(across);
      for (const node of across.distance.keys()) {
        seen.add(node);
      }
      if (length > longest.length) {
        longest = { points: pathTo(graph, across, far), length };
      }
    }
    if (longest.length < SHORTEST_STRETCH) {
      break;
    }

    const line = simplify(longest.points);
    lines.push(line);
    // The other direction, and the slip roads, run along the line already taken.
    const away = [...left].filter((node) => {
      const point = graph.points[node];
      return point && line.every((b, i) => toSegment(point, line[i - 1] ?? b, b) > SAME_ROAD);
    });
    left = new Set(away);
  }

  return lines;
}

const round = (value: number) => Math.round(value * 10) / 10;

const slug = (name: string) => name.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");

export function buildTransport(project: (lonLat: Point) => Point) {
  const raw = readJson("data/raw/osm-transport.json", TransportSchema);
  const placed = (piece: Point[]) => piece.map((at) => ({ key: at.join(), point: project(at) }));

  const waysOf = new Map<string, { ref: string; kind: string; ways: Set<number> }>();
  for (const { ref, network, ways } of raw.roads) {
    const road = {
      ref: ref.replaceAll(" ", ""),
      kind: NETWORKS[network] ?? "",
      ways: new Set(ways),
    };
    const known = waysOf.get(road.ref);
    // E79 is two relations, one each way.
    waysOf.set(road.ref, known ? { ...road, ways: new Set([...road.ways, ...known.ways]) } : road);
  }

  const roadPaths: Record<string, string> = {};
  const roads = [...waysOf.values()]
    .toSorted((a, b) => a.kind.localeCompare(b.kind) || a.ref.localeCompare(b.ref))
    .map((road) => {
      const pieces = [...road.ways].flatMap((way) => [raw.ways[way] ?? []]);
      return { ref: road.ref, kind: road.kind, lines: roadLines(graphOf(pieces.map(placed))) };
    })
    .filter(({ lines }) => lines.reduce((sum, line) => sum + lengthOf(line), 0) >= SHORTEST_ROAD)
    .map(({ ref, kind, lines }) => {
      const id = `road-${ref.toLowerCase()}`;
      roadPaths[id] = lines.map(packLine).join(",");
      const name = MOTORWAYS[ref];
      if (kind === "national") {
        return { id, kind, ref, nameBg: `Път ${ref}`, nameEn: `Road ${ref}`, aliases: [ref] };
      }

      return {
        id,
        kind,
        ref,
        nameBg: name ? `${ref} ${name[0]}` : ref,
        nameEn: name ? `${ref} ${name[1]}` : ref,
        aliases: name ? [ref, ...name] : [],
      };
    });

  const track = graphOf(raw.rails.map((piece) => withPoints(placed(piece))));
  closeGaps(track, GAP);
  const stops = STATIONS.map(([nameBg, nameEn, osm]) => {
    const wanted = typeof osm === "string" ? osm : nameBg;
    const found = raw.stations
      .filter(({ name }) => name.toLowerCase() === wanted.toLowerCase())
      .map(({ lonLat }) => project(lonLat));
    const point = Array.isArray(osm) ? project(osm) : found[0];
    // One station can be there twice, as a point and as its building.
    if (!point || (!Array.isArray(osm) && found.some((other) => apart(other, point) > 2))) {
      throw new Error(`${nameEn}: ${found.length} stations in OpenStreetMap`);
    }

    const nodes = track.points.flatMap((at, i) => (apart(at, point) < AT_STATION ? [i] : []));
    return { id: `rail-${slug(nameEn)}`, nameBg, nameEn, point, nodes };
  });

  const stopAt = new Map(stops.flatMap((stop) => stop.nodes.map((node) => [node, stop] as const)));
  interface Link {
    from: string;
    to: string;
    line: Point[];
    length: number;
  }
  const links = stops.flatMap((stop): Link[] => {
    const reached = walk(track, stop.nodes, (node) => {
      const at = stopAt.get(node);
      return at !== undefined && at !== stop;
    });
    return stops.flatMap((other) => {
      const ends = other.nodes.filter((node) => reached.distance.has(node));
      if (stop.id >= other.id || ends.length === 0) {
        return [];
      }

      const lengthTo = (node: number) => reached.distance.get(node) ?? Infinity;
      const end = ends.reduce((a, b) => (lengthTo(b) < lengthTo(a) ? b : a));
      const line = [stop.point, ...pathTo(track, reached, end), other.point];
      return [{ from: stop.id, to: other.id, line, length: lengthOf(line) }];
    });
  });

  // Around a junction the track also passes a station by: Karlovo reaches Asenovgrad without
  // stopping in Plovdiv. A train there would stop.
  const lengths = new Map(links.map((link) => [`${link.from}|${link.to}`, link.length]));
  const between = (a: string, b: string) => {
    return lengths.get(a < b ? `${a}|${b}` : `${b}|${a}`) ?? Infinity;
  };
  const direct = links.filter(({ from, to, length }) => {
    const most = length * DETOUR.times + DETOUR.plus;
    return stops.every(({ id }) => {
      const [first, second] = [between(from, id), between(id, to)];
      return first + second > most || Math.max(first, second) >= length;
    });
  });

  const trackPaths = Object.fromEntries(
    direct.map(({ from, to, line }) => [`${from}|${to}`, packLine(simplify(line))]),
  );
  const neighborsOf = (id: string) => {
    return direct.flatMap(({ from, to }) => {
      if (from === id) {
        return [to];
      }

      return to === id ? [from] : [];
    });
  };

  const stations = stops.map(({ id, nameBg, nameEn, point }) => ({
    id,
    nameBg,
    nameEn,
    point: point.map(round),
    neighbors: neighborsOf(id).toSorted(),
    lines: Object.entries(LINES)
      .filter(([, { along, branches }]) => [...along, ...branches].includes(nameEn))
      .map(([line]) => line),
  }));

  const idOf = (name: string | undefined) => {
    const stop = stops.find(({ nameEn }) => nameEn === name);
    if (!stop) {
      throw new Error(`${name} is on a line but isn't a station`);
    }

    return stop.id;
  };
  const lines = Object.fromEntries(
    Object.entries(LINES).map(([line, { along, branches }]) => {
      const [first, ...rest] = [...along, ...branches].map(idOf);
      return [line, [first, rest[along.length - 2]]];
    }),
  );
  return { places: { roads, lines, stations }, paths: { roads: roadPaths, tracks: trackPaths } };
}
