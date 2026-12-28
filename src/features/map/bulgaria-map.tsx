import { lazyRouteComponent } from "@tanstack/react-router";
import { type MouseEvent, Suspense, useRef, useState } from "react";
import { bordersFor } from "~/data/borders";
import { hoverPlates } from "~/data/plates";
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  type Region,
  municipalities,
  provinces,
  regionById,
  regionName,
} from "~/data/regions";
import type { Point } from "~/game/state";
import type { MapView } from "~/game/view";
import type { Lang } from "~/lib/i18n";
import { shortNumber } from "~/lib/numbers";
import { CityPoints } from "./city-points";
import { MapControls } from "./map-controls";
import { MapImagery } from "./map-imagery";
import { MapLabel } from "./map-label";
import { MAP_PLATE_CLEARANCE, MapPlateHover } from "./map-plate";
import { RegionLabels } from "./region-labels";
import { useMapZoom } from "./use-map-zoom";

// The roads' and railways' lines only load with the levels about them.
const MapNetworkLines = lazyRouteComponent(() => import("./map-network"), "MapNetworkLines");

/** How near a station a click has to be, in screen pixels. */
const STATION_REACH = 32;

/**
 * Municipalities take their province's colour, so a found one always shows which side of a
 * province border it lies on; their own slot only shades it (neighbours never share one).
 */
function hueOf(region: Region) {
  const province = region.province ? regionById(region.province) : null;
  return province ? province.color : region.color;
}

interface BulgariaMapProps {
  view: MapView;
  /** Draw municipality borders even when provinces take the clicks. */
  showMunicipalities: boolean;
  lang: Lang;
  /** Name the hovered region (when names are not the point of the round). */
  revealHover: boolean;
  onSelect: (id: string) => void;
  /** Clicks while `view.pinning`, in map units. */
  onPin: (point: Point) => void;
}

