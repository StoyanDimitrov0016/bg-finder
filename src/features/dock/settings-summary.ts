import { regionById, regionName } from "~/data/regions";
import { placeCount, roundOf, timeLimitsFor } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Lang, Strings } from "~/lib/i18n";
import { MODE_TITLES } from "./mode-hints";

/** The chosen provinces: the one by name, several by how many. */
export function provincesLabel({ provinces }: Settings, lang: Lang, t: Strings) {
  const only = provinces.length === 1 && provinces[0] ? regionById(provinces[0]) : null;
  if (only) {
    return `${regionName(only, lang)} (${t.onePicked})`;
  }

  return `${provinces.length} ${t.provincesPicked}`;
}

function areaLabel(settings: Settings, lang: Lang, t: Strings) {
  if (settings.level === "municipalities" && settings.provinces.length > 0) {
    return provincesLabel(settings, lang, t);
  }

  if (settings.level === "metro" && settings.lines.length > 0) {
    return settings.lines.join(", ");
  }

  return settings.level === "cities" ? `${settings.minPopulation / 1000}k+` : t.allOfThem;
}

/** A game in a few words, for a room's guests, who can't see the host's menu. */
export function describeGame(settings: Settings, lang: Lang, t: Strings) {
  const limit = timeLimitsFor(settings).length > 0 ? settings.timeLimit : null;
  const round = roundOf(settings);
  return {
    title: `${t[settings.level]}: ${t[MODE_TITLES[settings.mode]]}`,
    detail: [
      `${areaLabel(settings, lang, t)}: ${placeCount(settings)}`,
      round ? `${round} ${t.questions}` : null,
      limit ? `${limit / 60}′` : null,
    ]
      .filter((part) => part !== null)
      .join(", "),
  };
}
