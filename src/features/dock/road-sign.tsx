import type { Road } from "~/data/transport";

interface RoadSignProps {
  road: Road;
  /** Only its colour and letter: roads of two kinds can share the same way. */
  hideNumber: boolean;
}

/** A road's number as its signs show it: green for motorways and European roads, blue for the rest. */
export function RoadSign({ road, hideNumber }: RoadSignProps) {
  return (
    <span
      className="bg-sign-green data-[kind=national]:bg-sign-blue rounded-md px-2.5 py-0.5 text-white tabular-nums ring-2 ring-white/90 ring-inset"
      data-kind={road.kind}
    >
      {hideNumber ? road.ref.replace(/\d+/u, "?") : road.ref}
    </span>
  );
}
