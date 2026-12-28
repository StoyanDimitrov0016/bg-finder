import { placeName, populationOf } from "~/data/places";
import { plateLabel } from "~/data/plates";
import { type FeedbackKind, type GameState, PIN_RADIUS_KM, type Route } from "~/game/state";
import { routeFit } from "~/game/graph";
import { GameStateError } from "~/game/game.errors";
import type { Lang, Translate } from "~/lib/i18n";
import { formatNumber } from "~/lib/numbers";

export interface FeedbackLine {
  tone: "good" | "bad" | "info" | "muted";
  text: string;
  /** Stays until the next answer instead of fading. */
  sticky: boolean;
  nonce: number;
}

/** What shows an answer, until the next question. */
const REVEALS = new Set<FeedbackKind>(["pinned", "estimated", "compared", "reveal"]);

/** A place's name, as messages show it: with its plate code when playing plates. */
function nameOf(id: string | null, state: GameState, lang: Lang) {
  const name = placeName(id, lang);
  return id && state.settings.level === "plates" ? `${name} (${plateLabel(id)})` : name;
}

/** How a pinned city round went: distance, the city, and the points it scored. */
function pinnedLine(state: GameState, lang: Lang, t: Translate, nonce: number): FeedbackLine {
  const id = state.feedback?.regionId ?? null;
  const result = id ? state.results[id] : undefined;
  // answerCity writes both, with the distance and points, before it shows this feedback.
  if (!id || result?.distanceKm === undefined || result.points === undefined) {
    throw new GameStateError("A pinned round's feedback came without its result");
  }

  const both = state.settings.mode === "both";
  const distance =
    result.distanceKm === 0 ? t("inCity") : t("km", { km: Math.round(result.distanceKm) });
  const name = nameOf(id, state, lang);
  const parts = [
    distance,
    both ? `${result.correct ? "✓" : "✗"} ${name}` : name,
    `+${result.points}`,
  ];

  let tone: FeedbackLine["tone"] = result.distanceKm <= PIN_RADIUS_KM ? "good" : "info";
  if (both && !result.correct) {
    tone = "bad";
  }

  return { tone, text: parts.join(", "), sticky: true, nonce };
}

/** How direct a route guess was: on a shortest path, one step off, or further. */
function routeTone(route: Route, regionId: string, t: Translate) {
  const fit = routeFit(route, regionId);
  if (fit === "onPath") {
    return { tone: "good", word: t("onPath") } as const;
  }

  if (fit === "near") {
    return { tone: "info", word: t("near") } as const;
  }

  return { tone: "muted", word: t("offPath") } as const;
}

/** The one line under the prompt that reacts to the last answer. */
export function feedbackLine(state: GameState, lang: Lang, t: Translate): FeedbackLine | null {
  const feedback = state.feedback;
  if (!feedback || state.phase !== "playing") {
    return null;
  }

  const name = nameOf(feedback.regionId, state, lang);
  const nonce = feedback.nonce;
  const mode = state.settings.mode;

  // A shown answer belongs to its round: once the next one starts, the line goes.
  const shownAnswer = REVEALS.has(feedback.kind);
  if (shownAnswer && !state.revealing) {
    return null;
  }

  if (feedback.kind === "pinned") {
    return pinnedLine(state, lang, t, nonce);
  }

  if (feedback.kind === "estimated" && feedback.regionId) {
    // The panel shows the real number, and the scale how far off the guess was.
    const result = state.results[feedback.regionId];
    const tone = result?.correct ? "good" : "info";
    return { tone, text: `+${result?.points ?? 0}`, sticky: true, nonce };
  }

  if (feedback.kind === "compared" && feedback.regionId) {
    const right = state.results[feedback.regionId]?.correct;
    const people = formatNumber(populationOf(feedback.regionId), lang);
    const text = t("numberOf", { name, people });
    return { tone: right ? "good" : "bad", text, sticky: true, nonce };
  }

  if (feedback.kind === "needPin") {
    return { tone: "info", text: t("needPin"), sticky: false, nonce };
  }

  if (feedback.kind === "right" && state.route && feedback.regionId) {
    const { tone, word } = routeTone(state.route, feedback.regionId, t);
    return { tone, text: `${name}: ${word}`, sticky: false, nonce };
  }

  if (feedback.kind === "right") {
    return {
      tone: "good",
      text: mode === "all" ? `✓ ${name}` : t("correct"),
      sticky: false,
      nonce,
    };
  }

  if (feedback.kind === "reveal" && mode === "estimate") {
    return null;
  }

  if (feedback.kind === "reveal") {
    return { tone: "info", text: t("itWas", { name }), sticky: true, nonce };
  }

  if (feedback.kind === "already") {
    return { tone: "info", text: t("alreadyFound", { name }), sticky: false, nonce };
  }

  if (feedback.kind === "unknown") {
    return { tone: "bad", text: t("unknownName"), sticky: false, nonce };
  }

  let text = t(mode === "find" ? "thatIs" : "notIt", { name });
  if (mode === "all") {
    text = t("notInGame", { name });
  }

  return { tone: "bad", text, sticky: false, nonce };
}
