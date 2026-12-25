import { curved, junctionsOf } from "./curves";
import { OUTLINE_PATH, type Region, municipalities, provinces } from "./regions";

/** The curves of one map: its regions' borders, by id, and the country's. */
export interface Borders {
  country: string;
  regions: Map<string, string>;
}

/** `meeting` are the smallest regions drawn: the borders stay put where those meet. */
function bordersOf(drawn: Region[], meeting: Region[]): Borders {
  const junctions = junctionsOf(meeting.map((region) => region.path));
  return {
    country: curved(OUTLINE_PATH, junctions),
    regions: new Map(drawn.map((region) => [region.id, curved(region.path, junctions)])),
  };
}

const provinceBorders = bordersOf(provinces, provinces);
let municipalityBorders: Borders | null = null;

/**
 * The provinces alone, or with the municipalities, where a province's border also has to follow
 * the smaller ones along it. Those are many, so they're only made for the level that shows them.
 */
export function bordersFor(showMunicipalities: boolean): Borders {
  if (!showMunicipalities) {
    return provinceBorders;
  }

  municipalityBorders ??= bordersOf([...provinces, ...municipalities], municipalities);
  return municipalityBorders;
}
