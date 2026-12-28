import { expect, test } from "vitest";
import { distancesFrom } from "~/game/graph";
import { RAIL_LINES } from "./rail-lines";
import { roadsFor, trainStationById, trainStations, trainStationsFor } from "./transport";
import { roadLine, tracks } from "./transport-paths";

test("a train reaches every station from any other", () => {
  const reached = new Set(["rail-sofia"]);
  for (const id of reached) {
    for (const next of trainStationById(id)?.neighbors ?? []) {
      reached.add(next);
    }
  }

  expect(reached.size).toBe(trainStations.length);
});

test("every road and every stretch between neighbours has its line on the map", () => {
  expect(roadsFor([]).filter(({ id }) => !roadLine(id))).toEqual([]);

  const drawn = tracks.map(({ ends }) => ends.toSorted().join()).toSorted();
  const linked = trainStations.flatMap(({ id, neighbors }) => {
    return neighbors.filter((next) => id < next).map((next) => [id, next].join());
  });
  expect(drawn).toEqual(linked.toSorted());
});

test("every motorway is in, however little of it is open", () => {
  expect(roadsFor(["motorway"]).map(({ ref }) => ref)).toEqual([
    "A1",
    "A2",
    "A3",
    "A4",
    "A5",
    "A6",
  ]);
});

test("every station is on a main line, and each line can be travelled by itself", () => {
  expect(trainStations.filter(({ lines }) => lines.length === 0)).toEqual([]);

  for (const line of RAIL_LINES) {
    const ids = trainStationsFor([line]).map(({ id }) => id);
    expect([line, distancesFrom(ids[0] ?? "", new Set(ids)).size]).toEqual([line, ids.length]);
  }
});
