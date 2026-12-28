import { cn } from "cn";
import { motion } from "motion/react";
import { placeName, populationOf } from "~/data/places";
import { comparedWith, currentTarget } from "~/game/engine";
import { useGame, useGameDispatch } from "~/game/game-context";
import { shadeOf } from "~/game/people";
import type { Settings } from "~/game/state";
import { useLang } from "~/lib/lang-context";
import { formatNumber } from "~/lib/numbers";
import { feedbackLine } from "./feedback";

/** "Compare": the last place, whose number is known, and the next one. The larger is the answer. */
export function ComparePanel() {
  const state = useGame();
  const { lang, t } = useLang();
  const target = currentTarget(state);
  const known = comparedWith(state);
  if (!target || !known) {
    return null;
  }

  const larger = populationOf(target) >= populationOf(known) ? target : known;
  const right = state.results[target]?.correct ?? false;

  function outcomeOf(id: string): Outcome {
    if (!state.revealing) {
      return null;
    }

    if (id === larger) {
      return "larger";
    }

    return right ? "smaller" : "wrong";
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="text-muted-foreground mb-2 w-full text-center text-sm">
        {t("comparePrompt")}
      </legend>
      <div className="grid grid-cols-2 gap-2">
        <PlaceCard id={known} told outcome={outcomeOf(known)} level={state.settings.level} />
        <PlaceCard
          id={target}
          told={state.revealing}
          outcome={outcomeOf(target)}
          level={state.settings.level}
        />
      </div>
      <output className="sr-only">{feedbackLine(state, lang, t)?.text}</output>
    </fieldset>
  );
}

type Outcome = "larger" | "smaller" | "wrong" | null;

interface PlaceCardProps {
  id: string;
  level: Settings["level"];
  /** Whether its number is known yet. */
  told: boolean;
  /** Once answered: the right one, the other one, or the other one picked by mistake. */
  outcome: Outcome;
}

/** One of the two places, as a button. Its dot has the colour it has on the map. */
function PlaceCard({ id, level, told, outcome }: PlaceCardProps) {
  const dispatch = useGameDispatch();
  const { lang } = useLang();
  const people = populationOf(id);
  const name = placeName(id, lang);
  const count = told ? formatNumber(people, lang) : "?";
  const shade = level === "municipalities" || level === "provinces" ? shadeOf(level, people) : 3;

  return (
    // The button stays from one question to the next, so the keyboard's focus does too.
    <button
      type="button"
      aria-label={`${name}, ${count}`}
      onClick={() => dispatch({ type: "compared", regionId: id, now: Date.now() })}
      className={cn(
        "border-border bg-foreground/3 hover:border-foreground/25 hover:bg-foreground/6 min-w-0 rounded-xl border px-2 py-3 transition-colors",
        outcome === "larger" && "border-good/60 bg-good/15 hover:border-good/60 hover:bg-good/15",
        outcome === "wrong" && "border-bad/60 bg-bad/15 hover:border-bad/60 hover:bg-bad/15",
      )}
    >
      <motion.span
        key={id}
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.25 }}
        className="flex min-w-0 flex-col items-center gap-0.5"
      >
        <span className="flex max-w-full items-center gap-2 font-semibold">
          <span
            className="bg-muted-foreground size-2.5 shrink-0 rounded-full"
            style={told ? { backgroundColor: `var(--people-${shade})` } : {}}
          />
          <span className="truncate">{name}</span>
        </span>
        <span
          className="data-unknown:text-muted-foreground text-2xl font-semibold tabular-nums"
          data-unknown={told ? null : ""}
        >
          {count}
        </span>
      </motion.span>
    </button>
  );
}
