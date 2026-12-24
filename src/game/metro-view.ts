import { type MetroLine, lines, stations, stationsFor } from "~/data/metro";
import { currentTarget } from "./engine";
import type { GameState } from "./state";
import { routeStates } from "./route-view";
import type { MapView, RegionState } from "./view";
import { flashOf, quizState } from "./view-parts";

/** What the metro map shows: each station's state, which names are written, and what clicks do. */
export interface MetroView {
  states: Record<string, RegionState>;
  /** The lines in play; the others are drawn faint. */
  lines: MetroLine[];
  /** Stations whose name is written beside them. */
  labels: string[];
  flash: MapView["flash"];
  /** Every other name shows on hover, or on a tap. */
  hoverNames: boolean;
  /** Clicks choose the station nearest to them ("find" rounds). */
  picking: boolean;
  /** Changes when a new game starts, so the camera frames the network again. */
  frameKey: string;
  /** "Name" rounds: the asked station, which the camera moves in on. */
  focus: string | null;
}

export function metroView(state: GameState): MetroView {
  const { phase, settings } = state;
  const ids = stations.map((station) => station.id);
  const inPlay = new Set(state.regionIds);
  const chosen = settings.lines;
  const base = {
    lines: chosen.length > 0 ? chosen : lines.map((line) => line.id),
    flash: flashOf(state),
    hoverNames: false,
    frameKey: `${phase === "setup"}:${state.seed}`,
    focus: settings.mode === "name" ? currentTarget(state) : null,
  };

  if (phase === "setup") {
    const played = new Set(stationsFor(chosen).map((station) => station.id));
    const muted = ids.filter((id) => !played.has(id)).map((id) => [id, "muted"] as const);
    return { ...base, states: Object.fromEntries(muted), labels: [], picking: false };
  }

  if (settings.mode === "route" && state.route) {
    const { start, end, guesses, path } = state.route;
    const ends = [start, end];
    const labels = phase === "done" ? [...ends, ...guesses, ...path] : [...ends, ...guesses];
    return { ...base, states: routeStates(state, ids, inPlay), labels, picking: false };
  }

  const states: Record<string, RegionState> = {};
  for (const id of ids) {
    states[id] = quizState(state, id, inPlay);
  }

  const target = currentTarget(state);
  const labels = Object.keys(state.results);
  // After a miss the answer is written too; in "name" rounds the asked station stays unnamed.
  if (state.revealing && target && !labels.includes(target)) {
    labels.push(target);
  }

  const picking = phase === "playing" && settings.mode === "find" && !state.revealing;
  return { ...base, states, labels, picking };
}
