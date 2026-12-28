import { cities, cityById, cityRadiusKm, citiesFor, kmToMapUnits } from "~/data/cities";
import { currentTarget, isPinning } from "./engine";
import type { GameState } from "./state";
import type { MapPoint, MapView } from "./view";
import { NO_POINTS, contextBox } from "./view-parts";

/** Cities: the province map as a backdrop, with dots for the cities answered so far. */
export function cityView(state: GameState): MapView {
  const base: Omit<MapView, keyof typeof NO_POINTS> = {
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
  const imagery = isPinning(state);
  const points: MapPoint[] = [];
  if (state.townsShown) {
    // All of them, whatever sizes are in play: which one it is stays the question.
    const others = cities.filter((city) => !state.results[city.id]);
    points.push(
      ...others.map(({ id, point }) => ({ id, point, kind: "city", labelOf: null }) as const),
    );
  }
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
  const pinning = imagery && !state.revealing;
  return {
    ...base,
    focus,
    points,
    line,
    area,
    imagery,
    pinning,
    pickable: [],
    plates: {},
    people: {},
    network: null,
  };
}
