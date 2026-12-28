import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { readStored, writeStored } from "./storage";

/** A stand-in for the browser's localStorage, which tests in Node don't have. */
function fakeStorage() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

const NumberSchema = z.number();

describe("storage", () => {
  let storage: ReturnType<typeof fakeStorage>;

  beforeEach(function useFakeStorage() {
    storage = fakeStorage();
    vi.stubGlobal("localStorage", storage);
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
    expect(JSON.parse(storage.getItem("bgq:best") ?? "")).toEqual({
      value: 4,
      createdAt: 1000,
      updatedAt: 5000,
    });
  });

  it("reads a value saved before entries had dates", () => {
    storage.setItem("bgq:lang", JSON.stringify("en"));

    expect(readStored("lang", z.enum(["bg", "en"]))).toBe("en");
  });

  it("returns null for a value that doesn't fit the schema, or isn't JSON", () => {
    writeStored("best", "three");
    storage.setItem("bgq:broken", "{");

    expect(readStored("best", NumberSchema)).toBeNull();
    expect(readStored("broken", NumberSchema)).toBeNull();
  });
});