export function BulgariaMap({
  view,
  showMunicipalities,
  lang,
  revealHover,
  onSelect,
  onPin,
}: BulgariaMapProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const layerRef = useRef<SVGGElement | null>(null);
  const zoom = useMapZoom({ svgRef, layerRef, focus: view.focus });
  const borders = bordersFor(showMunicipalities);
  const interactive = view.interactive === "provinces" ? provinces : municipalities;
  const pixelsPerUnit = zoom.scale * zoom.pixelRatio;

  function flashOf(region: Region) {
    const flash = view.flash;
    if (!flash || flash.regionId !== region.id) {
      return null;
    }

    return `${flash.kind}-${flash.nonce % 2}`;
  }

  const hoveredRegion = revealHover && hovered ? regionById(hovered) : null;
  const hoveredPeople = hoveredRegion ? view.people[hoveredRegion.id] : null;
  // A plate already drawn on the region (answered in a round) isn't drawn again on hover: the
  // name alone shows, above it.
  const drawnPlate = hoveredRegion !== null && view.plates[hoveredRegion.id] !== undefined;
  const hoverPlate = hoveredRegion !== null && view.labelKind === "plate" && !drawnPlate;

  const picksStation = view.network?.kind === "railways" && view.pickable.length > 0;

  function clickAt(event: MouseEvent<SVGGElement>) {
    const matrix = layerRef.current?.getScreenCTM();
    if ((!view.pinning && !picksStation) || !matrix) {
      return;
    }

    const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    if (view.pinning) {
      onPin([x, y]);
      return;
    }

    // Stations stand close together: the nearest one is meant.
    const pickable = new Set(view.pickable);
    const [nearest] = view.points
      .filter(({ id }) => pickable.has(id))
      .map(({ id, point }) => ({ id, distance: Math.hypot(point[0] - x, point[1] - y) }))
      .toSorted((a, b) => a.distance - b.distance);
    if (nearest && nearest.distance * pixelsPerUnit <= STATION_REACH) {
      onSelect(nearest.id);
    }
  }

  return (
    <div className="@container-size relative size-full">
      <svg
        ref={svgRef}
        className="map-svg size-full touch-none select-none"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label="Bulgaria"
        data-pinning={view.pinning || picksStation ? "" : null}
        data-imagery={view.imagery ? "" : null}
        onPointerLeave={() => setHovered(null)}
      >
        <defs>
          <filter id="land-shadow" x="-10%" y="-10%" width="120%" height="130%">
            <feDropShadow dx="0" dy="10" stdDeviation="14" floodColor="var(--shade)" />
          </filter>
          <radialGradient id="land-glow" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="var(--land-centre)" />
            <stop offset="100%" stopColor="var(--land-edge)" />
          </radialGradient>
          <pattern id="missed-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="var(--missed)" />
            <path d="M0 6L6 0" stroke="var(--missed-line)" strokeWidth="1" strokeOpacity="0.4" />
          </pattern>
        </defs>

        <g ref={layerRef} onClick={clickAt}>
          {/* Catches pins dropped just past the coast or the border; they land on it. */}
          <rect
            className="map-catch"
            x={-MAP_WIDTH}
            y={-MAP_HEIGHT}
            width={MAP_WIDTH * 3}
            height={MAP_HEIGHT * 3}
          />
          <path className="map-land" d={borders.country} filter="url(#land-shadow)" />
          {view.imagery && <MapImagery pixelsPerUnit={pixelsPerUnit} onScreen={zoom.onScreen} />}

          <g>
            {interactive.map((region) => (
              <path
                key={region.id}
                className="map-region"
                d={borders.regions.get(region.id)}
                data-id={region.id}
                data-state={view.states[region.id] ?? "idle"}
                data-color={hueOf(region)}
                data-shade={region.province ? region.color : null}
                data-flash={flashOf(region)}
                onPointerEnter={() => setHovered(region.id)}
                onClick={() => onSelect(region.id)}
              />
            ))}
          </g>

          {showMunicipalities && !view.blank && view.interactive === "provinces" && (
            <g className="map-inner-lines">
              {municipalities.map((region) => (
                <path key={region.id} d={borders.regions.get(region.id)} />
              ))}
            </g>
          )}
          {!view.blank && view.interactive === "municipalities" && (
            <>
              {/* A dark band under a light line: it stands out over any colour beside it. */}
              <g className="map-province-casing">
                {provinces.map((region) => (
                  <path key={region.id} d={borders.regions.get(region.id)} />
                ))}
              </g>
              <g className="map-province-lines">
                {provinces.map((region) => (
                  <path key={region.id} d={borders.regions.get(region.id)} />
                ))}
              </g>
            </>
          )}
          <path className="map-outline" d={borders.country} />

          {view.network && (
            <Suspense fallback={null}>
              <MapNetworkLines
                network={view.network}
                flash={view.flash}
                pixelsPerUnit={pixelsPerUnit}
                onSelect={onSelect}
              />
            </Suspense>
          )}

          <g className="map-labels">
            <RegionLabels view={view} lang={lang} pixelsPerUnit={pixelsPerUnit} />
            {view.area && (
              <circle
                className="map-city-area"
                cx={view.area.point[0]}
                cy={view.area.point[1]}
                r={view.area.radius}
              />
            )}
            {view.line && (
              <line
                className="map-pin-line"
                x1={view.line[0][0]}
                y1={view.line[0][1]}
                x2={view.line[1][0]}
                y2={view.line[1][1]}
              />
            )}
            <CityPoints view={view} lang={lang} pixelsPerUnit={pixelsPerUnit} onSelect={onSelect} />
            {hoveredRegion && hoverPlate && (
              <MapPlateHover
                x={hoveredRegion.label[0]}
                y={hoveredRegion.label[1]}
                name={regionName(hoveredRegion, lang)}
                plates={hoverPlates(hoveredRegion.id)}
              />
            )}
            {hoveredRegion && !hoverPlate && (
              <MapLabel
                x={hoveredRegion.label[0]}
                y={hoveredRegion.label[1]}
                text={regionName(hoveredRegion, lang)}
                detail={hoveredPeople ? shortNumber(hoveredPeople, lang) : null}
                state="hover"
                lift={drawnPlate ? MAP_PLATE_CLEARANCE : 0}
              />
            )}
          </g>
        </g>
      </svg>
      <MapControls
        onZoomIn={() => zoom.zoomBy(1.6)}
        onZoomOut={() => zoom.zoomBy(1 / 1.6)}
        onReset={zoom.reset}
      />
    </div>
  );
}
