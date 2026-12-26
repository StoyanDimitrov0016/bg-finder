import { expect, test } from "vitest";
import { matchRegions } from "~/lib/names";
import { mountains, rivers } from "./nature";
import { mountainShapes, riverLines } from "./nature-paths";

test("every river and mountain has its shape on the map", () => {
  expect(rivers.filter(({ id }) => !riverLines.has(id))).toEqual([]);
  expect(mountains.filter(({ id }) => !mountainShapes.has(id))).toEqual([]);
});

test("each answers to its own name alone, with or without what it is", () => {
  for (const places of [rivers, mountains]) {
    for (const { id, nameBg, nameEn, aliases } of places) {
      for (const name of [nameBg, nameEn, ...aliases]) {
        expect([name, matchRegions(name, places).map((place) => place.id)]).toEqual([name, [id]]);
      }
    }
  }
});
