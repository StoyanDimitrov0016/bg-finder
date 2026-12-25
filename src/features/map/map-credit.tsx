import { Info } from "lucide-react";
import type { CSSProperties } from "react";
import { MAP_HEIGHT, MAP_WIDTH } from "~/data/regions";
import { useLang } from "~/lib/lang-context";

/**
 * Whose data the map is drawn from, folded behind an icon in the corner of the drawing: OpenStreetMap's licence
 * asks for it. The Leaflet maps carry their own.
 */
export function MapCredit() {
  const { t } = useLang();

  return (
    // The same box the country is drawn in: as big as fits the pane, in the middle of it.
    <div
      className="pointer-events-none absolute inset-0 m-auto aspect-(--ratio) w-[min(100cqw,100cqh*var(--ratio))]"
      style={{ "--ratio": MAP_WIDTH / MAP_HEIGHT } as CSSProperties}
    >
      <details className="text-muted-foreground keyboard:hidden pointer-events-auto absolute right-3 bottom-0 text-xs">
        <summary
          aria-label={t("mapData")}
          title={t("mapData")}
          className="tap-area hover:text-foreground z-10 grid size-8 cursor-pointer list-none place-items-center rounded-full [&::-webkit-details-marker]:hidden"
        >
          <Info className="size-4" />
        </summary>
        <p className="glass absolute inset-y-0 right-0 flex items-center rounded-full pr-8 pl-3 whitespace-nowrap">
          {t("sources")}
        </p>
      </details>
    </div>
  );
}
