import { describe, expect, it } from "vitest";
import { EmptyDataError, MissingRegionError } from "~/data/data.errors";
import { AppError, MissingProviderError, describeError } from "./app-error";

describe("describeError", () => {
  it("shows a domain error's code and description in the asked language", () => {
    const error = new MissingRegionError("BG-02");
    expect(error).toBeInstanceOf(AppError);
    expect(error.name).toBe("MissingRegionError");
    expect(describeError(error, "en")).toEqual({
      code: "DATA_REGION_MISSING",
      description: "The map of Bulgaria didn't load completely.",
      message: "The map data has no region BG-02",
    });
    expect(describeError(new EmptyDataError("x"), "bg").description).toBe(
      "Част от данните на играта липсва.",
    );
  });

  it("names the hook and provider for a missing provider", () => {
    expect(describeError(new MissingProviderError("useGame", "GameProvider"), "en").message).toBe(
      "useGame needs a GameProvider above it",
    );
  });

  it("falls back to the bare message for anything else", () => {
    expect(describeError(new TypeError("boom"), "en")).toEqual({
      code: null,
      description: null,
      message: "boom",
    });
    expect(describeError("text", "bg").message).toBe("text");
  });
});
