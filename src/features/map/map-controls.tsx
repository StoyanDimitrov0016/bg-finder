import { Minus, Plus, Scan } from "lucide-react";
import { Button } from "~/ui/button";

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export function MapControls({ onZoomIn, onZoomOut, onReset }: MapControlsProps) {
  return (
    <div className="glass short:hidden absolute top-1/2 right-3 flex -translate-y-1/2 flex-col overflow-hidden rounded-xl max-sm:hidden">
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-none"
        onClick={onZoomIn}
        aria-label="Zoom in"
      >
        <Plus />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-none"
        onClick={onZoomOut}
        aria-label="Zoom out"
      >
        <Minus />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-9 rounded-none"
        onClick={onReset}
        aria-label="Reset view"
      >
        <Scan />
      </Button>
    </div>
  );
}
