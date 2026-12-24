import { type Region, regionById } from "~/data/regions";
import type { GameState } from "./state";
import { routeFit } from "./graph";
import type { MapView, RegionState } from "./view";
import { NO_POINTS, contextBox, flashOf, scopeBox } from "./view-parts";

/**
 * Route mode's colouring, for regions or stations: until the game ends only the two ends and the
 * guesses show, each guess by how direct it is; then the rest of one shortest path.
 */
export function routeStates(state: GameState, ids: string[], inPlay: Set<string>) {
  const states: Record<string, RegionState> = {};
  const route = state.route;
  if (!route) {
    return states;
  }

  const guessed = new Set(route.guesses);
  const solution = new Set(route.path);
  const done = state.phase === "done";

  for (const id of ids) {
    let idState: RegionState = done ? "idle" : "hidden";
    if (!inPlay.has(id)) {
      idState = "muted";
    } else if (id === route.start) {
      idState = "start";
    } else if (id === route.end) {
      idState = "end";
    } else if (guessed.has(id)) {
      idState = routeFit(route, id);
    } else if (done && solution.has(id)) {
      idState = "solution";
    }

    states[id] = idState;
  }

  return states;
}

/** Route mode on the regions map. */
export function routeView(state: GameState, all: Region[], inPlay: Set<string>): MapView {
  const route = state.route;
  const { settings, phase } = state;
  const interactive = settings.level === "municipalities" ? "municipalities" : "provinces";
  const base = { interactive, labelKind: "name", flash: flashOf(state) } as const;
  if (!route) {
    return {
      ...base,
      ...NO_POINTS,
      states: {},
      labels: [],
      forcedLabels: [],
      blank: false,
      focus: null,
    };
  }

  const states = routeStates(
    state,
    all.map((region) => region.id),
    inPlay,
  );
  const done = phase === "done";
  const ends = [route.start, route.end];
  const labels = done ? [...ends, ...route.guesses, ...route.path] : [...ends, ...route.guesses];
  let focus = scopeBox(settings.provinces);
  if (settings.level === "municipalities" && settings.provinces.length === 0) {
    const boxes = ends.map((id) => regionById(id)?.box).filter((box) => box !== undefined);
    focus = contextBox(boxes.map((box) => [box[0] - 40, box[1] - 40, box[2] + 40, box[3] + 40]));
  }

  return { ...base, ...NO_POINTS, states, labels, forcedLabels: ends, blank: !done, focus };
}
