import data from "./bulgaria.json";
import { CITY_TIERS, type CityTier } from "./city-tiers";

export interface City {
  id: string;
  nameBg: string;
  nameEn: string;
  population: number;
  /** The province (ISO code) the city lies in. */
  province: string;
  lonLat: [number, number];
  /** Where the city sits on the SVG map. */
  point: [number, number];
}

export const cities: City[] = data.cities.map((raw) => ({
  id: raw.id,
  nameBg: raw.nameBg,
  nameEn: raw.nameEn,
  population: raw.population,
  province: raw.province,
  lonLat: [raw.lonLat[0] ?? 0, raw.lonLat[1] ?? 0],
  point: [raw.point[0] ?? 0, raw.point[1] ?? 0],
}));

const byId = new Map(cities.map((city) => [city.id, city]));

export function cityById(id: string): City | null {
  return byId.get(id) ?? null;
}

/** The cities of each tier, largest tier first: the menu reads a tier's count on every render. */
const byTier = new Map(
  CITY_TIERS.map((tier) => [tier, cities.filter((city) => city.population >= tier)]),
);

/** The cities a game at this population floor plays. */
export function citiesFor(minPopulation: CityTier): City[] {
  return byTier.get(minPopulation) ?? [];
}

export function cityName(city: City, lang: "bg" | "en") {
  return lang === "bg" ? city.nameBg : city.nameEn;
}

/** The city closest to a point of the map. */
export function nearestCity([x, y]: [number, number]): City {
  const distance = ({ point }: City) => Math.hypot(point[0] - x, point[1] - y);
  return cities.reduce((best, city) => (distance(city) < distance(best) ? city : best));
}

/** Great-circle distance in kilometres. */
function haversineKm(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180;
  const dLat = (b[1] - a[1]) * rad;
  const dLon = (b[0] - a[0]) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLon / 2) ** 2;

  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/**
 * Kilometres per map unit. The map's projection is conformal and centred on Bulgaria, so one
 * factor holds everywhere to within about a percent; it is measured between the two cities
 * furthest apart.
 */
const KM_PER_UNIT = (() => {
  const west = cities.reduce((a, b) => (b.point[0] < a.point[0] ? b : a));
  const east = cities.reduce((a, b) => (b.point[0] > a.point[0] ? b : a));
  const units = Math.hypot(east.point[0] - west.point[0], east.point[1] - west.point[1]);

  return haversineKm(west.lonLat, east.lonLat) / units;
})();

/**
 * A city's rough radius in kilometres, from its population: about 8.7 km for Sofia, 4.6 for
 * Plovdiv, 2.7 for Ruse and 1 for a town of 15,000. Close enough to say whether a pin is in town.
 */
export function cityRadiusKm(city: City) {
  return Math.max(0.8, 0.25 * Math.sqrt(city.population / 1000));
}

export function kmToMapUnits(km: number) {
  return km / KM_PER_UNIT;
}

/** How far a pin landed from the city's edge, in kilometres; 0 inside the city. */
export function pinDistanceKm(pin: [number, number], city: City) {
  const fromCentre = Math.hypot(pin[0] - city.point[0], pin[1] - city.point[1]) * KM_PER_UNIT;
  return Math.max(0, fromCentre - cityRadiusKm(city));
}
