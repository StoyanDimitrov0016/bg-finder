import { isScored } from "~/game/scoring";
import { questionCount } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Translate } from "~/lib/i18n";
import type { Run } from "~/room/protocol";

/** The same for a narrow strip: just the number. */
export function shortRunLabel(run: Run, settings: Settings) {
  return String(settings.mode === "route" ? run.answered : run.score);
}

/** How far or how well a run went, in the terms of its game. */
export function runLabel(run: Run, settings: Settings, t: Translate) {
  if (settings.mode === "route") {
    const failed = run.ended !== null && run.score === 0;
    return failed ? t("notArrived") : t("guessCount", { count: run.answered });
  }

  return isScored(settings)
    ? t("points", { count: run.score })
    : `${run.score}/${questionCount(settings)}`;
}
