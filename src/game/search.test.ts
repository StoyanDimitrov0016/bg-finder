import { describe, expect, it } from "vitest";
import type { Settings } from "./state";
import { cleanSettings, searchFromSettings, settingsFromSearch } from "./search";

const BASE: Settings = {
  level: "provinces",
  scope: null,
  mode: "find",
  timeLimit: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

describe("the metro style in the link", () => {
  it("is written only on the metro level, and read back", () => {
    const metro: Settings = { ...BASE, level: "metro", metroStyle: "satellite" };
    const search = searchFromSettings(metro);
    expect(search).toEqual({ level: "metro", mode: "find", map: "satellite" });
    expect(settingsFromSearch(BASE, search)).toEqual(metro);
    expect(searchFromSettings({ ...metro, level: "provinces" }).map).toBeUndefined();
  });

  it("keeps the saved style when a save predates it", () => {
    const { metroStyle: _, ...old } = BASE;
    expect(cleanSettings(old, { ...BASE, metroStyle: "satellite" }).metroStyle).toBe("satellite");
  });
});
