import { type PointerEvent, useState } from "react";
import { MAP_HEIGHT, MAP_WIDTH } from "~/data/regions";
import type { Point } from "~/game/state";
import type { Snap } from "./nearest";

/** How close, in screen pixels, a click must land to choose something. */
const SNAP_PX = 34;
/** Fingers are less exact than a mouse. */
const SNAP_TOUCH_PX = 44;

interface SnapPickerProps {
  /** What a click at a point of the map would choose, within a reach in map units. */
  nearest: (at: Point, reach: number) => Snap | null;
  /** Screen pixels for each map unit. */
  pixelsPerUnit: number;
  onPick: (id: string) => void;
}

/** For dots and lines too thin to hit: a ring on what a click would choose, and the click. */
export function SnapPicker({ nearest, pixelsPerUnit, onPick }: SnapPickerProps) {
  const [snap, setSnap] = useState<Snap | null>(null);

  function snapAt({ clientX, clientY, currentTarget, pointerType }: PointerEvent<SVGRectElement>) {
    const toMap = currentTarget.getScreenCTM()?.inverse();
    const { x, y } = new DOMPoint(clientX, clientY).matrixTransform(toMap);
    const reach = pointerType === "touch" ? SNAP_TOUCH_PX : SNAP_PX;
    return nearest([x, y], reach / pixelsPerUnit);
  }

  function pick(event: PointerEvent<SVGRectElement>) {
    const chosen = snapAt(event);
    if (chosen) {
      onPick(chosen.id);
    }
    setSnap(null);
  }

  return (
    <>
      {snap && (
        <circle
          className="map-snap-ring"
          r={11}
          style={{
            transform: `translate(${snap.point[0]}px, ${snap.point[1]}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`,
          }}
        />
      )}
      <rect
        className="map-snap-reach"
        x={-MAP_WIDTH}
        y={-MAP_HEIGHT}
        width={MAP_WIDTH * 3}
        height={MAP_HEIGHT * 3}
        data-snapped={snap ? "" : null}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch") {
            setSnap(snapAt(event));
          }
        }}
        onPointerLeave={() => setSnap(null)}
        // A click is a pointer event too, and knows whether it was a finger's.
        onClick={(event) => pick(event as PointerEvent<SVGRectElement>)}
      />
    </>
  );
}
