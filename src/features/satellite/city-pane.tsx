import { ZoomOut } from "lucide-react";
import { Suspense, lazy } from "react";
import type { City } from "~/data/cities";
import { MAX_TRIES } from "~/game/state";
import { useGame, useGameDispatch } from "~/game/game-context";
import { useLang } from "~/lib/lang-context";
import { MapChip } from "~/ui/map-chip";

// Leaflet only loads once a satellite round needs it.
const SatelliteView = lazy(async () => {
  const module = await import("./satellite-view");
  return { default: module.SatelliteView };
});

interface CityPaneProps {
  city: City;
}

/** A city round's satellite image, with the zoom-out hint while the view is locked. */
export function CityPane({ city }: CityPaneProps) {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { t } = useLang();
  const { freeView } = state.settings;

  return (
    <section className="relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-2xl bg-slate-900 shadow-2xl ring-1 shadow-black/50 ring-white/10">
      <Suspense fallback={<div className="size-full animate-pulse bg-slate-800/60" />}>
        <SatelliteView city={city} hints={state.tries} revealed={state.revealing} free={freeView} />
      </Suspense>
      {!freeView && (
        <MapChip
          icon={<ZoomOut />}
          onClick={() => dispatch({ type: "hintUsed" })}
          disabled={state.revealing || state.tries >= MAX_TRIES - 1}
        >
          {t.zoomOut}
        </MapChip>
      )}
    </section>
  );
}
