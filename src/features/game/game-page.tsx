import { type CSSProperties, useRef } from "react";
import { Dock } from "~/features/dock/dock";
import { PlayPanel } from "~/features/dock/play-panel";
import { ResultPanel } from "~/features/dock/result-panel";
import { SetupPanel } from "~/features/dock/setup-panel";
import { CityPane } from "~/features/satellite/city-pane";
import { Countdown } from "~/features/shell/countdown";
import { TopBar } from "~/features/shell/top-bar";
import { useGame } from "~/game/game-context";
import { screenLayout } from "~/game/layout";
import { useLang } from "~/lib/lang-context";
import { useElementHeight } from "~/lib/use-element-height";
import { MapPane } from "./map-pane";

const PANELS = { setup: SetupPanel, playing: PlayPanel, done: ResultPanel };

/** The whole game: the map, the satellite image when a city round needs it, and the dock. */
export function GamePage() {
  const state = useGame();
  const { t } = useLang();
  const dockRef = useRef<HTMLDivElement | null>(null);
  const dockHeight = useElementHeight({ ref: dockRef });
  const { city, mapHidden, framed } = screenLayout(state);
  const Panel = PANELS[state.phase];

  return (
    <main className="bg-ink relative h-dvh w-full overflow-hidden text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,#16233a_0%,var(--color-ink)_65%)]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-[radial-gradient(ellipse_at_100%_50%,rgba(37,99,235,0.14),transparent_70%)]" />

      <div
        className="short:right-[calc(var(--dock-w)+0.75rem)] short:bottom-3 absolute inset-x-0 top-14 bottom-[calc(var(--dock-h)+1.5rem)] flex gap-3 transition-[bottom,right] duration-500 ease-out data-split:px-3 portrait:flex-col landscape:flex-row"
        data-split={framed ? "" : null}
        style={{ "--dock-h": `${dockHeight}px` } as CSSProperties}
      >
        {city && <CityPane city={city} />}
        <MapPane hidden={mapHidden} />
      </div>

      {state.clockPending && <Countdown />}

      <TopBar />

      <Dock panelKey={state.phase} ref={dockRef}>
        <Panel />
      </Dock>

      <footer className="pointer-events-none absolute right-4 bottom-2 text-[10px] text-slate-600 max-lg:hidden">
        {t.sources}
      </footer>
    </main>
  );
}
