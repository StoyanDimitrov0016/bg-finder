import { useState } from "react";
import { bordersFor } from "~/data/borders";
import type { Box } from "~/game/view";
import { MAX_TILE_RETRIES, TILE_RETRY_MS } from "~/features/satellite/imagery-source";
import { COARSE_TILES, FINE_TILES, type MapTile, overlap } from "./map-tiles";

/** From this many screen pixels for each map unit on, the finer tiles show. */
const FINE_FROM = 1.3;

/** After the quick retries, a missing tile is asked for this often. */
const KEEP_ASKING_MS = 10_000;

interface MapImageryProps {
  pixelsPerUnit: number;
  /** The part of the map on screen. */
  onScreen: Box | null;
}

/** Bulgaria from space, under the borders: something to aim a pin by. */
export function MapImagery({ pixelsPerUnit, onScreen }: MapImageryProps) {
  const closeUp = pixelsPerUnit * window.devicePixelRatio >= FINE_FROM;
  // Only what's in sight: the server drops connections when asked for too much at once.
  const fine = closeUp && onScreen ? FINE_TILES.filter(({ box }) => overlap(box, onScreen)) : [];

  return (
    <g className="map-imagery" clipPath="url(#country)">
      <clipPath id="country">
        <path d={bordersFor(false).country} />
      </clipPath>
      {COARSE_TILES.map((tile) => (
        <Tile key={tile.url} tile={tile} />
      ))}
      {fine.map((tile) => (
        <Tile key={tile.url} tile={tile} />
      ))}
    </g>
  );
}

function Tile({ tile }: { tile: MapTile }) {
  const [attempt, setAttempt] = useState(0);

  function tryAgain() {
    const soon = attempt < MAX_TILE_RETRIES;
    const wait = soon ? TILE_RETRY_MS * (attempt + 1) : KEEP_ASKING_MS;
    setTimeout(() => setAttempt(attempt + 1), wait);
  }

  return (
    <image
      href={attempt > 0 ? `${tile.url}?retry=${attempt}` : tile.url}
      width={1}
      height={1}
      preserveAspectRatio="none"
      transform={tile.transform}
      onError={tryAgain}
    />
  );
}
