import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { stationById } from "~/data/metro";
import { ResizeWatcher } from "~/features/satellite/map-parts";
import { NETWORK, latLng } from "./metro-geometry";

/** Room around the network when a game frames all of it. */
export const FRAME_PADDING = L.point(28, 28);
/** Room around the stations of a miss, the most on the right, where their names are written. */
const MISS_PADDING = [L.point(40, 56), L.point(130, 48)] as const;
/** How close the camera comes in on one station. */
const FOCUS_ZOOM = 13.5;

function placesOf(focusKey: string) {
  return focusKey
    .split(" ")
    .map(stationById)
    .filter((station) => station !== null)
    .map(latLng);
}

/** One station comes near, unless the player is nearer already; more are framed together. */
function showStations(map: L.Map, places: L.LatLng[], options: L.ZoomPanOptions) {
  const [first] = places;
  if (first && places.length === 1) {
    map.flyTo(first, Math.max(map.getZoom(), FOCUS_ZOOM), options);
    return;
  }

  if (!first) {
    map.flyToBounds(NETWORK, { ...options, padding: FRAME_PADDING });
    return;
  }

  const [paddingTopLeft, paddingBottomRight] = MISS_PADDING;
  map.flyToBounds(L.latLngBounds(places), {
    ...options,
    paddingTopLeft,
    paddingBottomRight,
    maxZoom: FOCUS_ZOOM,
  });
}

interface MetroCameraProps {
  /** The stations to show; none means the whole network. */
  focus: string[];
  frameKey: string;
}

/**
 * Moves the view: to the stations in question, or out to the whole network when a new game
 * starts. A resize keeps whichever of the two is showing.
 */
export function MetroCamera({ focus, frameKey }: MetroCameraProps) {
  const map = useMap();
  const focusKey = focus.join(" ");
  const shown = useRef({ focusKey, frameKey });

  useEffect(
    function flyToShownView() {
      if (shown.current.focusKey === focusKey && shown.current.frameKey === frameKey) {
        return;
      }

      shown.current = { focusKey, frameKey };
      showStations(map, placesOf(focusKey), { duration: 0.6 });
    },
    [map, focusKey, frameKey],
  );

  function reframe() {
    showStations(map, placesOf(focusKey), { animate: false });
  }

  return <ResizeWatcher onResize={reframe} />;
}
