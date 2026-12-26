import { RAIL_LINES, type RailLine, railNumber } from "~/data/rail-lines";
import { railEnds, trainStationById, trainStationsFor } from "~/data/transport";
import { type Track, tracks } from "~/data/transport-paths";
import { shortestPath } from "~/game/graph";
import type { MapNetwork } from "~/game/view";
import { MapSign, signWidth } from "./map-sign";
import { nearestLine } from "./nearest";
import { SnapPicker } from "./snap-picker";

function isOn(track: Track, line: RailLine) {
  return track.ends.every((id) => trainStationById(id)?.lines.includes(line));
}

/**
 * Each main line's tracks, and where its number stands: between its two ends rather than on a
 * branch, on the longest track no other line shares.
 */
const railLines = RAIL_LINES.map((id) => {
  const own = tracks.filter((track) => isOn(track, id));
  const [from, to] = railEnds(id);
  const pool = new Set(trainStationsFor([id]).map((station) => station.id));
  const along = new Set(shortestPath(from, to, pool));
  const alone = own.filter((track) => {
    const shared = RAIL_LINES.some((other) => other !== id && isOn(track, other));
    return !shared && track.ends.every((end) => along.has(end));
  });
  const longest = alone
    .flatMap((track) => track.line.stretches)
    .reduce((a, b) => (b.length > a.length ? b : a));
  return {
    id,
    stretches: own.flatMap((track) => track.line.stretches),
    middle: longest[Math.floor(longest.length / 2)] ?? [0, 0],
  };
});

interface RailwaysProps {
  network: Extract<MapNetwork, { kind: "railways" }>;
  pixelsPerUnit: number;
  onSelect: (id: string) => void;
}

/** The railway: every track, those in play stronger. In the menu its main lines can be picked. */
export function Railways({ network, pixelsPerUnit, onSelect }: RailwaysProps) {
  const { picked } = network;
  const travelled = new Set(network.travelled);
  const inPlay = new Set(network.stations);

  function stateOf({ ends }: Track) {
    if (!ends.every((id) => inPlay.has(id))) {
      return "muted";
    }

    return picked && picked.length > 0 ? "picked" : "idle";
  }

  return (
    <>
      <g>
        {tracks.map((track) => (
          <path
            key={track.ends.join()}
            className="map-track"
            d={track.line.path}
            data-state={stateOf(track)}
            data-travelled={track.ends.every((id) => travelled.has(id)) ? "" : null}
          />
        ))}
      </g>
      {picked && (
        <>
          <SnapPicker
            nearest={(at, reach) => nearestLine(railLines, null, at, reach)}
            pixelsPerUnit={pixelsPerUnit}
            onPick={onSelect}
          />
          {railLines.map(({ id, middle }) => (
            <MapSign
              key={id}
              at={middle}
              width={signWidth(railNumber(id))}
              kind="railway"
              text={railNumber(id)}
              off={picked.length > 0 && !picked.includes(id)}
            />
          ))}
        </>
      )}
    </>
  );
}
