import { cities } from "./cities";

/*
 * The map's projection, for placing satellite tiles under it: conformal conic, as in
 * scripts/build-map.ts. Its scale and shift are read off two cities, which the data has both in
 * degrees and on the map.
 */

const RAD = Math.PI / 180;
const [SOUTH, NORTH] = [41.8 * RAD, 43.6 * RAD];
const MERIDIAN = 25.3;

const steepness = (lat: number) => Math.tan(Math.PI / 4 + lat / 2);
const CONE =
  Math.log(Math.cos(SOUTH) / Math.cos(NORTH)) / Math.log(steepness(NORTH) / steepness(SOUTH));

/** On a cone of unit size; `project` brings it to the map's. */
function onCone([lon, lat]: [number, number]): [number, number] {
  const radius = steepness(lat * RAD) ** -CONE;
  const angle = CONE * (lon - MERIDIAN) * RAD;
  return [radius * Math.sin(angle), radius * Math.cos(angle)];
}

const FIT = (() => {
  const west = cities.reduce((a, b) => (b.point[0] < a.point[0] ? b : a));
  const east = cities.reduce((a, b) => (b.point[0] > a.point[0] ? b : a));
  const [x, y] = onCone(west.lonLat);
  const scale = (east.point[0] - west.point[0]) / (onCone(east.lonLat)[0] - x);
  return { scale, dx: west.point[0] - scale * x, dy: west.point[1] - scale * y };
})();

/** Where a place in degrees sits on the SVG map. */
export function project(lonLat: [number, number]): [number, number] {
  const [x, y] = onCone(lonLat);
  return [FIT.scale * x + FIT.dx, FIT.scale * y + FIT.dy];
}
