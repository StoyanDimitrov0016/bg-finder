import { ROAD_KINDS } from "~/data/road-kinds";
import { roadById } from "~/data/transport";
import { roadLine } from "~/data/transport-paths";
import type { Point } from "~/game/state";
import type { MapNetwork, MapView } from "~/game/view";
import { labelsWithRoom } from "./label-room";
import { BOTH_HIT, nearestLine } from "./nearest";
import { MapSign, SIGN_HEIGHT, signWidth } from "./map-sign";
import { Railways } from "./railways";
import { SnapPicker } from "./snap-picker";

interface MapNetworkLinesProps {
  network: Extract<MapNetwork, { kind: "roads" | "railways" }>;
  flash: MapView["flash"];
  /** Screen pixels for each map unit. */
  pixelsPerUnit: number;
  onSelect: (id: string) => void;
}

/** The roads or the railways over the country. It loads with their lines, when a level needs them. */
export function MapNetworkLines({ network, flash, pixelsPerUnit, onSelect }: MapNetworkLinesProps) {
  if (network.kind === "railways") {
    return <Railways network={network} pixelsPerUnit={pixelsPerUnit} onSelect={onSelect} />;
  }

  return (
    <Roads network={network} flash={flash} pixelsPerUnit={pixelsPerUnit} onSelect={onSelect} />
  );
}

interface RoadsProps extends Omit<MapNetworkLinesProps, "network"> {
  network: Extract<MapNetwork, { kind: "roads" }>;
}

const DRAWN_LAST = ["missed", "learning", "weak", "known", "found", "target", "guess", "revealed"];

function Roads({ network, flash, pixelsPerUnit, onSelect }: RoadsProps) {
  // Roads share stretches: an answered one lies over the others, and the one asked over all.
  const roads = network.roads
    .flatMap(({ id, state }) => {
      const [road, line] = [roadById(id), roadLine(id)];
      return road && line ? [{ road, line, state }] : [];
    })
    .toSorted((a, b) => DRAWN_LAST.indexOf(a.state) - DRAWN_LAST.indexOf(b.state));
  const lines = roads.map(({ road, line }) => ({
    id: road.id,
    kind: road.kind,
    stretches: line.stretches,
  }));

  /** In the menu no road is asked for: where several share the way, the widest is meant. */
  function widestAt(at: Point, reach: number) {
    for (const kind of ROAD_KINDS) {
      const hit = nearestLine(
        lines.filter((line) => line.kind === kind),
        null,
        at,
        reach * BOTH_HIT,
      );
      if (hit) {
        return hit;
      }
    }

    return nearestLine(lines, null, at, reach);
  }

  const signs = roads
    .filter(({ road }) => network.labels.includes(road.id))
    .map(({ road, line: { middle } }) => ({
      id: road.id,
      road,
      middle,
      x: middle[0] * pixelsPerUnit,
      y: middle[1] * pixelsPerUnit,
      width: signWidth(road.ref),
      height: SIGN_HEIGHT,
    }))
    // The latest answer first: it always has its sign.
    .toSorted((a, b) => network.labels.indexOf(b.id) - network.labels.indexOf(a.id));
  const room = labelsWithRoom(signs);

  return (
    <>
      <g>
        {roads.map(({ road, line, state }) => (
          <path
            key={road.id}
            className="map-road"
            data-id={road.id}
            d={line.path}
            data-kind={road.kind}
            data-state={state}
            data-flash={flash?.regionId === road.id ? `${flash.kind}-${flash.nonce % 2}` : null}
          />
        ))}
      </g>
      {network.picking && (
        <SnapPicker
          nearest={(at, reach) =>
            network.asked ? nearestLine(lines, network.asked, at, reach) : widestAt(at, reach)
          }
          pixelsPerUnit={pixelsPerUnit}
          onPick={onSelect}
        />
      )}
      {signs
        .filter(({ id }) => room.has(id))
        .map(({ id, road, middle, width }) => (
          <MapSign key={id} at={middle} width={width} kind={road.kind} text={road.ref} />
        ))}
    </>
  );
}
