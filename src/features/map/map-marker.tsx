import type { MapPoint } from "~/game/view";

interface MapMarkerProps {
  point: MapPoint;
  /** How many people live there, when the game has told. */
  people: number | null;
  /** Set when the place is one of the answers. */
  onSelect: (() => void) | null;
}

/** On-screen radius of the largest city's circle; the others' areas go by their people. */
const LARGEST_RADIUS = 30;
const LARGEST = 1_250_000;

/** A finger's room around a dot that can be picked. */
const REACH = 22;

function radiusOf({ kind }: MapPoint, people: number | null) {
  if (kind === "people" && people) {
    return Math.max(4, LARGEST_RADIUS * Math.sqrt(people / LARGEST));
  }

  return kind === "city" ? 3 : 4.5;
}

/** How far above its place a marker's label is written, in screen pixels. */
export function labelLift(point: MapPoint, people: number | null) {
  return radiusOf(point, people) + 6.5;
}

/** A city dot or the player's pin, the same size on screen at every zoom (see MapLabel). */
export function MapMarker({ point, people, onSelect }: MapMarkerProps) {
  const [x, y] = point.point;
  const transform = `translate(${x}px, ${y}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`;

  if (point.kind === "pin") {
    return (
      <g className="map-pin" style={{ transform }}>
        <g className="map-pin-drop">
          <path d="M0 0C-2 -8 -9 -12 -9 -19A9 9 0 0 1 9 -19C9 -12 2 -8 0 0Z" />
          <circle cy={-19} r={3.2} />
        </g>
      </g>
    );
  }

  const radius = radiusOf(point, people);

  return (
    <g className="map-city" data-kind={point.kind} style={{ transform }}>
      {point.kind === "answer" && <circle className="map-city-ring" r={14} />}
      <circle className="map-city-dot" r={radius} />
      {onSelect && (
        <circle className="map-city-reach" r={Math.max(REACH, radius)} onClick={onSelect} />
      )}
    </g>
  );
}

interface MarkerLabelProps {
  point: MapPoint;
  people: number | null;
  name: string;
  count: string | null;
  /** How far to the side the label moves to stay on the map, in screen pixels. */
  shift: number;
}

/** A city's name over its dot, and how many people live there. */
export function MarkerLabel({ point, people, name, count, shift }: MarkerLabelProps) {
  const [x, y] = point.point;
  const transform = `translate(${x}px, ${y}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`;

  return (
    <g className="map-city" data-kind={point.kind} style={{ transform }}>
      <text className="map-city-label" x={shift} y={-labelLift(point, people)}>
        {name}
        {count && <tspan className="map-label-detail"> {count}</tspan>}
      </text>
    </g>
  );
}
