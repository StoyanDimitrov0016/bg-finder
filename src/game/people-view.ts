import { cities } from "~/data/cities";
import { populationOf } from "~/data/places";
import { provinces, regionById, regionsFor } from "~/data/regions";
import { comparedWith, currentTarget } from "./engine";
import { shadeOf } from "./people";
import type { GameState } from "./state";
import type { MapPoint, MapView, RegionState } from "./view";
import { NO_POINTS, contextBox, scopeBox } from "./view-parts";

/** The places whose number the player has seen: all of them, once the game is over. */
function knownPeople(state: GameState) {
  const answered = Object.keys(state.results);
  const seen = state.anchor ? [state.anchor, ...answered] : answered;
  const known = state.phase === "done" ? state.regionIds : seen;
  return Object.fromEntries(known.map((id) => [id, populationOf(id)]));
}

/** Games about people: a plain map that takes on each place's shade as its number is told. */
export function peopleView(state: GameState): MapView {
  const { settings } = state;
  const target = currentTarget(state);
  const reference = target ? comparedWith(state) : null;
  const asked = [reference, target].filter((id) => id !== null);
  const people = knownPeople(state);
  const base: Omit<MapView, keyof typeof NO_POINTS | "states"> = {
    interactive: settings.level === "municipalities" ? "municipalities" : "provinces",
    labels: [...asked, ...(state.anchor ? [state.anchor] : []), ...Object.keys(state.results)],
    forcedLabels: asked,
    labelKind: "people",
    blank: false,
    focus: null,
    flash: null,
  };

  if (settings.level === "cities") {
    const states = Object.fromEntries(provinces.map(({ id }) => [id, "plain"] as const));
    const pickable = settings.mode === "compare" && !state.revealing ? asked : [];
    return { ...base, ...NO_POINTS, states, points: cityPoints(state, people), pickable, people };
  }

  const level = settings.level === "municipalities" ? "municipalities" : "provinces";
  const inPlay = new Set(state.regionIds);
  const states: Record<string, RegionState> = {};
  for (const { id } of regionsFor(level, [])) {
    const count = people[id];
    states[id] = inPlay.has(id) ? "plain" : "muted";
    if (count) {
      states[id] = `people-${shadeOf(level, count)}`;
    } else if (id === target) {
      states[id] = "target";
    }
  }

  // Municipalities are small: the camera goes to the ones in question.
  const boxes = asked.map((id) => regionById(id)?.box).filter((box) => box !== undefined);
  const near = level === "municipalities" && boxes.length > 0;
  const focus = near ? contextBox(boxes) : scopeBox(settings.provinces);
  return {
    ...base,
    ...NO_POINTS,
    states,
    people,
    focus: level === "municipalities" ? focus : null,
  };
}

function cityPoints(state: GameState, people: Record<string, number>): MapPoint[] {
  const target = currentTarget(state);
  const done = state.phase === "done";
  const inPlay = new Set(state.regionIds);
  const named = new Set([state.anchor, target, ...Object.keys(state.results)]);
  return cities
    .filter((city) => inPlay.has(city.id))
    .map(({ id, point }) => {
      let kind: MapPoint["kind"] = people[id] ? "people" : "city";
      if (id === target && !state.revealing) {
        kind = "answer";
      }

      return { id, point, kind, labelOf: done || named.has(id) ? id : null };
    });
}
