import type { RegionState } from "~/game/view";
import { PALETTE } from "~/ui/palette";

interface Look {
  fill: string;
  radius: number;
  /** A CSS class on the dot, for the pulsing target. */
  className?: string;
}

const IDLE: Look = { fill: PALETTE.slate200, radius: 4.5 };

const LOOKS: Partial<Record<RegionState, Look>> = {
  idle: IDLE,
  // On a line that is not in play.
  muted: { fill: PALETTE.slate700, radius: 3 },
  target: { fill: PALETTE.amber400, radius: 7.5, className: "map-metro-target" },
  found: { fill: PALETTE.emerald400, radius: 6 },
  missed: { fill: PALETTE.rose400, radius: 6 },
  known: { fill: PALETTE.emerald400, radius: 6 },
  learning: { fill: PALETTE.amber400, radius: 6 },
  weak: { fill: PALETTE.rose400, radius: 6 },
  start: { fill: PALETTE.routeStart, radius: 8.5 },
  end: { fill: PALETTE.routeEnd, radius: 8.5 },
  onPath: { fill: PALETTE.emerald400, radius: 6 },
  near: { fill: PALETTE.amber400, radius: 6 },
  off: { fill: PALETTE.slate400, radius: 6 },
  solution: { fill: PALETTE.ink, radius: 5.5 },
};

/** How a station's dot looks in a state; states without their own look are drawn idle. */
export function lookOf(state: RegionState): Look {
  return LOOKS[state] ?? IDLE;
}
