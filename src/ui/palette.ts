/**
 * Colours for drawing code that can't take Tailwind classes or CSS variables (Leaflet's canvas
 * and path options). Named after their Tailwind token, so they match the classes elsewhere; ink
 * is the app's ground, `--color-ink` in app.css.
 */
export const PALETTE = {
  ink: "#0b1220",
  /** Darker than ink: the land outside Sofia on the drawn metro map. */
  inkDeep: "#060b16",
  white: "#ffffff",
  slate200: "#e2e8f0",
  slate400: "#94a3b8",
  slate700: "#334155",
  slate800: "#1e293b",
  emerald400: "#34d399",
  amber400: "#fbbf24",
  rose400: "#fb7185",
  /** A route's ends, `--color-route-start` and `--color-route-end` in app.css. */
  routeStart: "#38bdf8",
  routeEnd: "#a78bfa",
} as const;
