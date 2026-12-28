import { describe, expect, it } from "vitest";
import { SettingsSchema } from "./settings-schema";
import type { Settings } from "./state";
import { cleanSettings, searchFromSettings, settingsFromSearch } from "./search";

const BASE: Settings = {
  level: "provinces",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
  mode: "find",
  timeLimit: null,
  roundSize: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

describe("picked places in the link", () => {
  it("lists several provinces, on the level that uses them", () => {
    const picked: Settings = { ...BASE, level: "municipalities", provinces: ["BG-09", "BG-16"] };
    const search = searchFromSettings(picked);
    expect(search.province).toBe("BG-09.BG-16");
    expect(settingsFromSearch(BASE, search)).toEqual(picked);
    expect(searchFromSettings({ ...picked, level: "provinces" }).province).toBeUndefined();
  });

  it("lists several metro lines", () => {
    const picked: Settings = { ...BASE, level: "metro", lines: ["M1", "M3"] };
    const search = searchFromSettings(picked);
    expect(search.lines).toBe("M1.M3");
    expect(settingsFromSearch(BASE, search)).toEqual(picked);
  });
});

describe("settings saved by an older version", () => {
  it("keep the one province they were about", () => {
    const { provinces: _, ...old } = BASE;
    expect(cleanSettings({ ...old, scope: "BG-16" }, BASE).provinces).toEqual(["BG-16"]);
    expect(cleanSettings({ ...old, scope: "country" }, BASE).provinces).toEqual([]);
  });
});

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

it("falls back to find when a level doesn't have the mode", () => {
  expect(settingsFromSearch(BASE, { level: "cities", mode: "route" }).mode).toBe("find");
  expect(cleanSettings({ level: "provinces", mode: "both" }, BASE).mode).toBe("find");
  expect(SettingsSchema.safeParse({ ...BASE, level: "plates", mode: "route" }).success).toBe(false);
  expect(SettingsSchema.safeParse({ ...BASE, mode: "route" }).success).toBe(true);
});
