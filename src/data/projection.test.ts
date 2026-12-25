import { expect, test } from "vitest";
import { cities } from "./cities";
import { project } from "./projection";

test("every city projects to its place on the map", () => {
  const off = cities.map((city) => {
    const [x, y] = project(city.lonLat);
    return Math.hypot(x - city.point[0], y - city.point[1]);
  });
  expect(Math.max(...off)).toBeLessThan(0.5);
});
