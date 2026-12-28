import { expect, test } from "vitest";
import { roadsFor, trainStationById, trainStations } from "./transport";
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
