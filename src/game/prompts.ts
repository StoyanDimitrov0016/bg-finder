import type { MessageKey } from "~/lib/i18n";
import type { Settings } from "./state";

type StringKey = MessageKey;

/** The answer field's placeholder, as a key of the interface strings. */
export function placeholderKey({ level, mode }: Settings): StringKey {
  if (level === "cities") {
    return mode === "all" ? "allPlaceholder" : "cityPlaceholder";
  }

  if (level === "plates") {
    return "platePlaceholder";
  }

  if (level === "roads") {
    return "roadPlaceholder";
  }

  if (level === "rivers" || level === "mountains") {
    return mode === "all" ? "allPlaceholder" : "naturePlaceholder";
  }

  const station = level === "metro" || level === "trains";
  if (mode === "route") {
    return station ? "stationRoutePlaceholder" : "routePlaceholder";
  }

  if (station && mode !== "all") {
    return "stationPlaceholder";
  }

  return mode === "all" ? "allPlaceholder" : "namePlaceholder";
}

/** The caption over a "find" or "name" question, as a key of the interface strings. */
export function questionTitleKey({ level, mode }: Settings): StringKey {
  if (level === "plates") {
    return mode === "find" ? "platePrompt" : "plateNamePrompt";
  }

  if (level === "roads") {
    return mode === "find" ? "roadFindPrompt" : "roadNamePrompt";
  }

  if (level === "rivers") {
    return mode === "find" ? "riverFindPrompt" : "riverNamePrompt";
  }

  if (level === "mountains") {
    return mode === "find" ? "mountainFindPrompt" : "mountainNamePrompt";
  }

  if (level === "metro" || level === "trains") {
    return mode === "find" ? "stationFindPrompt" : "stationNamePrompt";
  }

  return mode === "find" ? "findPrompt" : "namePrompt";
}
