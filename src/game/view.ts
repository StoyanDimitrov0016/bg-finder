import { type Plate, plateFor } from "~/data/plates";
import { regionById, regionsFor } from "~/data/regions";
import type { RailLine } from "~/data/rail-lines";
import { cityView } from "./city-view";
import { currentTarget } from "./engine";
import type { GameState, Point } from "./state";
import { asksPeople } from "./modes";
import { natureView } from "./nature-view";
import { peopleView } from "./people-view";
import { routeView } from "./route-view";
import { roadsView, trainsView } from "./transport-view";
import {
  NO_POINTS,
  contextBox,
  flashOf,
  missBox,
  missedPlaces,
  quizState,
  scopeBox,
  toldPlaces,
} from "./view-parts";

export type RegionState =
  | "idle"
  | "muted"
  | "selected"
  | "target"
  | "found"
  | "missed"
  // After a miss: the right place, and the wrong one picked.
  | "revealed"
  | "guess"
  // The progress map: what the player knows.
  | "known"
  | "learning"
  | "weak"
  // The map of people: not known yet, then the shade of how many live there.
  | "plain"
  | "ground"
  | `people-${number}`
  // Route mode:
  | "hidden"
  | "start"
  | "end"
  | "onPath"
  | "near"
  | "off"
  | "solution";

export type Box = [number, number, number, number];

/** What lies over the country, when the level is about it. */
export type MapNetwork =
  | {
      kind: "roads";
      /** Those in play: the others aren't drawn. */
      roads: Array<{ id: string; state: RegionState }>;
      /** Roads with their sign on them. */
      labels: string[];
      /** Where roads share a stretch, a click there means this one. */
      asked: string | null;
      /** A click on a road is an answer. */
      picking: boolean;
    }
  | {
      kind: "railways";
      /** Stations whose tracks between them stand out: a route's, as far as it is known. */
      travelled: string[];
      /** The stations in play: a track between any others is faint. */
      stations: string[];
      /** In the menu: the lines picked so far. A click on a line picks it too. */
      picked: RailLine[] | null;
    }
  | {
      kind: "rivers" | "mountains";
      places: Array<{ id: string; state: RegionState }>;
      /** Those with their name on them. */
      labels: string[];
      /** Where two meet, a click there means this one. */
      asked: string | null;
      /** A click on one is an answer. */
      picking: boolean;
    };

/** A dot on the map: a city, a station, or the player's pin. */
export interface MapPoint {
  id: string;
  point: Point;
  /** "people" is as large as the number of people in it. */
  kind:
    | "city"
    | "found"
    | "learning"
    | "missed"
    | "answer"
    | "revealed"
    | "guess"
    | "pin"
    | "people"
    // A route's stations:
    | "start"
    | "end"
    | "onPath"
    | "near"
    | "off"
    | "solution";
  /** The place whose name is written beside the dot, if any. */
  labelOf: string | null;
}

export interface MapView {
  /** Which layer takes clicks and hovers. */
  interactive: "provinces" | "municipalities";
  states: Record<string, RegionState>;
  /** Regions whose name is written on the map. */
  labels: string[];
  /** Written even where the name does not fit (the answer after a miss, a route's ends). */
  forcedLabels: string[];
  /** Write plate codes instead of names, or how many people live there under them. */
  labelKind: "name" | "plate" | "people";
  /** Hide every inner border (route mode, while playing). */
  blank: boolean;
  /** What the camera should frame; null shows the whole country. */
  focus: Box | null;
  /** A region that just got feedback, and which flash to play on it. */
  flash: { regionId: string; kind: "right" | "wrong" | "reveal"; nonce: number } | null;
  points: MapPoint[];
  /** The points that can be picked as an answer. */
  pickable: string[];
  /** From the player's pin to the city, once a pinned round is answered. */
  line: [Point, Point] | null;
  /** The answered city's rough extent, in map units. */
  area: { point: Point; radius: number } | null;
  /** The country from space under the borders, to aim a pin by. */
  imagery: boolean;
  /** Clicks drop a pin instead of choosing a region. */
  pinning: boolean;
  /** Plates rounds: the plate each answered province was asked with, drawn in its place. */
  plates: Record<string, Plate>;
  /** How many people live in a place, where the game has told: written under its name. */
  people: Record<string, number>;
  network: MapNetwork | null;
}

function setupView(state: GameState): MapView {
  const { settings } = state;
  const states: Record<string, RegionState> = {};
  if (settings.level === "municipalities") {
    for (const id of settings.provinces) {
      states[id] = "selected";
    }
  }

  return {
    interactive: "provinces",
    states,
    labels: [],
    forcedLabels: [],
    labelKind: settings.level === "plates" ? "plate" : "name",
    blank: false,
    // Always the whole country: any number of provinces can be picked on it.
    focus: null,
    flash: null,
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
}

export function mapView(state: GameState): MapView {
  const { settings } = state;
  if (asksPeople(settings.mode) && state.phase !== "setup") {
    return peopleView(state);
  }

  if (settings.level === "cities") {
    return cityView(state);
  }

  if (settings.level === "roads") {
    return roadsView(state);
  }

  if (settings.level === "trains") {
    return trainsView(state);
  }

  if (settings.level === "rivers" || settings.level === "mountains") {
    return natureView(state, settings.level);
  }

  if (state.phase === "setup") {
    return setupView(state);
  }

  const inPlay = new Set(state.regionIds);
  const all = regionsFor(settings.level, []);
  if (settings.mode === "route") {
    return routeView(state, all, inPlay);
  }

  const states: Record<string, RegionState> = {};
  for (const region of all) {
    states[region.id] = quizState(state, region.id, inPlay);
  }

  const target = currentTarget(state);
  let focus = settings.level === "municipalities" ? scopeBox(settings.provinces) : null;
  const targetRegion = target ? regionById(target) : null;
  if (targetRegion && settings.mode === "name" && settings.level === "municipalities") {
    focus = contextBox([targetRegion.box]);
  }

  return {
    interactive: settings.level === "municipalities" ? "municipalities" : "provinces",
    states,
    labels: toldPlaces(state),
    forcedLabels: missedPlaces(state),
    labelKind: settings.level === "plates" ? "plate" : "name",
    blank: false,
    focus: missBox(state) ?? focus,
    flash: flashOf(state),
    ...NO_POINTS,
    plates: answeredPlates(state),
  };
}

/** The plate each answered round showed; the same seed rebuilds exactly the same plate. */
function answeredPlates(state: GameState): Record<string, Plate> {
  const { level, mode } = state.settings;
  if (level !== "plates" || (mode !== "find" && mode !== "name")) {
    return {};
  }

  const plates: Record<string, Plate> = {};
  // Each plate was dealt from the seed plus its place in the queue.
  for (const [index, id] of state.queue.entries()) {
    if (state.results[id]) {
      plates[id] = plateFor(id, state.seed + index);
    }
  }

  return plates;
}
