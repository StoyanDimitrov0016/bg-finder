import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useState } from "react";
import { AttributionControl, MapContainer, ZoomControl } from "react-leaflet";
import { type MetroLine, stations } from "~/data/metro";
import { Imagery } from "~/features/satellite/map-parts";
import { MissingImagery } from "~/features/satellite/missing-imagery";
import { useImageryHealth } from "~/features/satellite/use-imagery-health";
import type { MetroStyle } from "~/game/state";
import type { MetroView } from "~/game/metro-view";
import { type Lang, translator } from "~/lib/i18n";
import { StyleChip } from "./style-chip";
import { FRAME_PADDING, MetroCamera } from "./metro-camera";
import { MAX_BOUNDS, NETWORK } from "./metro-geometry";
import { MetroLegend } from "./metro-legend";
import { DrawnBackground, SofiaOutline, StationDots, TrackLines } from "./metro-layers";
import { SnapPicker } from "./snap-picker";

interface MetroMapProps {
  view: MetroView;
  lang: Lang;
  /** "drawn": a plain dark map with Sofia's border and main roads; "satellite": dimmed imagery. */
  style: MetroStyle;
  onStyleChange: (style: MetroStyle) => void;
  /** A click snapped to this station ("find" rounds). */
  onPick: (stationId: string) => void;
  /** A line pressed in the menu; null when its lines are not for choosing. */
  onToggleLine: ((line: MetroLine) => void) | null;
}

/**
 * Sofia's metro, drawn or on dimmed satellite imagery: every line in its colour and every
 * station as a dot. In "find" rounds a click snaps to the nearest station (a ring shows which
 * one, before the click), so the answer is always a station, never a spot between two.
 */
export function MetroMap({
  view,
  lang,
  style,
  onStyleChange,
  onPick,
  onToggleLine,
}: MetroMapProps) {
  // Drawn a whole screen past each edge, so a flight doesn't run off the end of the lines.
  const [renderer] = useState(() => L.svg({ padding: 1 }));
  const [snapped, setSnapped] = useState<string | null>(null);
  const t = translator(lang);
  // Without its images the satellite style is the drawn one.
  const { missing, report } = useImageryHealth(style === "satellite");
  const drawn = style === "drawn" || missing;

  return (
    <div
      data-style={drawn ? "drawn" : "satellite"}
      data-snapped={view.picking && snapped ? "" : undefined}
      className="map-metro-frame shadow-shade ring-border relative isolate size-full overflow-hidden rounded-2xl shadow-2xl ring-1 data-[style=satellite]:scheme-dark"
    >
      <MapContainer
        className="map-metro size-full"
        renderer={renderer}
        bounds={NETWORK}
        boundsOptions={{ padding: FRAME_PADDING }}
        maxBounds={MAX_BOUNDS}
        minZoom={10}
        zoomSnap={0.25}
        zoomControl={false}
        attributionControl={false}
      >
        <AttributionControl prefix={false} />
        <ZoomControl position="bottomright" />
        {style === "satellite" && <Imagery className="map-metro-tiles" report={report} />}
        {drawn && <DrawnBackground />}
        <SofiaOutline />
        <TrackLines lines={view.lines} onToggle={onToggleLine} />
        <StationDots view={view} lang={lang} />
        {view.picking && (
          <SnapPicker
            stations={stations.filter((station) => view.states[station.id] !== "muted")}
            snapped={snapped}
            onSnap={setSnapped}
            onPick={onPick}
          />
        )}
        <MetroCamera focus={view.focus} frameKey={view.frameKey} />
      </MapContainer>

      <MetroLegend label={t("metroLines")} playing={view.lines} onToggle={onToggleLine} />
      {missing ? (
        <div className="pointer-events-none absolute top-3 left-3 z-1000">
          <MissingImagery />
        </div>
      ) : (
        <StyleChip style={style} onChange={onStyleChange} />
      )}
    </div>
  );
}
