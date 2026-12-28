import { Check, SkipForward } from "lucide-react";
import { useState } from "react";
import { placeName, populationOf } from "~/data/places";
import { currentTarget } from "~/game/engine";
import { useGame, useGameDispatch } from "~/game/game-context";
import { numberAt, scaleFor } from "~/game/people";
import { useLang } from "~/lib/lang-context";
import { formatNumber } from "~/lib/numbers";
import { Button } from "~/ui/button";
import { feedbackLine } from "./feedback";
import { FeedbackText } from "./feedback-text";
import { PeopleQuestion } from "./people-question";
import { PeopleScale } from "./people-scale";

/** "Estimate": the player sets how many people live there on a scale, then sees the real number. */
export function EstimatePanel() {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { lang, t } = useLang();
  const [place, setPlace] = useState<number | null>(null);
  const target = currentTarget(state);
  if (!target) {
    return null;
  }

  const name = placeName(target, lang);
  const scale = scaleFor(state.settings);
  const guess = place === null ? null : numberAt(scale, place);
  const shown = state.revealing ? populationOf(target) : guess;

  return (
    <div className="flex flex-col gap-2">
      <PeopleQuestion
        question={t("estimatePrompt", { name })}
        name={name}
        people={shown === null ? null : formatNumber(shown, lang)}
        told={state.revealing}
      />
      <PeopleScale
        scale={scale}
        place={place}
        onChange={setPlace}
        answer={state.revealing ? populationOf(target) : null}
      />
      <Button
        onClick={() => {
          if (guess !== null) {
            dispatch({ type: "estimated", people: guess, now: Date.now() });
          }
        }}
        disabled={guess === null || state.revealing}
        size="lg"
      >
        <Check />
        {t("confirmPin")}
      </Button>
      <div className="flex h-10 items-center gap-2">
        <FeedbackText line={feedbackLine(state, lang, t)} />
        {!state.revealing && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => dispatch({ type: "skipped", now: Date.now() })}
          >
            {t("skip")}
            <SkipForward />
          </Button>
        )}
      </div>
    </div>
  );
}
