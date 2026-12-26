import { type MetroLine, lines } from "~/data/metro";

interface MetroLegendProps {
  label: string;
  /** The lines in play; the others are faded. */
  playing: MetroLine[];
  /** In the menu, a press adds or drops a line. */
  onToggle: ((line: MetroLine) => void) | null;
}

/** Which colour is which line: a metro sign, then M1 to M4 below it with their colours. */
export function MetroLegend({ label, playing, onToggle }: MetroLegendProps) {
  return (
    <ul
      aria-label={label}
      className="glass keyboard:hidden text-foreground pointer-events-none absolute top-3 right-3 z-1000 flex flex-col items-start gap-1.5 rounded-2xl p-2 pr-3 text-xs font-semibold"
    >
      <span
        aria-hidden="true"
        className="bg-foreground text-background grid size-6 place-items-center rounded-full text-sm font-bold"
      >
        M
      </span>
      {lines.map((line) => (
        <li
          key={line.id}
          className="data-off:opacity-50"
          data-off={playing.includes(line.id) ? null : ""}
        >
          <button
            type="button"
            disabled={!onToggle}
            aria-pressed={onToggle ? playing.includes(line.id) : undefined}
            onClick={() => onToggle?.(line.id)}
            className="tap-area hover:bg-foreground/8 pointer-events-auto flex items-center gap-1 rounded-md disabled:opacity-100"
          >
            <span className="h-1 w-3.5 rounded-full" style={{ backgroundColor: line.color }} />
            {line.id}
          </button>
        </li>
      ))}
    </ul>
  );
}
