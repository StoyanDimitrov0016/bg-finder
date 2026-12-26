import { expect, test } from "vitest";
import { gameReducer } from "./reducer";
import { type Settings, initialState } from "./state";
import { mapView } from "./view";

const SETTINGS: Settings = {
  level: "rivers",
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

test("after a miss the camera frames the river asked for and the one picked", () => {
  const queue = ["river-maritsa", "river-iskar"];
  let state = gameReducer(initialState(SETTINGS), {
    type: "started",
    game: {
      settings: SETTINGS,
      kind: "free",
      menu: null,
      countdown: false,
      resume: null,
      regionIds: queue,
      queue,
      anchor: null,
      route: null,
      seed: 1,
      now: 0,
      previousBest: null,
    },
  });
  expect(mapView(state).focus).toBeNull();

  for (const now of [100, 200, 300]) {
    state = gameReducer(state, { type: "regionClicked", regionId: "river-iskar", now });
  }

  const { focus, network } = mapView(state);
  const states = network?.kind === "rivers" ? network.places : [];
  expect(states).toContainEqual({ id: "river-maritsa", state: "revealed" });
  expect(states).toContainEqual({ id: "river-iskar", state: "guess" });
  expect(focus).not.toBeNull();

  const next = gameReducer(state, { type: "ticked", now: 60_000 });
  expect(mapView(next).focus).toBeNull();
  expect(next.guess).toBeNull();
});
