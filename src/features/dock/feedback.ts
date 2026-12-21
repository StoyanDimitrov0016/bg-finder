import { placeName } from "~/data/places";
import { plateLabel } from "~/data/plates";
import { type Region, regionById, regionName } from "~/data/regions";
import { type GameState, PIN_RADIUS_KM, type Route } from "~/game/state";
import { routeFit } from "~/game/graph";
import { GameStateError } from "~/game/game.errors";
import type { Lang, Strings } from "~/lib/i18n";

export interface FeedbackLine {
  tone: "good" | "bad" | "info" | "muted";
  text: string;
  /** Stays until the next answer instead of fading. */
  sticky: boolean;
  nonce: number;
}

/** How a region is named in messages: with its plate code when playing plates. */
function describe(region: Region, state: GameState, lang: Lang) {
  const name = regionName(region, lang);
  return state.settings.level === "plates" ? `${plateLabel(region.id)} · ${name}` : name;
}

/** A region's, city's or station's name, as messages show it. */
function nameOf(id: string | null, state: GameState, lang: Lang) {
  const region = id ? regionById(id) : null;
  return region ? describe(region, state, lang) : placeName(id, lang);
}

/** How a pinned city round went: distance, the city, and the points it scored. */
function pinnedLine(state: GameState, lang: Lang, t: Strings, nonce: number): FeedbackLine {
  const id = state.feedback?.regionId ?? null;
  const result = id ? state.results[id] : undefined;
  // answerCity writes both, with the distance and points, before it shows this feedback.
  if (!id || result?.distanceKm === undefined || result.points === undefined) {
    throw new GameStateError("A pinned round's feedback came without its result");
  }

  const both = state.settings.mode === "both";
  const distance = result.distanceKm === 0 ? t.inCity : `${Math.round(result.distanceKm)} ${t.km}`;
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

  return { tone, text: parts.join(" · "), sticky: true, nonce };
}

/** How direct a route guess was: on a shortest path, one step off, or further. */
function routeTone(route: Route, regionId: string, t: Strings) {
  const fit = routeFit(route, regionId);
  if (fit === "onPath") {
    return { tone: "good", word: t.onPath } as const;
  }

  if (fit === "near") {
    return { tone: "info", word: t.near } as const;
  }

  return { tone: "muted", word: t.offPath } as const;
}

/** The one line under the prompt that reacts to the last answer. */
export function feedbackLine(state: GameState, lang: Lang, t: Strings): FeedbackLine | null {
  const feedback = state.feedback;
  if (!feedback || state.phase !== "playing") {
    return null;
  }

  const name = nameOf(feedback.regionId, state, lang);
  const nonce = feedback.nonce;
  const mode = state.settings.mode;

  // A shown answer belongs to its round: once the next one starts, the line goes.
  const shownAnswer = feedback.kind === "pinned" || feedback.kind === "reveal";
  if (shownAnswer && !state.revealing) {
    return null;
  }

  if (feedback.kind === "pinned") {
    return pinnedLine(state, lang, t, nonce);
  }

  if (feedback.kind === "needPin") {
    return { tone: "info", text: t.needPin, sticky: false, nonce };
  }

  if (feedback.kind === "right" && state.route && feedback.regionId) {
    const { tone, word } = routeTone(state.route, feedback.regionId, t);
    return { tone, text: `${name} · ${word}`, sticky: false, nonce };
  }

  if (feedback.kind === "right") {
    return { tone: "good", text: mode === "all" ? `✓ ${name}` : t.correct, sticky: false, nonce };
  }

  if (feedback.kind === "reveal") {
    return { tone: "info", text: `${t.itWas} ${name}`, sticky: true, nonce };
  }

  if (feedback.kind === "already") {
    return { tone: "info", text: `${t.alreadyFound}: ${name}`, sticky: false, nonce };
  }

  if (feedback.kind === "unknown") {
    return { tone: "bad", text: t.unknownName, sticky: false, nonce };
  }

  let text = mode === "find" ? `${t.thatIs} ${name}` : `${t.notIt} ${name}`;
  if (mode === "all") {
    text = `${t.notInGame}: ${name}`;
  }

  return { tone: "bad", text, sticky: false, nonce };
}
