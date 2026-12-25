import { useLayoutEffect, useRef } from "react";
import { useMap } from "react-leaflet";

/**
 * Call where dots change, with a key that changes with them. In a flight Leaflet only stretches
 * the drawing it has, and a dot changed meanwhile would land off the lines. This draws everything
 * again for the view of that moment, before react-leaflet (in its effects) changes the dots.
 */
export function useSettledMap(changeKey: string) {
  const map = useMap();
  const drawn = useRef(changeKey);

  useLayoutEffect(
    function redrawForThisView() {
      if (drawn.current !== changeKey) {
        drawn.current = changeKey;
        map.fire("viewreset");
      }
    },
    [map, changeKey],
  );
}
