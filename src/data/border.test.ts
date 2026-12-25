import { expect, test } from "vitest";
import { pointInCountry } from "./border";
import { cities } from "./cities";

test("every city lies in the country, or on its border", () => {
  const lost = cities.filter((city) => !pointInCountry(city.point, 2));
  expect(lost.map((city) => city.nameEn)).toEqual([]);
});

test("a point just past the border lands on it, one further out nowhere", () => {
  const varna = cities.find((city) => city.id === "city-varna")?.point ?? [0, 0];
  expect(pointInCountry(varna, 30)).toEqual(varna);

  // Straight east from Varna, over the sea.
  let x = varna[0];
  while (pointInCountry([x, varna[1]], 0)) {
    x += 1;
  }
  const coast = pointInCountry([x + 15, varna[1]], 30);
  expect(coast).not.toBeNull();
  expect(coast?.[0]).toBeLessThan(x + 15);
  expect(pointInCountry([x + 60, varna[1]], 30)).toBeNull();
});
