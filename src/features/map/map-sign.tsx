import type { Point } from "~/game/state";

export const SIGN_HEIGHT = 17;

export function signWidth(text: string) {
  return text.length * 8 + 9;
}

interface MapSignProps {
  at: Point;
  width: number;
  /** What kind of road, or a railway: its colour. */
  kind: string;
  text: string;
  /** Left out of the choice in the menu. */
  off?: boolean;
}

/** A road's or a railway line's number on the map, the same size at every zoom. */
export function MapSign({ at, width, kind, text, off = false }: MapSignProps) {
  return (
    <g
      className="map-road-sign"
      data-kind={kind}
      data-off={off ? "" : null}
      style={{
        transform: `translate(${at[0]}px, ${at[1]}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`,
      }}
    >
      <rect x={-width / 2} y={-SIGN_HEIGHT / 2} width={width} height={SIGN_HEIGHT} rx={3} />
      <text>{text}</text>
    </g>
  );
}
