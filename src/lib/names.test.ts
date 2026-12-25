import { describe, expect, test } from "vitest";
import { stations } from "~/data/metro";
import { municipalities } from "~/data/regions";
import { matchRegions } from "./names";

function idsFor(text: string) {
  return matchRegions(text, stations).map((s) => s.id);
}

describe("station names", () => {
  test.each([
    ["Mladost 1", "metro-mladost-1"],
    ["Mladost 3", "metro-mladost-3"],
    ["Младост 3", "metro-mladost-3"],
    ["Serdika 2", "metro-serdika-ii"],
    ["ndk 2", "metro-ndk-ii"],
    ["НДК две", "metro-ndk-ii"],
    ["ndk two", "metro-ndk-ii"],
    ["НДК-втора", "metro-ndk-ii"],
    ["Младост три", "metro-mladost-3"],
    ["mladost edno", "metro-mladost-1"],
    ["Цар Борис трети", "metro-krasno-selo"],
    ["Овча купел две", "metro-ovcha-kupel-ii"],
    ["NDK", "metro-national-palace-of-culture"],
    ["Tsar Boris III", "metro-krasno-selo"],
    ["balan", "metro-akademik-aleksandar-teodorov-balan"],
    ["letishte", "metro-sofia-airport"],
  ])("%s names %s first", (text, id) => {
    expect(idsFor(text)[0]).toBe(id);
  });

  test("a number keeps two stations apart", () => {
    expect(idsFor("Mladost 1")).not.toContain("metro-mladost-3");
    expect(idsFor("Serdika 2")).not.toContain("metro-serdika");
  });

  test("a number word that begins a name stays part of it", () => {
    for (const name of ["Две могили", "Dve mogili", "dvemogili"]) {
      expect(matchRegions(name, municipalities).map((m) => m.nameBg)).toEqual(["Две могили"]);
    }
  });

  test("an unknown name matches nothing", () => {
    expect(idsFor("Paris")).toEqual([]);
  });
});
