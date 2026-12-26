import { provinces } from "~/data/regions";
import { railEnds, roadsFor, trainStationById, trainStationsFor } from "~/data/transport";
import { currentTarget } from "./engine";
import { routeStates } from "./route-view";
import type { GameState } from "./state";
import type { MapPoint, MapView, RegionState } from "./view";
import {
  NO_POINTS,
  contextBox,
  flashOf,
  missBox,
  missedPlaces,
  quizState,
  toldPlaces,
} from "./view-parts";

/** The country as a quiet ground under its roads or railways. */
export const PLAIN_MAP: Omit<MapView, keyof typeof NO_POINTS> = {
  interactive: "provinces",
  states: Object.fromEntries(provinces.map(({ id }) => [id, "ground"] as const)),
  labels: [],
  forcedLabels: [],
  labelKind: "name",
  blank: false,
  focus: null,
  flash: null,
};

/** The roads in play, each in the colour of its answer. */
export function roadsView(state: GameState): MapView {
  const { phase, settings } = state;
  const inPlay = new Set(state.regionIds);
  const chosen = new Set(roadsFor(settings.roads).map(({ id }) => id));
  const menu = phase === "setup";
  // The menu shows the kinds left out as well: a click there adds them.
  const roads = roadsFor(menu ? [] : settings.roads).map(({ id }) => {
    const choice = chosen.has(id) ? ("idle" as const) : ("muted" as const);
    return { id, state: menu ? choice : quizState(state, id, inPlay) };
  });

  return {
    ...PLAIN_MAP,
    ...NO_POINTS,
    focus: missBox(state),
    flash: flashOf(state),
    network: {
      kind: "roads",
      roads,
      labels: toldPlaces(state),
      asked: phase === "playing" ? currentTarget(state) : null,
      picking: menu || (phase === "playing" && settings.mode === "find" && !state.revealing),
    },
  };
}

/** A station's dot: the ones not answered yet all look the same. */
function dotOf(state: RegionState): MapPoint["kind"] {
  switch (state) {
    case "target": {
      return "answer";
    }
    case "found":
    case "missed":
    case "revealed":
    case "guess":
    case "start":
    case "end":
    case "onPath":
    case "near":
    case "off":
    case "solution": {
      return state;
    }
    default: {
      return "city";
    }
  }
}

/** The railway, with every station's dot on it. */
export function trainsView(state: GameState): MapView {
  const { phase, settings, route } = state;
  const menu = phase === "setup";
  // The menu's choice changes before any game is dealt with it.
  const stations = trainStationsFor(settings.railways);
  const ids = stations.map(({ id }) => id);
  const inPlay = new Set(state.regionIds);
  const target = currentTarget(state);

  let states: Record<string, RegionState> = {};
  // The menu names the ends of the lines picked.
  let labels = menu ? settings.railways.flatMap(railEnds) : toldPlaces(state);
  let travelled: string[] = [];
  if (route) {
    states = routeStates(state, ids, inPlay);
    travelled = [route.start, route.end, ...route.guesses];
    labels = phase === "done" ? [...travelled, ...route.path] : travelled;
  } else if (!menu) {
    states = Object.fromEntries(ids.map((id) => [id, quizState(state, id, inPlay)]));
  }

  const named = new Set(labels);
  const points = stations.map(({ id, point }): MapPoint => {
    return { id, point, kind: dotOf(states[id] ?? "idle"), labelOf: named.has(id) ? id : null };
  });

  const asked = target && settings.mode === "name" ? trainStationById(target) : null;
  const some = !menu && settings.railways.length > 0;
  const framed = asked ? [asked] : some && stations;
  const asking = [state.revealing ? null : target].filter((id) => id !== null);
  const scope = framed ? contextBox(framed.map(({ point: [x, y] }) => [x, y, x, y])) : null;
  const picking = target !== null && settings.mode === "find" && !state.revealing;
  return {
    ...PLAIN_MAP,
    ...NO_POINTS,
    forcedLabels: route ? [route.start, route.end] : [...asking, ...missedPlaces(state)],
    focus: missBox(state) ?? scope,
    points,
    pickable: picking ? ids : [],
    network: {
      kind: "railways",
      travelled,
      stations: ids,
      picked: menu ? settings.railways : null,
    },
  };
}
