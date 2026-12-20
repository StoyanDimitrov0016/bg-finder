import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { readStored, removeStored, storedEntries, writeStored } from "./storage";

/** A stand-in for the browser's localStorage, which tests in Node don't have. */
function fakeStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
    keys: () => [...items.keys()],
  };
}

const NumberSchema = z.number();

describe("storage", () => {
  let storage: ReturnType<typeof fakeStorage>;

  beforeEach(function useFakeStorage() {
    storage = fakeStorage();
    // Object.keys(localStorage) lists the keys, as the real one does.
    vi.stubGlobal(
      "localStorage",
      new Proxy(storage, {
        ownKeys: () => storage.keys(),
        getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }),
      }),
    );
  });

  afterEach(function restoreStorage() {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("keeps the first save's date and moves the update's", () => {
    vi.useFakeTimers({ now: 1000 });
    writeStored("best", 3);
    vi.setSystemTime(5000);
    writeStored("best", 4);

    expect(readStored("best", NumberSchema)).toBe(4);
    expect(storedEntries()).toEqual([{ key: "best", createdAt: 1000, updatedAt: 5000 }]);
  });

  it("reads a value saved before entries had dates, without dates", () => {
    storage.setItem("bgq:lang", JSON.stringify("en"));

    expect(readStored("lang", z.enum(["bg", "en"]))).toBe("en");
    expect(storedEntries()).toEqual([{ key: "lang", createdAt: null, updatedAt: null }]);
  });

  it("returns null for a value that doesn't fit the schema, or isn't JSON", () => {
    writeStored("best", "three");
    storage.setItem("bgq:broken", "{");

    expect(readStored("best", NumberSchema)).toBeNull();
    expect(readStored("broken", NumberSchema)).toBeNull();
  });

  it("lists only the game's own keys, and forgets one on request", () => {
    storage.setItem("other-app", "1");
    writeStored("settings", {});
    removeStored("settings");

    expect(storedEntries()).toEqual([]);
  });
});
