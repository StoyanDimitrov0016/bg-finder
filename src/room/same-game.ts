import type { Settings } from "~/game/state";

/** Whether two settings play the same game. How the metro map looks is everyone's own choice. */
export function sameGame(a: Settings, b: Settings) {
  const keys = Object.keys(a) as Array<keyof Settings>;
  return keys.every((key) => key === "metroStyle" || String(a[key]) === String(b[key]));
}
