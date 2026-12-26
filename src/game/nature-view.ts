import { mountainById, mountains, rivers } from "~/data/nature";
import { currentTarget } from "./engine";
import type { GameState } from "./state";
import { PLAIN_MAP } from "./transport-view";
import type { MapView } from "./view";
import { NO_POINTS, contextBox, flashOf, missBox, quizState, toldPlaces } from "./view-parts";

/** The rivers or the mountains, each in the colour of its answer. */
export function natureView(state: GameState, kind: "rivers" | "mountains"): MapView {
  const { phase, settings } = state;
  const inPlay = new Set(state.regionIds);
  const places = (kind === "rivers" ? rivers : mountains).map(({ id }) => ({
    id,
    state: phase === "setup" ? ("idle" as const) : quizState(state, id, inPlay),
  }));
  const target = currentTarget(state);
  // A river says where it is by its whole course; a mountain can be too small to see.
  const asked = target && settings.mode === "name" ? mountainById(target) : null;

  return {
    ...PLAIN_MAP,
    ...NO_POINTS,
    imagery: true,
    focus: missBox(state) ?? (asked ? contextBox([asked.box]) : null),
    flash: flashOf(state),
    network: {
      kind,
      places,
      labels: toldPlaces(state),
      asked: phase === "playing" ? target : null,
      picking: phase === "playing" && settings.mode === "find" && !state.revealing,
    },
  };
}
