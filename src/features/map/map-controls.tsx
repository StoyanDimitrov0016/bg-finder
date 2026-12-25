import { Minus, Plus, Scan } from "lucide-react";

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
}

export function MapControls({ onZoomIn, onZoomOut, onReset }: MapControlsProps) {
  const button =
    "grid size-9 place-items-center text-foreground/85 transition hover:bg-foreground/10 hover:text-foreground";

  return (
    <div className="glass short:hidden absolute top-1/2 right-3 flex -translate-y-1/2 flex-col overflow-hidden rounded-xl max-sm:hidden">
      <button type="button" className={button} onClick={onZoomIn} aria-label="Zoom in">
        <Plus className="size-4" />
      </button>
      <button type="button" className={button} onClick={onZoomOut} aria-label="Zoom out">
        <Minus className="size-4" />
      </button>
      <button type="button" className={button} onClick={onReset} aria-label="Reset view">
        <Scan className="size-4" />
      </button>
    </div>
  );
}
