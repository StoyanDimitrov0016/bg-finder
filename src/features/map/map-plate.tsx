import type { Plate } from "~/data/plates";
import { LicensePlate, PLATE_VIEW } from "~/features/plates/license-plate";
import type { RegionState } from "~/game/view";

/** On-screen width of a plate drawn on the map, in pixels. */
export const MAP_PLATE_WIDTH = 74;
const HEIGHT = (MAP_PLATE_WIDTH * PLATE_VIEW.height) / PLATE_VIEW.width;
/** How far up a hover pill moves to clear a plate drawn at the same point. */
export const MAP_PLATE_CLEARANCE = HEIGHT / 2 + 14 + 3;

interface MapPlateProps {
  x: number;
  y: number;
  plate: Plate;
  state: RegionState;
}

/** A small copy of the plate a province was asked with, the same size at every zoom. */
export function MapPlate({ x, y, plate, state }: MapPlateProps) {
  const transform = `translate(${x}px, ${y}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`;
  const frame = { x: -MAP_PLATE_WIDTH / 2, y: -HEIGHT / 2, width: MAP_PLATE_WIDTH, height: HEIGHT };

  return (
    <g className="map-plate" data-state={state} style={{ transform }}>
      <LicensePlate plate={plate} hideCode={false} frame={frame} />
    </g>
  );
}

/** Roughly how wide one character of the 13px hover name is, in screen pixels. */
const HOVER_CHAR_WIDTH = 7.3;
/** The hover plate is drawn larger than the ones on answered regions, to be read at a glance. */
const HOVER_PLATE_WIDTH = 112;
const HOVER_PLATE_HEIGHT = (HOVER_PLATE_WIDTH * PLATE_VIEW.height) / PLATE_VIEW.width;

interface MapPlateHoverProps {
  x: number;
  y: number;
  name: string;
  /** One plate, or several (Sofia's three codes), drawn one under another. */
  plates: Plate[];
}

/** Plates level, on hover: the province's name, with its plates drawn beneath it. */
export function MapPlateHover({ x, y, name, plates }: MapPlateHoverProps) {
  const transform = `translate(${x}px, ${y}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`;
  const width = name.length * HOVER_CHAR_WIDTH + 20;

  return (
    <g className="map-hover-label" style={{ transform }}>
      <rect x={-width / 2} y={-28} width={width} height={28} rx={14} />
      <text y={-13}>{name}</text>
      {plates.map((plate, i) => (
        <LicensePlate
          key={plate.code}
          plate={plate}
          hideCode={false}
          frame={{
            x: -HOVER_PLATE_WIDTH / 2,
            y: 4 + i * (HOVER_PLATE_HEIGHT + 3),
            width: HOVER_PLATE_WIDTH,
            height: HOVER_PLATE_HEIGHT,
          }}
        />
      ))}
    </g>
  );
}
