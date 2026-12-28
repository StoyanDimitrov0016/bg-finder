import type { RegionState } from "~/game/view";

/** Roughly how wide one character of a 12px label is, in screen pixels. */
const CHAR_WIDTH = 6.6;

interface MapLabelProps {
  x: number;
  y: number;
  text: string;
  state: RegionState | "hover";
  /** A second line under the name, such as how many people live there. */
  detail?: string | null;
  /** How far up the hover pill sits from the point, in screen pixels. */
  lift?: number;
}

/**
 * A name written on the map. It sits at a map point but keeps the same screen size at every
 * zoom: the scale undoes the zoom (`--k`) and the SVG's own scaling (`--s`).
 */
export function MapLabel({ x, y, text, state, detail = null, lift = 0 }: MapLabelProps) {
  const transform = `translate(${x}px, ${y}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`;

  if (state === "hover") {
    const line = detail ? `${text}, ${detail}` : text;
    const width = line.length * CHAR_WIDTH * 1.1 + 20;
    return (
      <g className="map-hover-label" style={{ transform }}>
        <rect x={-width / 2} y={-14 - lift} width={width} height={28} rx={14} />
        <text y={1 - lift}>{line}</text>
      </g>
    );
  }

  return (
    <text className="map-label" data-state={state} style={{ transform }}>
      {detail ? (
        <>
          <tspan x={0} dy="-0.55em">
            {text}
          </tspan>
          <tspan className="map-label-detail" x={0} dy="1.2em">
            {detail}
          </tspan>
        </>
      ) : (
        text
      )}
    </text>
  );
}

/** Roughly how wide a label is on the screen. */
export function labelWidth(text: string) {
  return text.length * CHAR_WIDTH;
}

/** Whether a label fits inside a region that is `regionWidth` screen pixels wide. */
export function labelFits(text: string, regionWidth: number) {
  return regionWidth >= text.length * CHAR_WIDTH * 0.8;
}
