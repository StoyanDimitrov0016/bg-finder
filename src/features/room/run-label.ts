import { isScored } from "~/game/records";
import { questionCount } from "~/game/setup";
import type { Settings } from "~/game/state";
import { type Strings, guessCount } from "~/lib/i18n";
import type { Run } from "~/room/protocol";

/** The same for a narrow strip: just the number. */
export function shortRunLabel(run: Run, settings: Settings) {
  return String(settings.mode === "route" ? run.answered : run.score);
}

/** How far or how well a run went, in the terms of its game. */
export function runLabel(run: Run, settings: Settings, t: Strings) {
  if (settings.mode === "route") {
    const failed = run.ended !== null && run.score === 0;
    return failed ? t.notArrived : guessCount(run.answered, t);
  }

  return isScored(settings)
    ? `${run.score} ${t.points}`
    : `${run.score}/${questionCount(settings)}`;
}
