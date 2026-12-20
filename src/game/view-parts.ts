import { regionById } from "~/data/regions";
import { currentTarget } from "./engine";
import type { GameState } from "./state";
import type { Box, MapView, RegionState } from "./view";

/** Smallest box the camera zooms to, in map units, so tiny regions keep some context. */
const MIN_FOCUS = { width: 380, height: 250 };

export function contextBox(boxes: Box[]): Box {
  const x0 = Math.min(...boxes.map((b) => b[0]));
  const y0 = Math.min(...boxes.map((b) => b[1]));
  const x1 = Math.max(...boxes.map((b) => b[2]));
  const y1 = Math.max(...boxes.map((b) => b[3]));
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const width = Math.max(x1 - x0, MIN_FOCUS.width);
  const height = Math.max(y1 - y0, MIN_FOCUS.height);

  return [cx - width / 2, cy - height / 2, cx + width / 2, cy + height / 2];
}

export function scopeBox(scope: string | null): Box | null {
  const province = scope ? regionById(scope) : null;
  return province ? province.box : null;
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

export const NO_POINTS: Pick<MapView, "points" | "line" | "area" | "pinning" | "plates"> = {
  points: [],
  line: null,
  area: null,
  pinning: false,
  plates: {},
};
