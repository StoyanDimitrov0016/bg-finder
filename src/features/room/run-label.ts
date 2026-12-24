import { isScored } from "~/game/records";
import { questionCount } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Strings } from "~/lib/i18n";
import type { Run } from "~/room/protocol";

/** How far or how well a run went, in the terms of its game. */
export function runLabel(run: Run, settings: Settings, t: Strings) {
  if (settings.mode === "route") {
    return `${run.answered} ${t.guesses}`;
  }

  return isScored(settings)
    ? `${run.score} ${t.points}`
    : `${run.score}/${questionCount(settings)}`;
}
