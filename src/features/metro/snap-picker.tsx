import type L from "leaflet";
import { CircleMarker, useMapEvents } from "react-leaflet";
import { type Station, stationById } from "~/data/metro";
import { PALETTE } from "~/ui/palette";
import { latLng } from "./metro-geometry";

/** How close to a station, in screen pixels, a click must land to choose it. */
const SNAP_PX = 34;
/** Fingers are less exact than a mouse. */
const SNAP_TOUCH_PX = 44;

interface SnapPickerProps {
  /** The stations in play: only these can be chosen. */
  stations: Station[];
  snapped: string | null;
  onSnap: (stationId: string | null) => void;
  onPick: (stationId: string) => void;
}

/** In "find" rounds: a ring on the station a click would choose, and the click choosing it. */
export function SnapPicker({ stations, snapped, onSnap, onPick }: SnapPickerProps) {
  const map = useMapEvents({
    mousemove: (event) => onSnap(nearest(event.containerPoint, false)?.id ?? null),
    mouseout: () => onSnap(null),
    click: (event) => {
      const touch =
        event.originalEvent instanceof PointerEvent && event.originalEvent.pointerType === "touch";
      const station = nearest(event.containerPoint, touch);
      if (station) {
        onPick(station.id);
      }
      onSnap(null);
    },
  });

  function nearest(point: L.Point, touch: boolean) {
    let best: Station | null = null;
    let bestDistance = touch ? SNAP_TOUCH_PX : SNAP_PX;
    for (const station of stations) {
      const distance = map.latLngToContainerPoint(latLng(station)).distanceTo(point);
      if (distance < bestDistance) {
        best = station;
        bestDistance = distance;
      }
    }

    return best;
  }

  const station = snapped ? stationById(snapped) : null;
  if (!station) {
    return null;
  }

  return (
    <CircleMarker
      center={latLng(station)}
      radius={12}
      pathOptions={{ color: PALETTE.white, weight: 2.5, fill: false }}
      interactive={false}
    />
  );
}
