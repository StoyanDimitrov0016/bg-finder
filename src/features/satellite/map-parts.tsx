import type L from "leaflet";
import { useEffect, useEffectEvent } from "react";
import { TileLayer, useMap } from "react-leaflet";

/** Esri World Imagery: satellite tiles with no labels, so the image never names a place. */
const IMAGERY_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const IMAGERY_ATTRIBUTION = "Imagery © Esri, Maxar, Earthstar Geographics";
const MAX_TILE_RETRIES = 3;

// The imagery server now and then drops a connection: ask again a few times, a moment later.
function retryTile(event: L.TileErrorEvent) {
  const tiles = event.target as L.TileLayer;
  const tile = event.tile;
  const attempt = Number(tile.dataset.retry ?? 0) + 1;
  if (attempt > MAX_TILE_RETRIES) {
    return;
  }

  tile.dataset.retry = String(attempt);
  const url = tiles.getTileUrl(event.coords);
  setTimeout(() => {
    tile.src = `${url}?retry=${attempt}`;
  }, 400 * attempt);
}

/** The satellite imagery; `className` goes on its tiles (to dim them, say). */
export function Imagery({ className = "" }: { className?: string }) {
  return (
    <TileLayer
      url={IMAGERY_URL}
      attribution={IMAGERY_ATTRIBUTION}
      maxZoom={18}
      className={className}
      eventHandlers={{ tileerror: retryTile }}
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
