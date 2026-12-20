import { describe, expect, test } from "vitest";
import { stationById, stations } from "~/data/metro";
import { connects, pickRoute, shortestPath } from "./graph";

const allStations = new Set(stations.map((s) => s.id));

describe("metro routes", () => {
  test("change lines at a transfer, through stations that really are neighbours", () => {
    const path = shortestPath("metro-krasno-selo", "metro-central-railway", allStations);
    expect(path[0]).toBe("metro-krasno-selo");
    expect(path.at(-1)).toBe("metro-central-railway");
    // M3 to M2 at NDK II and NDK, the two stations of one transfer.
    expect(path).toContain("metro-ndk-ii");
    expect(path).toContain("metro-national-palace-of-culture");
    for (const [i, id] of path.slice(1).entries()) {
      expect(stationById(path[i] ?? "")?.neighbors).toContain(id);
    }
  });

  test("are picked between the hop counts asked for", () => {
    let seed = 0.1;
    const random = () => {
      seed = (seed * 9301 + 0.49297) % 1;
      return seed;
    };
    for (let i = 0; i < 20; i++) {
      const picked = pickRoute({ pool: [...allStations], hops: [5, 12], random });
      const hops = (picked?.path.length ?? 0) - 1;
      expect(hops).toBeGreaterThanOrEqual(5);
      expect(hops).toBeLessThanOrEqual(12);
    }
  });

  test("connect only once every station between the ends is named", () => {
    const path = shortestPath("metro-serdika", "metro-konstantin-velichkov", allStations);
    const between = path.slice(1, -1);
    expect(connects("metro-serdika", "metro-konstantin-velichkov", new Set())).toBe(false);
    expect(connects("metro-serdika", "metro-konstantin-velichkov", new Set(between))).toBe(true);
  });
});
