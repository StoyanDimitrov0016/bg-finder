import { CircleMarker, LayerGroup, Polygon, Polyline, Tooltip } from "react-leaflet";
import { useState } from "react";
import L from "leaflet";
import { type MetroLine, stationName, stations } from "~/data/metro";
import type { MetroView } from "~/game/metro-view";
import type { Lang } from "~/lib/i18n";
import { useIsDark } from "~/lib/theme";
import { PALETTE } from "~/ui/palette";
import { OUTLINE, OUTSIDE, ROADS, TRACK, latLng } from "./metro-geometry";
import { lookOf } from "./station-looks";
import { useSettledMap } from "./use-settled-map";

/** Over the land outside Sofia. */
const OUTSIDE_COLORS = { light: "#dfe9f1", dark: "#060b16" };

/**
 * The drawn style's ground: the roads on one canvas (long lines draw faster there), and the
 * land outside the city in the sea's colour.
 */
export function DrawnBackground() {
  const [renderer] = useState(() => L.canvas({ padding: 0.5 }));
  // A canvas can't read CSS variables, so these colours come from here.
  const theme = useIsDark() ? "dark" : "light";
  return (
    <>
      {ROADS.map((look) => (
        <Polyline
          key={look.kind}
          positions={look.ways}
          pathOptions={{ color: look.colors[theme], weight: look.weight, lineCap: "round" }}
          renderer={renderer}
          interactive={false}
        />
      ))}
      <Polygon
        positions={OUTSIDE}
        pathOptions={{ stroke: false, fillColor: OUTSIDE_COLORS[theme], fillOpacity: 0.85 }}
        renderer={renderer}
        interactive={false}
      />
    </>
  );
}

/** The city's border, in both styles, like Bulgaria's on the country map. */
export function SofiaOutline() {
  return (
    <Polyline
      positions={OUTLINE}
      pathOptions={{ color: PALETTE.outline, weight: 1.5, opacity: 0.7, lineJoin: "round" }}
      interactive={false}
    />
  );
}

interface TrackLinesProps {
  lines: MetroLine[];
  /** In the menu, a press adds or drops a line. */
  onToggle: ((line: MetroLine) => void) | null;
}

/**
 * The four lines' track, faint where a line is not in play. From OpenStreetMap, whose license
 * asks for the credit.
 */
export function TrackLines({ lines, onToggle }: TrackLinesProps) {
  return (
    <LayerGroup attribution="© OpenStreetMap contributors">
      {TRACK.map((stroke) => (
        <Polyline
          key={stroke.key}
          positions={stroke.ways}
          pathOptions={{
            color: stroke.color,
            weight: stroke.weight,
            opacity: lines.includes(stroke.line) ? 0.95 : 0.4,
            lineCap: "round",
          }}
          interactive={false}
        />
      ))}
      {/* The lines themselves are too thin for a finger. */}
      {onToggle &&
        TRACK.map((stroke) => (
          <Polyline
            key={`${stroke.key}-reach`}
            positions={stroke.ways}
            pathOptions={{ opacity: 0, weight: 22 }}
            eventHandlers={{ click: () => onToggle(stroke.line) }}
          />
        ))}
    </LayerGroup>
  );
}

interface StationDotsProps {
  view: MetroView;
  lang: Lang;
}

/** Every station as a dot in its state's look, named where the round shows names. */
export function StationDots({ view, lang }: StationDotsProps) {
  const flash = view.flash;
  const labels = new Set(view.labels);
  useSettledMap(`${view.frameKey} ${view.focus.join(" ")} ${flash?.nonce ?? ""}`);

  return stations.map((station) => {
    const stationState = view.states[station.id] ?? "idle";
    const look = lookOf(stationState);
    const flashing = flash?.regionId === station.id ? flash : null;
    let flashClass = "";
    if (flashing) {
      flashClass = flashing.kind === "wrong" ? "map-metro-flash-wrong" : "map-metro-flash-right";
    }
    const className = [look.className, flashClass].filter(Boolean).join(" ");
    return (
      // Leaflet sets a path's class only when it is made: a new class means a new dot,
      // which also plays a flash's animation from the start.
      <CircleMarker
        key={`${station.id} ${className} ${flashing?.nonce ?? ""} ${view.hoverNames}`}
        center={latLng(station)}
        radius={look.radius}
        className={className}
        pathOptions={look.options}
        interactive={view.hoverNames}
      >
        {(labels.has(station.id) || view.hoverNames) && (
          <Tooltip
            permanent={!view.hoverNames}
            direction="right"
            offset={[8, 0]}
            className="map-metro-label"
          >
            {stationName(station, lang)}
          </Tooltip>
        )}
      </CircleMarker>
    );
  });
}
