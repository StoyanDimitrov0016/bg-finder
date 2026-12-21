import { lines } from "~/data/metro";

interface MetroLegendProps {
  label: string;
}

/** Which colour is which line: a metro sign, then M1 to M4 with their colours. */
export function MetroLegend({ label }: MetroLegendProps) {
  return (
    <ul
      aria-label={label}
      className="glass pointer-events-none absolute bottom-3 left-3 z-1000 flex items-center gap-2.5 rounded-full py-1 pr-3 pl-1 text-xs font-semibold text-slate-100"
    >
      <span
        aria-hidden="true"
        className="grid size-6 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-900"
      >
        M
      </span>
      {lines.map((line) => (
        <li key={line.id} className="flex items-center gap-1">
          <span className="h-1 w-3.5 rounded-full" style={{ backgroundColor: line.color }} />
          {line.id}
        </li>
      ))}
    </ul>
  );
}
