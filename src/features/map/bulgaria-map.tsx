import { type MouseEvent, useRef, useState } from "react";
import { cityById, cityName } from "~/data/cities";
import { MissingRegionError } from "~/data/data.errors";
import { hoverPlates, plateLabel } from "~/data/plates";
import {
  MAP_HEIGHT,
  MAP_WIDTH,
  OUTLINE_PATH,
  type Region,
  municipalities,
  provinces,
  regionById,
  regionName,
} from "~/data/regions";
import type { Point } from "~/game/state";
import type { MapView } from "~/game/view";
import type { Lang } from "~/lib/i18n";
import { MapControls } from "./map-controls";
import { MapCredit } from "./map-credit";
import { MapImagery } from "./map-imagery";
import { MapLabel, labelFits } from "./map-label";
import { MapMarker } from "./map-marker";
import { MAP_PLATE_CLEARANCE, MAP_PLATE_WIDTH, MapPlate, MapPlateHover } from "./map-plate";
import { useMapZoom } from "./use-map-zoom";

/** The Black Sea's name runs down past the coast, level with Burgas (BG-02). */
const SEA_X = MAP_WIDTH + 14;
const SEA_Y = seaLabelY();

function seaLabelY() {
  const burgas = regionById("BG-02");
  if (!burgas) {
    throw new MissingRegionError("BG-02");
  }

  return (burgas.box[1] + burgas.box[3]) / 2 - 40;
}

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
  seaLabel: string;
  onSelect: (id: string) => void;
  /** Clicks while `view.pinning`, in map units. */
  onPin: (point: Point) => void;
}

export function BulgariaMap({
  view,
  showMunicipalities,
  lang,
  revealHover,
  seaLabel,
  onSelect,
  onPin,
}: BulgariaMapProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const layerRef = useRef<SVGGElement | null>(null);
  const zoom = useMapZoom({ svgRef, layerRef, focus: view.focus });
  const interactive = view.interactive === "provinces" ? provinces : municipalities;
  const pixelsPerUnit = zoom.scale * zoom.pixelRatio;

  function flashOf(region: Region) {
    const flash = view.flash;
    if (!flash || flash.regionId !== region.id) {
      return null;
    }

    return `${flash.kind}-${flash.nonce % 2}`;
  }

  function labelOf(region: Region) {
    // Where a round's plate doesn't fit, write the code that plate used.
    const plate = view.plates[region.id];
    if (plate) {
      return plate.code;
    }

    return view.labelKind === "plate" ? plateLabel(region.id) : regionName(region, lang);
  }

  /** A province's plate, when it has one and it fits; otherwise its name or code is written. */
  function plateFits(region: Region) {
    const width = (region.box[2] - region.box[0]) * pixelsPerUnit;
    return view.plates[region.id] !== undefined && width >= MAP_PLATE_WIDTH * 0.95;
  }

  const labeled = [...new Set(view.labels)]
    .map((id) => regionById(id))
    .filter((region): region is Region => region !== null)
    .filter((region) => {
      const width = (region.box[2] - region.box[0]) * pixelsPerUnit;
      return view.forcedLabels.includes(region.id) || labelFits(labelOf(region), width);
    });
  const hoveredRegion = revealHover && hovered ? regionById(hovered) : null;
  // A plate already drawn on the region (answered in a round) isn't drawn again on hover: the
  // name alone shows, above it.
  const drawnPlate = hoveredRegion !== null && view.plates[hoveredRegion.id] !== undefined;
  const hoverPlate = hoveredRegion !== null && view.labelKind === "plate" && !drawnPlate;

  function pinAt(event: MouseEvent<SVGGElement>) {
    const matrix = layerRef.current?.getScreenCTM();
    if (!view.pinning || !matrix) {
      return;
    }

    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    onPin([point.x, point.y]);
  }

  function cityLabel(id: string | null) {
    const city = id ? cityById(id) : null;
    return city ? cityName(city, lang) : null;
  }

  return (
    <div className="@container-size relative size-full">
      <svg
        ref={svgRef}
        className="map-svg size-full touch-none select-none"
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        role="img"
        aria-label="Bulgaria"
        data-pinning={view.pinning ? "" : null}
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

        <g ref={layerRef} onClick={pinAt}>
          {/* Catches pins dropped just past the coast or the border; they land on it. */}
          <rect
            className="map-catch"
            x={-MAP_WIDTH}
            y={-MAP_HEIGHT}
            width={MAP_WIDTH * 3}
            height={MAP_HEIGHT * 3}
          />
          <text className="map-sea" x={SEA_X} y={SEA_Y} transform={`rotate(90 ${SEA_X} ${SEA_Y})`}>
            {seaLabel}
          </text>
          <path className="map-land" d={OUTLINE_PATH} filter="url(#land-shadow)" />
          {view.imagery && <MapImagery pixelsPerUnit={pixelsPerUnit} onScreen={zoom.onScreen} />}

          <g>
            {interactive.map((region) => (
              <path
                key={region.id}
                className="map-region"
                d={region.path}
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
                <path key={region.id} d={region.path} />
              ))}
            </g>
          )}
          {!view.blank && view.interactive === "municipalities" && (
            <>
              {/* A dark band under a light line: it stands out over any colour beside it. */}
              <g className="map-province-casing">
                {provinces.map((region) => (
                  <path key={region.id} d={region.path} />
                ))}
              </g>
              <g className="map-province-lines">
                {provinces.map((region) => (
                  <path key={region.id} d={region.path} />
                ))}
              </g>
            </>
          )}
          <path className="map-outline" d={OUTLINE_PATH} />

          <g className="map-labels">
            {labeled.map((region) => {
              const plate = view.plates[region.id];
              const state = view.states[region.id] ?? "idle";
              const [x, y] = region.label;
              if (plate && plateFits(region)) {
                return <MapPlate key={region.id} x={x} y={y} plate={plate} state={state} />;
              }

              return <MapLabel key={region.id} x={x} y={y} text={labelOf(region)} state={state} />;
            })}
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
            {view.points.map((point) => (
              <MapMarker key={point.id} point={point} label={cityLabel(point.labelOf)} />
            ))}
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
                state="hover"
                lift={drawnPlate ? MAP_PLATE_CLEARANCE : 0}
              />
            )}
          </g>
        </g>
      </svg>
      <MapCredit />
      <MapControls
        onZoomIn={() => zoom.zoomBy(1.6)}
        onZoomOut={() => zoom.zoomBy(1 / 1.6)}
        onReset={zoom.reset}
      />
    </div>
  );
}
