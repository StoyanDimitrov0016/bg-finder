import { roadById } from "~/data/transport";
import { roadLine, tracks } from "~/data/transport-paths";
import type { MapNetwork, MapView } from "~/game/view";
import { labelsWithRoom } from "./label-room";

interface MapNetworkLinesProps {
  network: MapNetwork;
  flash: MapView["flash"];
  /** Screen pixels for each map unit. */
  pixelsPerUnit: number;
  onSelect: (id: string) => void;
}

/** The roads or the railways over the country. It loads with their lines, when a level needs them. */
export function MapNetworkLines({ network, flash, pixelsPerUnit, onSelect }: MapNetworkLinesProps) {
  if (network.kind === "railways") {
    return <Railways travelled={network.travelled} />;
  }

  return (
    <Roads network={network} flash={flash} pixelsPerUnit={pixelsPerUnit} onSelect={onSelect} />
  );
}

function Railways({ travelled }: { travelled: string[] }) {
  const known = new Set(travelled);

  return (
    <g>
      {tracks.map(({ ends, path }) => (
        <path
          key={ends.join()}
          className="map-track"
          d={path}
          data-travelled={ends.every((id) => known.has(id)) ? "" : null}
        />
      ))}
    </g>
  );
}

interface RoadsProps extends Omit<MapNetworkLinesProps, "network"> {
  network: Extract<MapNetwork, { kind: "roads" }>;
}

const DRAWN_LAST = ["missed", "learning", "weak", "known", "found", "target"];

function Roads({ network, flash, pixelsPerUnit, onSelect }: RoadsProps) {
  // Roads share stretches: an answered one lies over the others, and the one asked over all.
  const roads = network.roads
    .flatMap(({ id, state }) => {
      const [road, line] = [roadById(id), roadLine(id)];
      return road && line ? [{ road, line, state }] : [];
    })
    .toSorted((a, b) => DRAWN_LAST.indexOf(a.state) - DRAWN_LAST.indexOf(b.state));
  const isAsked = (id: string) => Number(id === network.asked);
  const reach = roads.toSorted((a, b) => isAsked(a.road.id) - isAsked(b.road.id));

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
            d={line.path}
            data-kind={road.kind}
            data-state={state}
            data-flash={flash?.regionId === road.id ? `${flash.kind}-${flash.nonce % 2}` : null}
          />
        ))}
      </g>
      {network.picking && (
        <g>
          {reach.map(({ road, line }) => (
            <path
              key={road.id}
              className="map-road-reach"
              d={line.path}
              data-id={road.id}
              onClick={() => onSelect(road.id)}
            />
          ))}
        </g>
      )}
      {signs
        .filter(({ id }) => room.has(id))
        .map(({ id, road, middle, width }) => (
          <g
            key={id}
            className="map-road-sign"
            data-kind={road.kind}
            style={{
              transform: `translate(${middle[0]}px, ${middle[1]}px) scale(calc(1 / (var(--k, 1) * var(--s, 1))))`,
            }}
          >
            <rect x={-width / 2} y={-SIGN_HEIGHT / 2} width={width} height={SIGN_HEIGHT} rx={3} />
            <text>{road.ref}</text>
          </g>
        ))}
    </>
  );
}

const SIGN_HEIGHT = 17;

function signWidth(ref: string) {
  return ref.length * 8 + 9;
}
