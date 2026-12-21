import { lines } from "~/data/metro";

interface MetroLegendProps {
  label: string;
}

/** Which colour is which line: a metro sign, then M1 to M4 below it with their colours. */
export function MetroLegend({ label }: MetroLegendProps) {
  return (
    <ul
      aria-label={label}
      className="glass pointer-events-none absolute top-3 right-3 z-1000 flex flex-col items-start gap-1.5 rounded-2xl p-2 pr-3 text-xs font-semibold text-slate-100"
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
