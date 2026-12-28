import { ZoomOut } from "lucide-react";
import { Suspense } from "react";
import type { City } from "~/data/cities";
import { canTakeHint } from "~/game/engine";
import { useGame, useGameDispatch } from "~/game/game-context";
import { useLang } from "~/lib/lang-context";
import { MapChip } from "~/ui/map-chip";
import { SatelliteView } from "./lazy-satellite";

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
    <section className="bg-card shadow-shade ring-border relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-2xl scheme-dark shadow-2xl ring-1">
      <Suspense fallback={<div className="bg-muted size-full animate-pulse" />}>
        <SatelliteView city={city} hints={state.tries} revealed={state.revealing} free={freeView} />
      </Suspense>
      {!freeView && (
        <MapChip
          icon={<ZoomOut />}
          onClick={() => dispatch({ type: "hintUsed" })}
          disabled={!canTakeHint(state)}
          cost={t("costsTry")}
        >
          {t("zoomOut")}
        </MapChip>
      )}
    </section>
  );
}
