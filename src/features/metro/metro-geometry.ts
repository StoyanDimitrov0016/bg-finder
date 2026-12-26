import L from "leaflet";
import background from "~/data/metro-background.json";
import { lineOf } from "~/data/lines";
import { type MetroLine, type Station, lineById, stations } from "~/data/metro";

type LonLat = ArrayLike<number>;

function toLatLngs(points: LonLat[]) {
  return points.map((point) => L.latLng(point[1] ?? 0, point[0] ?? 0));
}

/** Lines of the background, which the data keeps in units of 0.0001 degrees. */
function toLines(packed: string) {
  return lineOf(packed).stretches.map((line) => {
    return line.map(([lon, lat]) => L.latLng(lat / 1e4, lon / 1e4));
  });
}

const positions = new Map<string, L.LatLng>();

/**
 * A station's position: always the same object. react-leaflet takes a new one for a move and
 * places the dot again, which in the middle of a flight puts it off the lines.
 */
export function latLng({ id, lonLat }: Station) {
  const position = positions.get(id) ?? L.latLng(lonLat[1], lonLat[0]);
  positions.set(id, position);
  return position;
}

/** Every station: what a new game frames. */
export const NETWORK = L.latLngBounds(stations.map(latLng));

/** The city's border: about the ring road, out to the districts under Vitosha (and an exclave). */
export const OUTLINE = toLines(background.outline);
/** Panning stops a little past the border, so all of the city can be seen but little beyond. */
export const MAX_BOUNDS = L.latLngBounds(OUTLINE.flat()).pad(0.1);
/** The world with the city cut out: the drawn style darkens everything outside it. */
export const OUTSIDE = [
  [L.latLng(-85, -180), L.latLng(-85, 180), L.latLng(85, 180), L.latLng(85, -180)],
  ...OUTLINE,
];

/** Roads for the drawn style, the smallest first so bigger roads cross over them. */
export const ROADS = (
  [
    ["secondary", { light: "#e3e2d9", dark: "#1a2436" }, 1],
    ["primary", { light: "#d9d8ce", dark: "#1e293b" }, 1.5],
    ["trunk", { light: "#cfcdc0", dark: "#27354a" }, 2.5],
    ["motorway", { light: "#c3c0b0", dark: "#334155" }, 3.5],
  ] as const
).map(([kind, colors, weight]) => ({
  kind,
  colors,
  weight,
  ways: toLines(background[kind]),
}));

function segmentKey(a: string, b: string) {
  return [a, b].toSorted().join("|");
}

function segmentsOf(id: MetroLine) {
  return new Set(lineById(id).segments.map((segment) => segmentKey(segment.from, segment.to)));
}

/** Track M1 and M4 share: every segment both lines list (Slivnitsa to Mladost 1). */
const SHARED = new Set([...segmentsOf("M4")].filter((key) => segmentsOf("M1").has(key)));

/**
 * The lines as strokes, bottom first. Where M1 and M4 share track, M4 is drawn wide under a
 * narrow M1, so it shows as a yellow edge along the red.
 */
export const TRACK = (["M4", "M2", "M3", "M1"] as const).flatMap((id) => {
  const line = lineById(id);
  const shared = line.segments.filter((s) => SHARED.has(segmentKey(s.from, s.to)));
  const own = line.segments.filter((s) => !SHARED.has(segmentKey(s.from, s.to)));
  const stroke = (key: string, weight: number, segments: typeof own) => ({
    key,
    line: id,
    color: line.color,
    weight,
    ways: segments.map((s) => toLatLngs(s.shape)),
  });
  return [stroke(`${id}-shared`, id === "M4" ? 10 : 4, shared), stroke(id, 5, own)];
});
