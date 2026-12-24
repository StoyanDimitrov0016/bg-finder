import type L from "leaflet";
import { WifiOff } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { TileLayer, useMap } from "react-leaflet";
import { useLang } from "~/lib/lang-context";

/** Esri World Imagery: satellite tiles with no labels, so the image never names a place. */
const IMAGERY_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const LOADED_TILE = ".leaflet-tile-loaded";
const IMAGERY_ATTRIBUTION = "Imagery © Esri, Maxar, Earthstar Geographics";
const MAX_TILE_RETRIES = 3;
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
  }, 400 * attempt);
  return true;
}

interface ImageryProps {
  /** Goes on the tiles (to dim them, say). */
  className?: string;
}

/** The satellite imagery. When none of it loads, it says so and keeps trying. */
export function Imagery({ className = "" }: ImageryProps) {
  const { t } = useLang();
  const layerRef = useRef<L.TileLayer | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(
    function keepAsking() {
      if (!missing) {
        return;
      }

      const timer = setInterval(() => layerRef.current?.redraw(), REDRAW_MS);
      return function stopAsking() {
        clearInterval(timer);
      };
    },
    [missing],
  );

  function handleError(event: L.TileErrorEvent) {
    if (!retryTile(event) && !layerRef.current?.getContainer()?.querySelector(LOADED_TILE)) {
      setMissing(true);
    }
  }

  return (
    <>
      <TileLayer
        ref={layerRef}
        url={IMAGERY_URL}
        attribution={IMAGERY_ATTRIBUTION}
        maxZoom={18}
        className={className}
        eventHandlers={{ tileerror: handleError, tileload: () => setMissing(false) }}
      />
      {missing && (
        <output className="pointer-events-none absolute inset-0 z-1000 grid place-items-center p-6">
          <p className="flex max-w-xs items-center gap-3 rounded-xl bg-slate-950/80 px-4 py-3 text-sm text-slate-200">
            <WifiOff className="size-5 shrink-0 text-amber-300" />
            {t.imageryMissing}
          </p>
        </output>
      )}
    </>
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
