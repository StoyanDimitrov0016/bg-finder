import type { ReactNode } from "react";
import { keepFocus } from "~/lib/keep-focus";
import { Button } from "./button";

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
      <Button variant="chip" size="sm" className="py-1.5" onClick={onClick} disabled={disabled}>
        {icon}
        {children}
      </Button>
    </div>
  );
}
