import { lazyRouteComponent } from "@tanstack/react-router";
import { Suspense } from "react";
import { BulgariaMap } from "~/features/map/bulgaria-map";
import { useGame, useGameDispatch } from "~/game/game-context";
import { metroView } from "~/game/metro-view";
import { mapView } from "~/game/view";
import { useLang } from "~/lib/lang-context";

// Leaflet only loads once the metro level needs it; see lazy-satellite.ts on the loader.
const MetroMap = lazyRouteComponent(() => import("~/features/metro/metro-map"), "MetroMap");

interface MapPaneProps {
  /** Naming a city from its image needs no map. */
  hidden: boolean;
  /** A room's guests see the host's choice of provinces but can't change it. */
  locked: boolean;
}

/** The level's map, wired to the game: the country, or Sofia's metro. */
export function MapPane({ hidden, locked }: MapPaneProps) {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { lang, t } = useLang();
  const { level } = state.settings;

  return (
    <div
      className="relative min-h-0 min-w-0 flex-1 data-hidden:hidden"
      data-hidden={hidden ? "" : null}
    >
      {level === "metro" ? (
        <Suspense
          fallback={<div className="size-full animate-pulse rounded-2xl bg-slate-800/60" />}
        >
          <MetroMap
            view={metroView(state)}
            lang={lang}
            style={state.settings.metroStyle}
            onStyleChange={(metroStyle) =>
              dispatch({ type: "settingsChanged", change: { metroStyle } })
            }
            onPick={(regionId) => dispatch({ type: "regionClicked", regionId, now: Date.now() })}
          />
        </Suspense>
      ) : (
        <BulgariaMap
          view={mapView(state)}
          showMunicipalities={level === "municipalities"}
          lang={lang}
          revealHover={state.phase !== "playing"}
          seaLabel={t.blackSea}
          onSelect={(regionId) => {
            if (!locked || state.phase !== "setup") {
              dispatch({ type: "mapSelected", regionId, now: Date.now() });
            }
          }}
          onPin={(point) => dispatch({ type: "pinPlaced", point })}
        />
      )}
    </div>
  );
}
