import data from "./nature.json";

/*
 * The rivers and mountains as places to ask about. Their lines and shapes on the map are in
 * nature-paths.json, which only the map loads, and only for these levels.
 */

export interface River {
  id: string;
  nameBg: string;
  nameEn: string;
  aliases: string[];
  /** Bounding box: minX, minY, maxX, maxY. */
  box: [number, number, number, number];
}

export type Mountain = River;

/** With or without "river", before or after the name. */
function aliasesOf({ nameBg, nameEn }: Pick<River, "nameBg" | "nameEn">, bg: string, en: string) {
  const [shortBg, shortEn] = [
    nameBg.replace(new RegExp(` ${bg}$`, "u"), ""),
    nameEn.replace(new RegExp(` ${en}$`, "iu"), ""),
  ];
  return [
    shortBg,
    `${shortBg} ${bg}`,
    `${bg} ${shortBg}`,
    shortEn,
    `${shortEn} ${en}`,
    `${en} ${shortEn}`,
  ];
}

export const rivers: River[] = data.rivers.map(({ id, nameBg, nameEn, box }) => {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = box;
  const aliases = aliasesOf({ nameBg, nameEn }, "река", "reka");
  return { id, nameBg, nameEn, aliases, box: [x0, y0, x1, y1] };
});

export const mountains: Mountain[] = data.mountains.map(({ id, nameBg, nameEn, box }) => {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = box;
  const aliases = aliasesOf({ nameBg, nameEn }, "планина", "planina");
  return { id, nameBg, nameEn, aliases, box: [x0, y0, x1, y1] };
});

const byId = new Map([...rivers, ...mountains].map((place) => [place.id, place]));
const mountainsById = new Map(mountains.map((mountain) => [mountain.id, mountain]));

export function natureById(id: string): River | null {
  return byId.get(id) ?? null;
}

export function mountainById(id: string): Mountain | null {
  return mountainsById.get(id) ?? null;
}
