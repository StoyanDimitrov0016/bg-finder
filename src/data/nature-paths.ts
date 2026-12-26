import { type MapLine, lineOf } from "./lines";
import data from "./nature-paths.json";

/* The rivers' lines and the mountains' shapes. Import it only from what loads with them. */

export const riverLines = new Map(
  Object.entries(data.rivers).map(([id, packed]) => [id, lineOf(packed)] as const),
);

export interface MountainShape extends MapLine {
  /** Where its name fits best. */
  middle: [number, number];
}

export const mountainShapes = new Map(
  Object.entries(data.mountains).map(([id, { shape, label }]): [string, MountainShape] => {
    const [x = 0, y = 0] = label;
    return [id, { ...lineOf(shape), middle: [x, y] }];
  }),
);
