import type { Mode, Settings } from "~/game/state";
import type { MessageKey, Translate } from "~/lib/i18n";

type Level = Settings["level"];

const REGION_HINTS = {
  find: "modeFindHint",
  name: "modeNameHint",
  all: "modeAllHint",
  route: "modeRouteHint",
  compare: "compareHint",
  estimate: "estimateHint",
} as const;

const STATION_HINTS = {
  find: "stationFindHint",
  name: "stationNameHint",
  all: "stationAllHint",
  route: "stationRouteHint",
} as const;

/** Each mode's one-line hint, as it reads on each level. */
const MODE_HINTS: Record<Level, Partial<Record<Mode, MessageKey>>> = {
  provinces: REGION_HINTS,
  municipalities: REGION_HINTS,
  plates: { find: "plateFindHint", name: "plateNameHint", all: "plateAllHint" },
  cities: {
    find: "cityFindHint",
    name: "cityNameHint",
    both: "cityBothHint",
    all: "cityAllHint",
    compare: "compareHint",
    estimate: "estimateHint",
  },
  roads: { find: "roadFindHint", name: "roadNameHint" },
  trains: STATION_HINTS,
  metro: STATION_HINTS,
  rivers: { find: "natureFindHint", name: "riverNameHint", all: "modeAllHint" },
  mountains: { find: "natureFindHint", name: "mountainNameHint", all: "modeAllHint" },
};

/** Each mode's name, as a key of the interface strings. */
export const MODE_TITLES = {
  find: "modeFind",
  name: "modeName",
  all: "modeAll",
  route: "modeRoute",
  both: "modeBoth",
  compare: "modeCompare",
  estimate: "modeEstimate",
} as const satisfies Record<Mode, MessageKey>;

/** The hint for a mode on a level, as the menu's list writes it under its name. */
export function modeHint(level: Level, mode: Mode, t: Translate) {
  const key = MODE_HINTS[level][mode];
  return key ? t(key) : "";
}
