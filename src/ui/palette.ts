/**
 * The theme's colours for Leaflet's path options, which take no classes. A dot or a line drawn as
 * SVG reads the variable itself, so it changes with the theme without being drawn again. See
 * app.css for the colours.
 */
export const PALETTE = {
  foreground: "var(--foreground)",
  faint: "light-dark(#cbd5e1, #334155)",
  outline: "light-dark(#64748b, #94a3b8)",
  good: "var(--good)",
  fair: "var(--fair)",
  bad: "var(--bad)",
  routeStart: "var(--route-start)",
  routeEnd: "var(--route-end)",
  /** A metro station's dot and the ring around it. */
  station: "light-dark(#ffffff, #e2e8f0)",
  stationRing: "light-dark(#334155, #0b1220)",
} as const;
