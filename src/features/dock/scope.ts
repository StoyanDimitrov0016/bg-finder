import { CITY_TIERS } from "~/data/city-tiers";
import { lines } from "~/data/metro";
import { placeName } from "~/data/places";
import { RAIL_LINES, RAIL_VIA, type RailLine, railNumber } from "~/data/rail-lines";
import { type Level, provinces, regionName } from "~/data/regions";
import { ROAD_KINDS } from "~/data/road-kinds";
import { railEnds } from "~/data/transport";
import { toggleLine, toggleProvince, toggleRailway, toggleRoads } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Lang, Translate } from "~/lib/i18n";

/** The option that brings every place back. */
export const ALL = "all";

/** Says how many places are in play. */
export const PLACE_COUNTS = {
  provinces: "provinceCount",
  municipalities: "municipalityCount",
  cities: "cityCount",
  plates: "plateCount",
  roads: "roadCount",
  trains: "stationCount",
  metro: "stationCount",
  rivers: "riverCount",
  mountains: "mountainCount",
} as const satisfies Record<Level, string>;

/** Something a game can be narrowed down to. */
interface ScopeItem {
  id: string;
  name: string;
  hint?: string;
  /** A railway line's, which also marks it on the map. */
  number?: string;
  /** The colour the map draws it in. */
  color?: string;
  picked: boolean;
  /** Adds it to what is played, or takes it out; where only one is chosen, chooses it. */
  change: Partial<Settings>;
}

export interface Scope {
  label: string;
  multiple: boolean;
  items: ScopeItem[];
  /** Everything, which is also what no choice means. */
  all: { name: string; change: Partial<Settings> } | null;
}

/** Two lines run from Sofia to Varna: a town on the way tells them apart. */
function viaOf(line: RailLine, lang: Lang, t: Translate) {
  const via = RAIL_VIA[line];
  return via ? t("via", { place: placeName(via, lang) }) : "";
}

/** What a level lets the player choose its places by; null where it plays them all. */
export function scopeOf(settings: Settings, lang: Lang, t: Translate): Scope | null {
  switch (settings.level) {
    case "municipalities": {
      return {
        label: t("provinces"),
        multiple: true,
        all: { name: t("wholeCountry"), change: { provinces: [] } },
        items: provinces
          .map((province) => ({
            id: province.id,
            name: regionName(province, lang),
            picked: settings.provinces.includes(province.id),
            change: toggleProvince(settings, province.id),
          }))
          .toSorted((a, b) => a.name.localeCompare(b.name, lang)),
      };
    }
    case "trains": {
      return {
        label: t("railLines"),
        multiple: true,
        all: { name: t("allLines"), change: { railways: [] } },
        items: RAIL_LINES.map((line) => ({
          id: line,
          name: railEnds(line)
            .map((id) => placeName(id, lang))
            .join(" – "),
          number: railNumber(line),
          hint: viaOf(line, lang, t),
          picked: settings.railways.includes(line),
          change: toggleRailway(settings, line),
        })),
      };
    }
    case "metro": {
      return {
        label: t("metroLines"),
        multiple: true,
        all: { name: t("allLines"), change: { lines: [] } },
        items: lines.map(({ id, color }) => ({
          id,
          name: id,
          color,
          picked: settings.lines.includes(id),
          change: toggleLine(settings, id),
        })),
      };
    }
    case "roads": {
      return {
        label: t("roads"),
        multiple: true,
        all: { name: t("allRoads"), change: { roads: [] } },
        items: ROAD_KINDS.map((kind) => ({
          id: kind,
          name: t(kind),
          picked: settings.roads.includes(kind),
          change: toggleRoads(settings, kind),
        })),
      };
    }
    case "cities": {
      return {
        label: t("population"),
        multiple: false,
        all: null,
        items: CITY_TIERS.map((tier) => ({
          id: String(tier),
          name: `${tier / 1000}k+`,
          picked: settings.minPopulation === tier,
          change: { minPopulation: tier },
        })),
      };
    }
    default: {
      return null;
    }
  }
}
