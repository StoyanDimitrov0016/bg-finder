import type { Strings } from "~/lib/i18n";
import type { Settings } from "./state";

type StringKey = keyof Strings;

/** The answer field's placeholder, as a key of the interface strings. */
export function placeholderKey({ level, mode }: Settings): StringKey {
  if (level === "cities") {
    return mode === "all" ? "allPlaceholder" : "cityPlaceholder";
  }

  if (level === "plates") {
    return "platePlaceholder";
  }

  if (mode === "route") {
    return level === "metro" ? "stationRoutePlaceholder" : "routePlaceholder";
  }

  if (level === "metro" && mode !== "all") {
    return "stationPlaceholder";
  }

  return mode === "all" ? "allPlaceholder" : "namePlaceholder";
}

/** The caption over a "find" or "name" question, as a key of the interface strings. */
export function questionTitleKey({ level, mode }: Settings): StringKey {
  if (level === "plates") {
    return mode === "find" ? "platePrompt" : "plateNamePrompt";
  }

  if (level === "metro") {
    return mode === "find" ? "stationFindPrompt" : "stationNamePrompt";
  }

  return mode === "find" ? "findPrompt" : "namePrompt";
}
