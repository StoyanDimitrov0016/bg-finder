import type L from "leaflet";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";
import { IMAGERY_URL, MAX_TILE_RETRIES, TILE_RETRY_MS } from "./imagery-source";
import type { ImageryHealth } from "./use-imagery-health";

const LOADED_TILE = ".leaflet-tile-loaded";
const IMAGERY_ATTRIBUTION = "Imagery © Esri, Maxar, Earthstar Geographics";
/** How often to ask for the whole image again while none of it loads. */
const REDRAW_MS = 10_000;

/**
 * The imagery server now and then drops a connection: ask again a few times, a moment later.
 * False once the tile is given up on.
 */
function retryTile(event: L.TileErrorEvent) {
  const tiles = event.target as L.TileLayer;
  const tile = event.tile;
  const attempt = Number(tile.dataset.retry ?? 0) + 1;
  if (attempt > MAX_TILE_RETRIES) {
    return false;
  }

  tile.dataset.retry = String(attempt);
  const url = tiles.getTileUrl(event.coords);
  setTimeout(() => {
    // Gone when the view has moved on meanwhile.
    if (tile.isConnected) {
      tile.src = `${url}?retry=${attempt}`;
    }
  }, TILE_RETRY_MS * attempt);
  return true;
}

interface ImageryProps {
  /** Goes on the tiles (to dim them, say). */
  className?: string;
  /** See useImageryHealth. */
  report: ImageryHealth["report"];
}

/** The satellite imagery. When none of it loads, it reports that and keeps trying. */
export function Imagery({ className = "", report }: ImageryProps) {
  const layerRef = useRef<L.TileLayer | null>(null);
  const [gaveUp, setGaveUp] = useState(false);

  useEffect(
    function keepAsking() {
      if (!gaveUp) {
        return;
      }

      const timer = setInterval(() => layerRef.current?.redraw(), REDRAW_MS);
      return function stopAsking() {
        clearInterval(timer);
      };
    },
    [gaveUp],
  );

  function handleError(event: L.TileErrorEvent) {
    if (!retryTile(event) && !layerRef.current?.getContainer()?.querySelector(LOADED_TILE)) {
      setGaveUp(true);
      report(false);
    }
  }

  function handleLoad() {
    setGaveUp(false);
    report(true);
  }

  return (
    <TileLayer
      ref={layerRef}
      url={IMAGERY_URL}
      attribution={IMAGERY_ATTRIBUTION}
      maxZoom={18}
      className={className}
      eventHandlers={{ tileerror: handleError, tileload: handleLoad }}
    />
  );
}

/**
 * Tells Leaflet when the map's box changes size (it settles after the first paint, and moves
 * with the dock), then calls `onResize` with the map, to frame the view again.
 */
export function ResizeWatcher({ onResize }: { onResize?: (map: L.Map) => void }) {
  const map = useMap();
  const resized = useEffectEvent(() => {
    // A map being taken off the page shrinks to nothing first, and there is no framing that.
    const { offsetWidth, offsetHeight } = map.getContainer();
    if (offsetWidth === 0 || offsetHeight === 0) {
      return;
    }

    map.invalidateSize();
    onResize?.(map);
  });

  useEffect(
    function watchMapSize() {
      const observer = new ResizeObserver(() => resized());
      observer.observe(map.getContainer());
      return function stopWatchingMapSize() {
        observer.disconnect();
      };
    },
    [map],
  );

  return null;
}
