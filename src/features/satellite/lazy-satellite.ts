import { lazyRouteComponent } from "@tanstack/react-router";
import { preconnect } from "react-dom";

/**
 * Leaflet only loads once a satellite round needs it. The router's loader rather than React's
 * `lazy`: when a deploy has replaced the file under an open tab, it reloads the page once.
 */
export const SatelliteView = lazyRouteComponent(() => import("./satellite-view"), "SatelliteView");

/** Gets a satellite round's code and the way to its images ready while the menu is open. */
export function warmUpSatellite() {
  preconnect("https://server.arcgisonline.com");
  void SatelliteView.preload?.();
}
