import { AnimatePresence, motion } from "motion/react";
import { Flag, MapPin, SkipForward } from "lucide-react";
import { type GameState, MAX_TRIES } from "~/game/state";
import { useGame, useGameDispatch } from "~/game/game-context";
import { placeholderKey } from "~/game/prompts";
import { gameReducer } from "~/game/reducer";
import { useLang } from "~/lib/lang-context";
import { AnswerInput } from "./answer-input";
import { type FeedbackLine, feedbackLine } from "./feedback";
import { QuestionPrompt } from "./question-prompt";

const TONES = {
  good: "text-emerald-300",
  bad: "text-rose-300",
  info: "text-amber-200",
  muted: "text-slate-300",
};

/** Whether an answer was taken, so the field clears; a "both" answer counts once it's scored. */
function accepted(state: GameState) {
  return state.settings.mode === "both" ? state.revealing : state.feedback?.kind === "right";
}

/** The dock while playing: the question, the answer field, tries, feedback, skip or give up. */
export function PlayPanel() {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { lang, t } = useLang();

  function submit(text: string) {
    const action = { type: "answered", text, now: Date.now() } as const;
    // React's docs: to act on the next state in an event handler, run the reducer yourself.
    const next = gameReducer(state, action);
    dispatch(action);
    return accepted(next);
  }

  const mode = state.settings.mode;
  const confirmsPin = state.settings.level === "cities" && mode === "find";
  const endless = mode === "all" || mode === "route";
  const line = feedbackLine(state, lang, t);
  const shake = line?.tone === "bad" ? line.nonce : 0;
  const secondary =
    "flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-sm text-slate-400 transition hover:bg-white/8 hover:text-slate-100";

  return (
    <div className="flex flex-col gap-2">
      <QuestionPrompt />

      {confirmsPin && (
        <button
          type="button"
          onClick={() => dispatch({ type: "pinConfirmed", now: Date.now() })}
          disabled={!state.pin || state.revealing}
          className="btn-primary flex items-center justify-center gap-2 py-3"
        >
          <MapPin className="size-4" />
          {state.pin ? t.confirmPin : t.placePin}
        </button>
      )}

      {mode !== "find" && (
        <AnswerInput
          placeholder={t[placeholderKey(state.settings)]}
          disabled={state.revealing}
          shake={shake}
          onSubmit={submit}
        />
      )}

      <div className="flex min-h-9 items-center gap-2">
        {mode === "all" && <span className="w-20" />}
        {state.route && (
          <span className="shrink-0 text-sm text-slate-400 tabular-nums">
            {state.route.guesses.length}/{state.route.maxGuesses} {t.guesses}
          </span>
        )}
        {!endless && <TriesDots tries={state.tries} />}
        <FeedbackText line={line} />

        {endless ? (
          <button
            type="button"
            className={`${secondary} w-auto`}
            onClick={() => dispatch({ type: "gaveUp", now: Date.now() })}
            disabled={state.clockPending}
          >
            <Flag className="size-4" />
            {t.giveUp}
          </button>
        ) : (
          <button
            type="button"
            className={secondary}
            onClick={() => dispatch({ type: "skipped", now: Date.now() })}
            disabled={state.revealing}
          >
            {t.skip}
            <SkipForward className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

/** Tries used on the current question, as dots that turn red. */
function TriesDots({ tries }: { tries: number }) {
  return (
    <div className="flex w-20 gap-1.5" aria-label={`${tries} / ${MAX_TRIES}`}>
      {Array.from({ length: MAX_TRIES }, (_, i) => (
        <span
          key={i}
          className="size-2 rounded-full bg-white/15 transition-colors data-used:bg-rose-400"
          data-used={i < tries ? "" : null}
        />
      ))}
    </div>
  );
}

/** The reaction to the last answer: it fades after a moment unless it's `sticky`. */
function FeedbackText({ line }: { line: FeedbackLine | null }) {
  return (
    <output className="relative block flex-1 text-center text-sm font-medium">
      <AnimatePresence mode="popLayout">
        {line && (
          <motion.div
            key={line.nonce}
            className={TONES[line.tone]}
            initial={{ opacity: 0, y: 6 }}
            animate={line.sticky ? { opacity: 1, y: 0 } : { opacity: [0, 1, 1, 0], y: 0 }}
            exit={{ opacity: 0 }}
            transition={
              line.sticky ? { duration: 0.2 } : { duration: 2.4, times: [0, 0.08, 0.8, 1] }
            }
          >
            {line.text}
          </motion.div>
        )}
      </AnimatePresence>
    </output>
  );
}
