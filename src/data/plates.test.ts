import { expect, test } from "vitest";
import {
  PLATE_CODES,
  hoverPlates,
  issuedSeries,
  latestSeries,
  matchPlate,
  plateFor,
} from "./plates";

test("Sofia's plates show the newest series, СВ, and every Sofia code counts as an answer", () => {
  for (let seed = 0; seed < 50; seed++) {
    expect(plateFor("BG-22", seed).code).toBe("СВ");
  }

  for (const typed of ["C", "CA", "CB", "св"]) {
    expect(matchPlate(typed, ["BG-22", "BG-23"])).toEqual(["BG-22"]);
  }
});

test("the hover card shows Sofia's three codes newest first, and one plate for every other province", () => {
  expect(hoverPlates("BG-22").map((plate) => plate.code)).toEqual(["СВ", "СА", "С"]);
  expect(hoverPlates("BG-02")).toHaveLength(1);
});

test("hover plates show each code's newest series", () => {
  for (const plate of [...hoverPlates("BG-22"), ...hoverPlates("BG-16")]) {
    expect(plate.series).toBe(latestSeries(plate.code));
  }
});

test("shown plates lean towards newer series", () => {
  const series = issuedSeries("СВ") ?? [];
  const half = new Set(series.slice(series.length / 2));
  let newer = 0;
  for (let seed = 0; seed < 400; seed++) {
    if (half.has(plateFor("BG-22", seed).series)) {
      newer++;
    }
  }

  // With weights 1, 2, 3..., the newer half carries about three quarters of the picks.
  expect(newer / 400).toBeGreaterThan(0.65);
});

test("every province code has issued series, and shown plates use only those", () => {
  for (const [provinceId, codes] of Object.entries(PLATE_CODES)) {
    for (const code of codes) {
      expect(issuedSeries(code), code).not.toBeNull();
    }

    for (let seed = 0; seed < 20; seed++) {
      const plate = plateFor(provinceId, seed);
      expect(issuedSeries(plate.code)).toContain(plate.series);
    }
  }
});
