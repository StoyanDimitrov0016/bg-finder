// The map build's untyped dependencies, typed only as far as build-map.ts uses them.

declare module "mapshaper" {
  const mapshaper: {
    applyCommands: (
      commands: string,
      input: Record<string, string>,
    ) => Promise<Record<string, string | Uint8Array>>;
  };
  export default mapshaper;
}

declare module "polylabel" {
  export default function polylabel(
    polygon: number[][][],
    precision?: number,
  ): [number, number] & { distance: number };
}
