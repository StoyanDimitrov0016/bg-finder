import type { ReactNode } from "react";
import { keepFocus } from "~/lib/keep-focus";
import { Button } from "./button";

interface MapChipProps {
  icon: ReactNode;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
  /** Says that pressing it takes a try; a red dot, like a used one's, shows it. */
  cost?: string;
}

/**
 * A pill button in a map's top-left corner (zoom out on the satellite image, the towns on the
 * pin map, the metro map's style). Its z-index sits above Leaflet's panes and controls.
 */
export function MapChip({ icon, children, onClick, disabled = false, cost }: MapChipProps) {
  return (
    // The wrapper catches the presses a disabled button lets through, or they'd reach the map.
    <div className="absolute top-3 left-3 z-1000" onMouseDown={keepFocus}>
      <Button
        variant="chip"
        size="sm"
        className="py-1.5"
        onClick={onClick}
        disabled={disabled}
        title={cost}
        aria-description={cost}
      >
        {icon}
        {children}
        {cost && (
          <span aria-hidden="true" className="flex items-center gap-1 tabular-nums opacity-80">
            −1
            <span className="bg-bad size-2 rounded-full" />
          </span>
        )}
      </Button>
    </div>
  );
}
