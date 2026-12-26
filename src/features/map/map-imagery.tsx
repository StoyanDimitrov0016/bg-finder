import { useRef, useState } from "react";
import { bordersFor } from "~/data/borders";
import type { Box } from "~/game/view";
import { MAX_TILE_RETRIES, TILE_RETRY_MS } from "~/features/satellite/imagery-source";
import type { ImageryHealth } from "~/features/satellite/use-imagery-health";
import { COARSE_TILES, FINE_TILES, type MapTile, overlap } from "./map-tiles";

/** From this many screen pixels for each map unit on, the finer tiles show. */
const FINE_FROM = 1.3;

/** After the quick retries, a missing tile is asked for this often. */
const KEEP_ASKING_MS = 10_000;

const FADE_MS = 400;

interface MapImageryProps {
  pixelsPerUnit: number;
  /** The part of the map on screen. */
  onScreen: Box | null;
  /** See useImageryHealth. */
  report: ImageryHealth["report"];
}

/** Bulgaria from space, under the borders: something to aim a pin by. */
export function MapImagery({ pixelsPerUnit, onScreen, report }: MapImageryProps) {
  const someLoaded = useRef(false);
  const closeUp = pixelsPerUnit * window.devicePixelRatio >= FINE_FROM;
  // Only what's in sight: the server drops connections when asked for too much at once.
  const fine = closeUp && onScreen ? FINE_TILES.filter(({ box }) => overlap(box, onScreen)) : [];

  function handleLoad() {
    someLoaded.current = true;
    report(true);
  }

  // One missing piece is only a dark patch until it comes; all of them are a missing map.
  function handleGiveUp() {
    if (!someLoaded.current) {
      report(false);
    }
  }

  return (
    <g className="map-imagery" clipPath="url(#country)">
      <clipPath id="country">
        <path d={bordersFor(false).country} />
      </clipPath>
      {COARSE_TILES.map((tile) => (
        <Tile key={tile.url} tile={tile} onLoad={handleLoad} onGiveUp={handleGiveUp} />
      ))}
      {fine.map((tile) => (
        <Tile key={tile.url} tile={tile} onLoad={handleLoad} onGiveUp={handleGiveUp} />
      ))}
    </g>
  );
}

interface TileProps {
  tile: MapTile;
  onLoad: () => void;
  /** The quick retries didn't help; it is still asked for now and then. */
  onGiveUp: () => void;
}

function Tile({ tile, onLoad, onGiveUp }: TileProps) {
  const [attempt, setAttempt] = useState(0);

  function tryAgain() {
    const soon = attempt < MAX_TILE_RETRIES;
    if (!soon) {
      onGiveUp();
    }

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
      // Each piece fades in as it comes, instead of appearing as a square.
      onLoad={({ currentTarget }) => {
        currentTarget.animate({ opacity: [0, 1] }, FADE_MS);
        onLoad();
      }}
      onError={tryAgain}
    />
  );
}
