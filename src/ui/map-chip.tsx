import type { ReactNode } from "react";
import { keepFocus } from "~/lib/keep-focus";

interface MapChipProps {
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * A pill button in a map's top-left corner (zoom out on the satellite image, the towns on the
 * pin map, the metro map's style). Its z-index sits above Leaflet's panes and controls.
 */
export function MapChip({ icon, children, onClick, disabled = false }: MapChipProps) {
  return (
    // The wrapper catches the presses a disabled button lets through, or they'd reach the map.
    <div className="absolute top-3 left-3 z-1000" onMouseDown={keepFocus}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="border-foreground/15 bg-card/85 text-foreground hover:bg-card flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium backdrop-blur-md transition [&>svg]:size-4"
      >
        {icon}
        {children}
      </button>
    </div>
  );
}
