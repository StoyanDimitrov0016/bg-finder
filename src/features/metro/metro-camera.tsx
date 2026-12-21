import L from "leaflet";
import { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import { stationById } from "~/data/metro";
import { ResizeWatcher } from "~/features/satellite/map-parts";
import { NETWORK, latLng } from "./metro-geometry";

/** Room around the network when a game frames all of it. */
export const FRAME_PADDING = L.point(28, 28);
/** How close "name" rounds come in on the asked station. */
const FOCUS_ZOOM = 13.5;

/**
 * Moves the view: in on the asked station in "name" rounds, out to the whole network when a new
 * game starts. A resize keeps whichever of the two is showing.
 */
export function MetroCamera({ focus, frameKey }: { focus: string | null; frameKey: string }) {
  const map = useMap();
  const shown = useRef({ focus, frameKey });

  useEffect(
    function flyToShownView() {
      if (shown.current.focus === focus && shown.current.frameKey === frameKey) {
        return;
      }

      shown.current = { focus, frameKey };
      const station = focus ? stationById(focus) : null;
      if (station) {
        map.flyTo(latLng(station), Math.max(map.getZoom(), FOCUS_ZOOM), { duration: 0.6 });
        return;
      }

      map.flyToBounds(NETWORK, { padding: FRAME_PADDING, duration: 0.6 });
    },
    [map, focus, frameKey],
  );

  function reframe() {
    const station = focus ? stationById(focus) : null;
    if (station) {
      map.setView(latLng(station), Math.max(map.getZoom(), FOCUS_ZOOM), { animate: false });
      return;
    }

    map.fitBounds(NETWORK, { padding: FRAME_PADDING, animate: false });
  }

  return <ResizeWatcher onResize={reframe} />;
}
