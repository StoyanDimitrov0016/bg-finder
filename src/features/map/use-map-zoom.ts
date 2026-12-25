import { select } from "d3-selection";
// Adds selection.transition(), which the camera animations use.
import "d3-transition";
import { type ZoomBehavior, zoom, zoomIdentity } from "d3-zoom";
import { type RefObject, useEffect, useRef, useState } from "react";
import { MAP_HEIGHT, MAP_WIDTH } from "~/data/regions";
import type { Box } from "~/game/view";

const MAX_ZOOM = 16;
/** Share of the screen a focused box may fill. */
const FIT = 0.82;
/** The map's size counts as settled after this long without a change. */
const SETTLE_MS = 120;

interface UseMapZoomOptions {
  svgRef: RefObject<SVGSVGElement | null>;
  layerRef: RefObject<SVGGElement | null>;
  focus: Box | null;
}

export interface MapZoom {
  /** Zoom level once the last gesture or animation settled. */
  scale: number;
  /** Screen pixels per map unit at zoom 1. */
  pixelRatio: number;
  /** The part of the map in the window, once the last gesture or animation settled. */
  onScreen: Box | null;
  zoomBy: (factor: number) => void;
  reset: () => void;
}

function boxOnScreen(layer: SVGGElement): Box | null {
  const matrix = layer.getScreenCTM()?.inverse();
  if (!matrix) {
    return null;
  }

  const start = new DOMPoint(0, 0).matrixTransform(matrix);
  const end = new DOMPoint(window.innerWidth, window.innerHeight).matrixTransform(matrix);
  return [start.x, start.y, end.x, end.y];
}

function transformFor(box: Box | null) {
  if (!box) {
    return zoomIdentity;
  }

  const [x0, y0, x1, y1] = box;
  const k = Math.min(MAX_ZOOM, FIT * Math.min(MAP_WIDTH / (x1 - x0), MAP_HEIGHT / (y1 - y0)));
  const scale = Math.max(1, k);

  return zoomIdentity
    .translate(MAP_WIDTH / 2, MAP_HEIGHT / 2)
    .scale(scale)
    .translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
}

/**
 * Pan and pinch-zoom for the map (d3-zoom), plus a camera that glides to `focus` whenever it
 * changes. Writes the transform straight to the layer and the zoom level to the `--k` CSS
 * variable, so dragging never re-renders React; `scale` updates once a gesture ends.
 */
export function useMapZoom({ svgRef, layerRef, focus }: UseMapZoomOptions): MapZoom {
  const behaviorRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [scale, setScale] = useState(1);
  const [pixelRatio, setPixelRatio] = useState(1);
  const [onScreen, setOnScreen] = useState<Box | null>(null);

  useEffect(
    function attachZoom() {
      const svg = svgRef.current;
      const layer = layerRef.current;
      if (!svg || !layer) {
        return;
      }

      const behavior = zoom<SVGSVGElement, unknown>()
        .scaleExtent([1, MAX_ZOOM])
        .translateExtent([
          [-MAP_WIDTH * 0.25, -MAP_HEIGHT * 0.25],
          [MAP_WIDTH * 1.25, MAP_HEIGHT * 1.25],
        ])
        .on("zoom", (event: { transform: { k: number; toString: () => string } }) => {
          layer.setAttribute("transform", event.transform.toString());
          svg.style.setProperty("--k", String(event.transform.k));
        })
        .on("end", (event: { transform: { k: number } }) => {
          setScale(event.transform.k);
          setOnScreen(boxOnScreen(layer));
        });

      select(svg).call(behavior).on("dblclick.zoom", null);
      behaviorRef.current = behavior;

      const settle = (ratio: number) => {
        setPixelRatio(ratio);
        setOnScreen(boxOnScreen(layer));
      };

      // The map glides aside for a panel, a new size every frame. CSS follows each of them; React
      // only draws the map again for the first size and the last.
      let settling: ReturnType<typeof setTimeout> | null = null;
      const observer = new ResizeObserver(() => {
        const rect = svg.getBoundingClientRect();
        const ratio = Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
        svg.style.setProperty("--s", String(ratio));
        if (settling === null) {
          settle(ratio);
        } else {
          clearTimeout(settling);
        }

        settling = setTimeout(() => settle(ratio), SETTLE_MS);
      });
      observer.observe(svg);

      return function detachZoom() {
        observer.disconnect();
        if (settling !== null) {
          clearTimeout(settling);
        }

        select(svg).on(".zoom", null);
      };
    },
    [svgRef, layerRef],
  );

  const [x0, y0, x1, y1] = focus ?? [0, 0, 0, 0];
  const hasFocus = focus !== null;

  useEffect(
    function glideToFocus() {
      const svg = svgRef.current;
      const behavior = behaviorRef.current;
      if (!svg || !behavior) {
        return;
      }

      const box: Box | null = hasFocus ? [x0, y0, x1, y1] : null;
      select(svg).transition().duration(900).call(behavior.transform, transformFor(box));
    },
    [svgRef, hasFocus, x0, y0, x1, y1],
  );

  function zoomBy(factor: number) {
    const svg = svgRef.current;
    const behavior = behaviorRef.current;
    if (svg && behavior) {
      select(svg).transition().duration(350).call(behavior.scaleBy, factor);
    }
  }

  function reset() {
    const svg = svgRef.current;
    const behavior = behaviorRef.current;
    if (svg && behavior) {
      select(svg).transition().duration(700).call(behavior.transform, transformFor(focus));
    }
  }

  return { scale, pixelRatio, onScreen, zoomBy, reset };
}
