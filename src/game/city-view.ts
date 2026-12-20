import { cityById, cityRadiusKm, citiesFor, kmToMapUnits } from "~/data/cities";
import { currentTarget } from "./engine";
import type { GameState } from "./state";
import type { MapPoint, MapView } from "./view";
import { NO_POINTS, contextBox } from "./view-parts";

/** Cities: the province map as a backdrop, with dots for the cities answered so far. */
export function cityView(state: GameState): MapView {
  const base: Omit<MapView, "points" | "line" | "area" | "pinning" | "plates"> = {
    interactive: "provinces",
    states: {},
    labels: [],
    forcedLabels: [],
    labelKind: "name",
    blank: false,
    focus: null,
    flash: null,
  };
  const { phase, settings } = state;

  if (phase === "setup") {
    const points = citiesFor(settings.minPopulation).map((city): MapPoint => {
      return { id: city.id, point: city.point, kind: "city", labelOf: null };
    });
    return { ...base, ...NO_POINTS, points };
  }

  const target = currentTarget(state);
  const points: MapPoint[] = [];
  for (const [id, result] of Object.entries(state.results)) {
    const city = cityById(id);
    if (city) {
      let kind: MapPoint["kind"] = result.correct ? "found" : "missed";
      if (id === target) {
        kind = "answer";
      }
      points.push({ id, point: city.point, kind, labelOf: id });
    }
  }

  const targetCity = target ? cityById(target) : null;
  if (state.revealing && targetCity && !state.results[targetCity.id]) {
    points.push({
      id: targetCity.id,
      point: targetCity.point,
      kind: "answer",
      labelOf: targetCity.id,
    });
  }

  let line: MapView["line"] = null;
  let area: MapView["area"] = null;
  if (state.revealing && targetCity) {
    area = { point: targetCity.point, radius: kmToMapUnits(cityRadiusKm(targetCity)) };
  }
  if (state.pin && phase === "playing") {
    points.push({ id: "pin", point: state.pin, kind: "pin", labelOf: null });
    if (state.revealing && targetCity) {
      line = [state.pin, targetCity.point];
    }
  }

  // Once answered, the camera frames the pin and the city, so the miss is easy to see.
  const focus = line
    ? contextBox([
        [...line[0], ...line[0]],
        [...line[1], ...line[1]],
      ])
    : null;
  const pinning = phase === "playing" && (settings.mode === "find" || settings.mode === "both");
  const pinningNow = pinning && !state.revealing;
  return { ...base, focus, points, line, area, pinning: pinningNow, plates: {} };
}
