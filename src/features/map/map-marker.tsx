import type { MapPoint } from "~/game/view";

interface MapMarkerProps {
  point: MapPoint;
  label: string | null;
}

/** A city dot or the player's pin, the same size on screen at every zoom (see MapLabel). */
export function MapMarker({ point, label }: MapMarkerProps) {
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

  return (
    <g className="map-city" data-kind={point.kind} style={{ transform }}>
      {point.kind === "answer" && <circle className="map-city-ring" r={14} />}
      <circle className="map-city-dot" r={point.kind === "city" ? 3 : 4.5} />
      {label && (
        <text className="map-city-label" y={-11}>
          {label}
        </text>
      )}
    </g>
  );
}
