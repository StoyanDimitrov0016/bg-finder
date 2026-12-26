import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { AttributionControl, MapContainer, ZoomControl, useMap } from "react-leaflet";
import type { City } from "~/data/cities";
import { Imagery, ResizeWatcher } from "./map-parts";
import { MissingImagery } from "./missing-imagery";
import { useImageryHealth } from "./use-imagery-health";

/** How far out each zoom-out hint takes the view. */
const HINT_STEP = 1.5;
/** How many screen pixels of image, at the starting zoom, you may pan past the edge of the view. */
const PAN_SLACK_PX = 900;
/** Bulgaria and its neighbours: as far as the free view and the answer view may go. */
const REGION_BOUNDS = L.latLngBounds([40, 21], [45, 30]);
const FREE_MIN_ZOOM = 7;

interface SatelliteViewProps {
  city: City;
  /** Zoom-out hints used on this city. */
  hints: number;
  /** The answer is shown: the view stays, and the player may look around freely. */
  revealed: boolean;
  /** Pan and zoom anywhere, not just near the city. */
  free: boolean;
}

/** Bigger cities start further out, so a whole one fits on screen. */
function startZoom(city: City) {
  if (city.population >= 300_000) {
    return 12.5;
  }

  if (city.population >= 100_000) {
    return 13;
  }

  return city.population >= 40_000 ? 13.5 : 14;
}

/** The area you can pan over at a zoom: about a screen's worth beyond the start view. */
function panBounds(city: City, zoom: number) {
  const [lon, lat] = city.lonLat;
  const metresPerPixel = (156_543 * Math.cos((lat * Math.PI) / 180)) / 2 ** zoom;
  const metres = PAN_SLACK_PX * metresPerPixel;
  const dLat = metres / 111_320;
  const dLon = metres / (111_320 * Math.cos((lat * Math.PI) / 180));

  return L.latLngBounds([lat - dLat, lon - dLon], [lat + dLat, lon + dLon]);
}

/** Moves the view to the city, and sets how far you may pan and zoom from it. */
function CityCamera({ city, hints, revealed, free }: SatelliteViewProps) {
  const map = useMap();
  const shownCity = useRef<string | null>(null);
  const [lon, lat] = city.lonLat;

  useEffect(
    function frameCity() {
      if (revealed) {
        map.setMaxBounds(REGION_BOUNDS);
        map.setMinZoom(FREE_MIN_ZOOM);
        return;
      }

      const center = L.latLng(lat, lon);
      const zoom = startZoom(city) - hints * HINT_STEP;
      const isNew = shownCity.current !== city.id;
      shownCity.current = city.id;
      const minZoom = free ? FREE_MIN_ZOOM : zoom;
      const bounds = free ? REGION_BOUNDS : panBounds(city, zoom);
      if (isNew) {
        // Jump first, then tighten the limits. Tightening first makes Leaflet zoom and pan the
        // old view into them with an animation, which lands after the jump and drags the view
        // off the city.
        map.stop();
        map.setMinZoom(FREE_MIN_ZOOM);
        map.setMaxBounds(REGION_BOUNDS);
        map.setView(center, zoom, { animate: false });
        map.setMinZoom(minZoom);
        map.setMaxBounds(bounds);
      } else {
        // A hint only ever loosens the limits, so they can change before the move.
        map.setMinZoom(minZoom);
        map.setMaxBounds(bounds);
        map.flyTo(center, zoom, { duration: 0.8 });
      }
    },
    [map, city, lat, lon, hints, revealed, free],
  );

  return null;
}

/**
 * A satellite image of one city, without labels. Panning is kept near the city and zooming out
 * is limited, so the coast or a border can't give the answer away; each hint widens both.
 */
export function SatelliteView(props: SatelliteViewProps) {
  const { missing, report } = useImageryHealth(true);

  return (
    <MapContainer
      className="size-full"
      zoomControl={false}
      attributionControl={false}
      zoomSnap={0.5}
      keyboard={false}
      maxBoundsViscosity={1}
    >
      <AttributionControl prefix={false} />
      <ZoomControl position="bottomright" />
      <Imagery report={report} />
      {missing && (
        <div className="pointer-events-none absolute inset-0 z-1000 grid place-items-center p-6">
          <MissingImagery />
        </div>
      )}
      <ResizeWatcher />
      <CityCamera {...props} />
    </MapContainer>
  );
}
