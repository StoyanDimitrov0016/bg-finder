import { FASTEST_ANSWER_MS, ROUTE_SCORE, bestAnswer } from "~/game/scoring";
import { placeCount, questionCount } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Progress } from "./protocol";

/** A route is guessed place by place, all but its two ends; only a finished one scores. */
function fitsRoute({ answered, score }: Progress, settings: Settings) {
  const finished = answered > 0 && score === ROUTE_SCORE - answered;
  return answered <= placeCount(settings) - 2 && (score === 0 || finished);
}

function fitsQuiz({ answered, score }: Progress, settings: Settings) {
  return answered <= questionCount(settings) && score <= answered * bestAnswer(settings);
}

/**
 * Whether a game with these settings can stand like this after `ms`. It stops made-up scores no
 * game could have, not a believable lie: for that the room would have to check every answer.
 */
export function isPossible(progress: Progress, settings: Settings, ms: number) {
  const fits = settings.mode === "route" ? fitsRoute : fitsQuiz;
  return fits(progress, settings) && ms >= progress.answered * FASTEST_ANSWER_MS;
}
