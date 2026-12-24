import { expect, test } from "vitest";
import { readPlayerName, readRoomCode } from "./protocol";

test("a code is read from Cyrillic look-alikes, small letters and whole links", () => {
  expect(readRoomCode("авске")).toBe("ABCKE");
  expect(readRoomCode(" 79-74n ")).toBe("7974N");
  expect(readRoomCode("https://example.com/room/GMSC7")).toBe("GMSC7");
  expect(readRoomCode("жд")).toBe("");
});

test("a name loses only what a name can't have", () => {
  expect(readPlayerName("Ana! 🎉")).toBe("Ana ");
  expect(readPlayerName("Мария-Елена О'Нийл")).toBe("Мария-Елена О'Нийл");
});
