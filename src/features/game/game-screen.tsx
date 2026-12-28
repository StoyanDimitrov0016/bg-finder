import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Dock } from "~/features/dock/dock";
import { MapCredit } from "~/features/map/map-credit";
import { CityPane } from "~/features/satellite/city-pane";
import { warmUpSatellite } from "~/features/satellite/lazy-satellite";
import { Countdown } from "~/features/shell/countdown";
import { TopBar } from "~/features/shell/top-bar";
import { useGame } from "~/game/game-context";
import { screenLayout } from "~/game/layout";
import { seesCity } from "~/game/modes";
import type { Level } from "~/data/regions";
import { useElementHeight } from "~/lib/use-element-height";
import { useKeyboardFit } from "~/lib/use-keyboard-fit";
import { MapPane } from "./map-pane";

interface GameScreenProps {
  /** Changes when the dock's content is swapped for another panel. */
  panelKey: string;
  /** The dock's content. */
  children: ReactNode;
  /** A room's card: beside the map where there is width for it, else a strip above. */
  aside?: ReactNode;
  mapLocked?: boolean;
  /** The map shows what the player knows of this level, instead of the game. */
  overview?: Level | null;
  /** In the header's middle while no game is on. */
  headerMenu?: ReactNode;
  onRestart: (() => void) | null;
  /** See `TopBar`. */
  racing?: boolean;
  onQuit: () => void;
  quitLabel: string;
  /** On the menu's own page: opens the menu, as the logo does. */
  onHome?: (() => void) | null;
}

/** The game's screen, solo or in a room: the map, the satellite image, the header and the dock. */
export function GameScreen({
  panelKey,
  children,
  aside = null,
  mapLocked = false,
  overview = null,
  headerMenu = null,
  onRestart,
  racing = false,
  onQuit,
  quitLabel,
  onHome = null,
}: GameScreenProps) {
  const state = useGame();
  const dockRef = useRef<HTMLDivElement | null>(null);
  const dockHeight = useElementHeight({ ref: dockRef });
  const [gliding, setGliding] = useState(false);
  const measured = dockHeight > 0;
  useKeyboardFit();
  const { city, mapHidden, metro, framed } = screenLayout(state, overview);
  const usesSatellite = seesCity(state.settings);

  useEffect(
    function prepareSatellite() {
      if (usesSatellite) {
        warmUpSatellite();
      }
    },
    [usesSatellite],
  );

  // At first the map is simply in its place; it only glides when the room for it changes later.
  useEffect(
    function glideFromNowOn() {
      if (!measured) {
        return;
      }

      const frame = requestAnimationFrame(() => setGliding(true));
      return function cancelFrame() {
        cancelAnimationFrame(frame);
      };
    },
    [measured],
  );

  return (
    <main
      className="bg-background text-foreground relative top-(--screen-top,0px) isolate h-(--screen-h,100dvh) w-full overflow-hidden"
      style={{ "--dock-h": `${dockHeight}px` } as CSSProperties}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,light-dark(#eef4f8,#16233a)_0%,var(--background)_65%)]" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-1/3 bg-[radial-gradient(ellipse_at_100%_50%,light-dark(rgb(37_99_235/0.08),rgb(37_99_235/0.14)),transparent_70%)]" />

      <div
        className="short:right-[calc(var(--dock-w)+0.75rem)] short:bottom-3 keyboard:portrait:flex-row short:keyboard:top-2 absolute top-14 right-(--sheet-w,0px) bottom-[calc(max(var(--dock-h),var(--sheet-h,0px))+1.5rem)] left-0 flex gap-3 duration-500 ease-out data-gliding:transition-[bottom,right] data-split:px-3 data-aside:max-lg:top-28 data-aside:lg:left-64 portrait:flex-col landscape:flex-row"
        data-split={framed ? "" : null}
        data-aside={aside ? "" : null}
        data-gliding={gliding ? "" : null}
      >
        {city && <CityPane city={city} />}
        <MapPane overview={overview} hidden={mapHidden} locked={mapLocked} />
      </div>

      {aside}
      {state.clockPending && <Countdown />}

      <TopBar
        menu={headerMenu}
        onRestart={onRestart}
        racing={racing}
        onQuit={onQuit}
        quitLabel={quitLabel}
        onHome={onHome}
      />

      <Dock panelKey={panelKey} ref={dockRef}>
        {children}
      </Dock>
      {!mapHidden && !metro && <MapCredit />}
    </main>
  );
}
