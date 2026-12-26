import { placeById } from "~/data/places";
import { regionById } from "~/data/regions";
import { currentTarget } from "./engine";
import type { GameState } from "./state";
import type { Box, MapView, RegionState } from "./view";

/** Smallest box the camera zooms to, in map units, so tiny regions keep some context. */
const MIN_FOCUS = { width: 380, height: 250 };

function unionBox(boxes: Box[]): Box {
  return [
    Math.min(...boxes.map((b) => b[0])),
    Math.min(...boxes.map((b) => b[1])),
    Math.max(...boxes.map((b) => b[2])),
    Math.max(...boxes.map((b) => b[3])),
  ];
}

export function contextBox(boxes: Box[]): Box {
  const [x0, y0, x1, y1] = unionBox(boxes);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const width = Math.max(x1 - x0, MIN_FOCUS.width);
  const height = Math.max(y1 - y0, MIN_FOCUS.height);

  return [cx - width / 2, cy - height / 2, cx + width / 2, cy + height / 2];
}

/** The box around the chosen provinces; null (the whole country) when none are. */
export function scopeBox(provinceIds: string[]): Box | null {
  const boxes = provinceIds.map((id) => regionById(id)?.box).filter((box) => box !== undefined);
  return boxes.length > 0 ? unionBox(boxes) : null;
}

function boxOf(id: string): Box | null {
  const place = placeById(id);
  if (place && "box" in place) {
    return place.box;
  }

  return place && "point" in place ? [...place.point, ...place.point] : null;
}

/** The wrong place picked for this question, when the map has it. */
function guessOf({ guess, regionIds }: GameState) {
  return guess && regionIds.includes(guess) ? guess : null;
}

/** What a shown answer is about: the wrong place picked, if any, and the right one. */
export function missedPlaces(state: GameState): string[] {
  const places = state.revealing ? [guessOf(state), currentTarget(state)] : [];
  return places.filter((id) => id !== null);
}

/** Where the camera shows both, so that a miss is easy to see from any zoom. */
export function missBox(state: GameState): Box | null {
  const boxes = missedPlaces(state)
    .map(boxOf)
    .filter((box) => box !== null);
  return boxes.length > 0 ? contextBox(boxes) : null;
}

/** The places named on the map, the latest last: those answered, and the one just missed. */
export function toldPlaces(state: GameState): string[] {
  const latest = state.revealing ? missedPlaces(state) : [guessOf(state)];
  const answered = Object.keys(state.results).filter((id) => !latest.includes(id));
  return [...answered, ...latest].filter((id) => id !== null);
}

export function quizState(state: GameState, id: string, inPlay: Set<string>): RegionState {
  if (!inPlay.has(id)) {
    return "muted";
  }

  if (id === state.guess) {
    return "guess";
  }

  if (state.revealing && currentTarget(state) === id) {
    return "revealed";
  }

  const result = state.results[id];
  if (result) {
    return result.correct ? "found" : "missed";
  }

  return currentTarget(state) === id && state.settings.mode === "name" ? "target" : "idle";
}

export function flashOf(state: GameState): MapView["flash"] {
  const feedback = state.feedback;
  const kind = (["right", "wrong", "reveal"] as const).find((k) => k === feedback?.kind);
  if (!feedback?.regionId || !kind) {
    return null;
  }

  return { regionId: feedback.regionId, kind, nonce: feedback.nonce };
}

export const NO_POINTS: Pick<
  MapView,
  "points" | "pickable" | "line" | "area" | "imagery" | "pinning" | "plates" | "people" | "network"
> = {
  points: [],
  pickable: [],
  line: null,
  area: null,
  imagery: false,
  pinning: false,
  plates: {},
  people: {},
  network: null,
};
