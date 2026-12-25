import { project } from "~/data/projection";
import { provinces } from "~/data/regions";
import type { Box } from "~/game/view";
import { IMAGERY_URL } from "~/features/satellite/imagery-source";

export interface MapTile {
  url: string;
  /** Takes a unit square to the tile's place on the map. */
  transform: string;
  /** The part of the map it covers. */
  box: Box;
}

/** Whether two boxes share any of the map. */
export function overlap(a: Box, b: Box) {
  return a[2] > b[0] && a[0] < b[2] && a[3] > b[1] && a[1] < b[3];
}

/** A tile's corner in degrees; web maps cut the world in 2^z by 2^z tiles. */
function corner(z: number, x: number, y: number): [number, number] {
  const n = 2 ** z;
  const lat = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  return [(x / n) * 360 - 180, (lat * 180) / Math.PI];
}

/**
 * On the map a tile is a slightly bent square, drawn as the closest slanted one. Each is a touch
 * larger than its place, so no gaps show between neighbours.
 */
const OVERLAP = 1.012;

function placeTile(z: number, x: number, y: number) {
  const [ax, ay] = project(corner(z, x, y));
  const [bx, by] = project(corner(z, x + 1, y));
  const [cx, cy] = project(corner(z, x, y + 1));
  const [dx, dy] = project(corner(z, x + 1, y + 1));
  // The way across and the way down, each averaged over its two edges.
  const across = [(bx - ax + dx - cx) / 2, (by - ay + dy - cy) / 2].map((n) => n * OVERLAP);
  const down = [(cx - ax + dx - bx) / 2, (cy - ay + dy - by) / 2].map((n) => n * OVERLAP);
  const middle = [(ax + bx + cx + dx) / 4, (ay + by + cy + dy) / 4];
  const start = middle.map((n, i) => n - ((across[i] ?? 0) + (down[i] ?? 0)) / 2);
  const transform = `matrix(${[...across, ...down, ...start].join(" ")})`;
  const box = [
    Math.min(ax, cx),
    Math.min(ay, by),
    Math.max(bx, dx),
    Math.max(cy, dy),
  ] satisfies Box;
  return { transform, box };
}

/** The tiles that show some of Bulgaria. */
function tilesAt(z: number): MapTile[] {
  const n = 2 ** z;
  const tiles: MapTile[] = [];
  // Around the country: 22 to 29 degrees east, 41 to 44.5 north.
  for (let x = Math.floor((202 / 360) * n); x <= Math.floor((209 / 360) * n); x++) {
    for (let y = Math.floor(0.36 * n); y <= Math.floor(0.38 * n); y++) {
      const { transform, box } = placeTile(z, x, y);
      if (provinces.some((province) => overlap(province.box, box))) {
        const url = IMAGERY_URL.replace("{z}", String(z))
          .replace("{y}", String(y))
          .replace("{x}", String(x));
        tiles.push({ url, transform, box });
      }
    }
  }

  return tiles;
}

/**
 * Two sharpnesses: the whole country, and closer in. No sharper one on purpose: towns stay faint
 * patches, so the city in the picture can't be looked up on the map.
 */
export const COARSE_TILES = tilesAt(8);
export const FINE_TILES = tilesAt(9);
