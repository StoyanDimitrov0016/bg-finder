import { describe, expect, it } from "vitest";
import { curved, junctionsOf } from "./curves";

/** Two squares side by side, with a corner in the middle of the border they share. */
const LEFT = "M0 0L10 0L12 5L10 10L0 10Z";
const RIGHT = "M10 0L20 0L20 10L10 10L12 5Z";

describe("curves", () => {
  const junctions = junctionsOf([LEFT, RIGHT]);

  it("finds where three borders meet", () => {
    expect([...junctions].toSorted()).toEqual(["10 0", "10 10"]);
  });

  it("gives both neighbours the same curve between two junctions", () => {
    expect(curved(LEFT, junctions)).toContain("L10 0Q12 5 10 10");
    expect(curved(RIGHT, junctions)).toContain("L10 10Q12 5 10 0");
  });

  it("passes halfway between the other corners", () => {
    expect(curved(LEFT, junctions)).toBe("M0 5Q0 0 10 0L10 0Q12 5 10 10L10 10Q0 10 0 5Z");
  });
});
