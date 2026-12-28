import { railNumber } from "~/data/rail-lines";
import { regionById, regionName } from "~/data/regions";
import { placeCount, questionCount, timeLimitsFor } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Lang, Translate } from "~/lib/i18n";
import { MODE_TITLES } from "./mode-hints";

/** The chosen provinces: the one by name, several by how many. */
export function provincesLabel({ provinces }: Settings, lang: Lang, t: Translate) {
  const only = provinces.length === 1 && provinces[0] ? regionById(provinces[0]) : null;
  if (only) {
    return t("onePicked", { name: regionName(only, lang) });
  }

  return t("provincesPicked", { count: provinces.length });
}

function areaLabel(settings: Settings, lang: Lang, t: Translate) {
  if (settings.level === "municipalities" && settings.provinces.length > 0) {
    return provincesLabel(settings, lang, t);
  }

  if (settings.level === "metro" && settings.lines.length > 0) {
    return settings.lines.join(", ");
  }

  if (settings.level === "roads" && settings.roads.length > 0) {
    return settings.roads.map((kind) => t(kind)).join(", ");
  }

  if (settings.level === "trains" && settings.railways.length > 0) {
    const lines = settings.railways.map(railNumber).join(", ");
    return t("railLinesPicked", { count: settings.railways.length, lines });
  }

  return settings.level === "cities" ? `${settings.minPopulation / 1000}k+` : t("allOfThem");
}

/** A game in a few words, for a room's guests, who can't see the host's menu. */
export function describeGame(settings: Settings, lang: Lang, t: Translate) {
  const limit = timeLimitsFor(settings).length > 0 ? settings.timeLimit : null;
  const asks = settings.mode !== "all" && settings.mode !== "route";
  const questions = questionCount(settings);
  const round = asks && questions < placeCount(settings) ? questions : null;
  return {
    title: `${t(settings.level)}: ${t(MODE_TITLES[settings.mode])}`,
    detail: [
      `${areaLabel(settings, lang, t)}: ${placeCount(settings)}`,
      round ? t("questionCount", { count: round }) : null,
      limit ? `${limit / 60}′` : null,
    ]
      .filter((part) => part !== null)
      .join(", "),
  };
}
