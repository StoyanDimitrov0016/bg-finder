import { groupBy } from "~/lib/group-by";
import data from "./bulgaria.json";
import { readLines, shapePath } from "./lines";

/**
 * "plates" plays the provinces by their registration plate codes; "cities" plays towns from
 * satellite images, on the province map; "roads" and "trains" play the country's big roads and
 * train stations; "metro" plays Sofia's metro stations, on its own map; "rivers" and "mountains" play
 * the country's nature.
 */
export type Level =
  | "provinces"
  | "municipalities"
  | "plates"
  | "cities"
  | "roads"
  | "trains"
  | "metro"
  | "rivers"
  | "mountains";

export interface Region {
  id: string;
  nameBg: string;
  nameEn: string;
  /** Its border as an SVG path of straight lines; borders.ts makes the curves the map draws. */
  path: string;
  /** Where a label fits best inside the shape. */
  label: [number, number];
  /** Bounding box: minX, minY, maxX, maxY. */
  box: [number, number, number, number];
  areaKm2: number;
  population: number;
  /** Color slot 0–4; neighbors never share one. */
  color: number;
  neighbors: string[];
  /** The province a municipality belongs to; null for provinces. */
  province: string | null;
}

interface RawRegion {
  id: string;
  nameBg: string;
  nameEn: string;
  rings: number[][];
  label: number[];
  box: number[];
  areaKm2: number;
  population: number;
  color: number;
  neighbors: string[];
  province?: string;
}

const borders = readLines(data.borders);

function toRegion(raw: RawRegion): Region {
  return {
    id: raw.id,
    nameBg: raw.nameBg,
    nameEn: raw.nameEn,
    path: shapePath(raw.rings, borders),
    label: [raw.label[0] ?? 0, raw.label[1] ?? 0],
    box: [raw.box[0] ?? 0, raw.box[1] ?? 0, raw.box[2] ?? 0, raw.box[3] ?? 0],
    areaKm2: raw.areaKm2,
    population: raw.population,
    color: raw.color,
    neighbors: raw.neighbors,
    province: raw.province ?? null,
  };
}

export const MAP_WIDTH = data.width;
export const MAP_HEIGHT = data.height;
/** The country's border, as straight lines too. */
export const OUTLINE_PATH = shapePath(data.outline, borders);

export const provinces: Region[] = data.provinces.map(toRegion);
export const municipalities: Region[] = data.municipalities.map(toRegion);

const byId = new Map<string, Region>();
for (const region of [...provinces, ...municipalities]) {
  byId.set(region.id, region);
}

/** Each province's municipalities: the menu counts them and a scoped game plays them. */
const municipalitiesOf = groupBy(municipalities, (m) => m.province ?? "");

export function regionById(id: string): Region | null {
  return byId.get(id) ?? null;
}

/**
 * The regions one game is played on: all provinces, or the municipalities of the chosen
 * provinces (none chosen means the whole country).
 */
export function regionsFor(level: Level, provinceIds: string[]): Region[] {
  if (level !== "municipalities") {
    return provinces;
  }

  if (provinceIds.length === 0) {
    return municipalities;
  }

  return provinceIds.flatMap((id) => municipalitiesOf.get(id) ?? []);
}

export function regionName(region: Region, lang: "bg" | "en") {
  return lang === "bg" ? region.nameBg : region.nameEn;
}
