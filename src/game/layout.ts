import { cityById } from "~/data/cities";
import type { Level } from "~/data/regions";
import { currentTarget } from "./engine";
import { seesCity } from "./modes";
import type { GameState } from "./state";

/** What the screen shows besides the dock: the country map, the satellite image, or both. */
export function screenLayout(state: GameState, overview: Level | null) {
  const { mode } = state.settings;
  const level = overview ?? state.settings.level;
  const target = currentTarget(state);
  const city = seesCity({ level, mode }) && target ? cityById(target) : null;

  return {
    /** The city whose satellite image is on screen, if any. */
    city,
    // Naming a city from the image needs no map; pinning one needs both, side by side.
    mapHidden: city !== null && mode === "name",
    /** Sofia's metro instead of the country. */
    metro: level === "metro",
    /** Two panes, or the metro's own framed map: inset from the screen's edges. */
    framed: city !== null || level === "metro",
  };
}
