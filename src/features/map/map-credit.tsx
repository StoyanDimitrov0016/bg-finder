import { Info } from "lucide-react";
import { useLang } from "~/lib/lang-context";

/**
 * Whose data the country is drawn from, folded behind an icon in the window's corner:
 * OpenStreetMap's licence asks for it. Where the dock fills that corner, the icon sits by the
 * dock's edge instead. The Leaflet maps carry their own.
 */
export function MapCredit() {
  const { t } = useLang();

  return (
    <details className="text-muted-foreground keyboard:hidden short:right-[calc(var(--dock-w)+0.25rem)] short:bottom-1.5 absolute right-1.5 bottom-[calc(max(var(--dock-h),var(--sheet-h,0px))+0.875rem)] text-xs md:bottom-1.5">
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
  );
}
