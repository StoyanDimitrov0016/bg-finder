import { lazyRouteComponent } from "@tanstack/react-router";
import { MapPinned } from "lucide-react";
import { Suspense } from "react";
import { BulgariaMap } from "~/features/map/bulgaria-map";
import { canTakeHint, isPinning } from "~/game/engine";
import { useGame, useGameDispatch } from "~/game/game-context";
import { metroView } from "~/game/metro-view";
import { mapView } from "~/game/view";
import type { Level } from "~/data/regions";
import { knowledgeMap, knowledgeMetro } from "~/progress/knowledge-view";
import { useProgress } from "~/progress/progress-store";
import { useLang } from "~/lib/lang-context";
import { MapChip } from "~/ui/map-chip";

// Leaflet only loads once the metro level needs it; see lazy-satellite.ts on the loader.
const MetroMap = lazyRouteComponent(() => import("~/features/metro/metro-map"), "MetroMap");

interface MapPaneProps {
  /** Shows what the player knows of this level instead of the game. */
  overview: Level | null;
  /** Naming a city from its image needs no map. */
  hidden: boolean;
  /** A room's guests see the host's choice of provinces but can't change it. */
  locked: boolean;
}

/** The level's map, wired to the game: the country, or Sofia's metro. */
export function MapPane({ overview, hidden, locked }: MapPaneProps) {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { lang, t } = useLang();
  const { progress } = useProgress();
  const level = overview ?? state.settings.level;
  const pinning = isPinning(state) && !overview;

  return (
    <div
      className="relative min-h-0 min-w-0 flex-1 data-hidden:hidden"
      data-hidden={hidden ? "" : null}
    >
      {level === "metro" ? (
        <Suspense fallback={<div className="bg-muted size-full animate-pulse rounded-2xl" />}>
          <MetroMap
            view={overview ? knowledgeMetro(progress) : metroView(state)}
            lang={lang}
            style={state.settings.metroStyle}
            onStyleChange={(metroStyle) =>
              dispatch({ type: "settingsChanged", change: { metroStyle } })
            }
            onPick={(regionId) => dispatch({ type: "regionClicked", regionId, now: Date.now() })}
            onToggleLine={
              overview || locked || state.phase !== "setup"
                ? null
                : (regionId) => dispatch({ type: "mapSelected", regionId, now: Date.now() })
            }
          />
        </Suspense>
      ) : (
        // On a phone the country fills the pane's width: the button gets a strip above it.
        <div
          className="relative size-full data-pinning:portrait:-mt-3 data-pinning:portrait:h-[calc(100%+0.75rem)] data-pinning:portrait:pt-9"
          data-pinning={pinning ? "" : null}
        >
          {pinning && (
            <MapChip
              icon={<MapPinned />}
              onClick={() => dispatch({ type: "townsShown" })}
              disabled={state.townsShown || !canTakeHint(state)}
              cost={t("costsTry")}
            >
              {t("showTowns")}
            </MapChip>
          )}
          <BulgariaMap
            view={overview ? knowledgeMap(progress, level) : mapView(state)}
            showMunicipalities={level === "municipalities"}
            lang={lang}
            revealHover={state.phase !== "playing"}
            onSelect={(regionId) => {
              if (!overview && (!locked || state.phase !== "setup")) {
                dispatch({ type: "mapSelected", regionId, now: Date.now() });
              }
            }}
            onPin={(point) => dispatch({ type: "pinPlaced", point })}
          />
        </div>
      )}
    </div>
  );
}
