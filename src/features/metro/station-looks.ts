import type { PathOptions } from "leaflet";
import type { RegionState } from "~/game/view";
import { PALETTE } from "~/ui/palette";

interface Look {
  options: PathOptions;
  radius: number;
  /** A CSS class on the dot, for the pulsing target. */
  className?: string;
}

function filled(fillColor: string, ring: string = PALETTE.stationRing): PathOptions {
  return { fillColor, color: ring, weight: 2, opacity: 1, fillOpacity: 1 };
}

const IDLE: Look = { options: filled(PALETTE.station), radius: 4.5 };

const LOOKS: Partial<Record<RegionState, Look>> = {
  idle: IDLE,
  hidden: { options: { opacity: 0, fillOpacity: 0 }, radius: IDLE.radius },
  // On a line that is not in play.
  muted: { options: filled(PALETTE.faint), radius: 3 },
  target: { options: filled(PALETTE.fair), radius: 7.5, className: "map-metro-target" },
  found: { options: filled(PALETTE.good), radius: 6 },
  missed: { options: filled(PALETTE.bad), radius: 6 },
  // After a miss: the right station, and the wrong one picked.
  revealed: { options: filled(PALETTE.good), radius: 8.5 },
  guess: { options: filled(PALETTE.bad), radius: 8.5 },
  known: { options: filled(PALETTE.good), radius: 6 },
  learning: { options: filled(PALETTE.fair), radius: 6 },
  weak: { options: filled(PALETTE.bad), radius: 6 },
  start: { options: filled(PALETTE.routeStart), radius: 8.5 },
  end: { options: filled(PALETTE.routeEnd), radius: 8.5 },
  onPath: { options: filled(PALETTE.good), radius: 6 },
  near: { options: filled(PALETTE.fair), radius: 6 },
  off: { options: filled(PALETTE.outline), radius: 6 },
  solution: { options: filled(PALETTE.stationRing, PALETTE.station), radius: 5.5 },
};

/**
 * How a station's dot looks in a state; states without their own look are drawn idle. The same
 * object each time: react-leaflet restyles a dot for a new one, and Leaflet places it again too.
 */
export function lookOf(state: RegionState): Look {
  return LOOKS[state] ?? IDLE;
}
