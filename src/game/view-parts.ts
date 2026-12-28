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

export function quizState(state: GameState, id: string, inPlay: Set<string>): RegionState {
  if (!inPlay.has(id)) {
    return "muted";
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
