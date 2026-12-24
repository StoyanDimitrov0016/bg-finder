import { motion } from "motion/react";
import { Clock, RotateCcw, SlidersHorizontal, Target, Trophy } from "lucide-react";
import { AwardLine } from "~/features/progress/award-line";
import { summarize } from "~/game/engine";
import { useGame, useGameDispatch, useStartGame } from "~/game/game-context";
import { PRACTICE_ROUND, practiceAction } from "~/game/new-game";
import { quizOutcome, routeOutcome } from "~/game/scoreboard";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import { RouteResult } from "./route-result";

/** The dock once a game ends: how it went, then the menu or the same game again. */
export function ResultPanel() {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { t } = useLang();
  const route = state.route;

  const again = useStartGame();

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      {route ? <RouteResult route={route} title={routeOutcome(state)} /> : <QuizResult />}
      <AwardLine />
      {!route && <PractiseMissed />}

      <div className="grid w-full grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => dispatch({ type: "quit" })}
          className="btn-quiet flex items-center justify-center gap-2 py-3"
        >
          <SlidersHorizontal className="size-4" />
          {t.menu}
        </button>
        <button
          type="button"
          onClick={again}
          className="btn-primary flex items-center justify-center gap-2 py-3"
        >
          <RotateCcw className="size-4" />
          {t.again}
        </button>
      </div>
    </div>
  );
}

/** After a quiz with mistakes: a round of just the places missed. */
export function PractiseMissed() {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { t } = useLang();
  const { missed } = summarize(state, state.now);
  if (missed.length === 0) {
    return null;
  }

  function practise() {
    const action = practiceAction(state, missed);
    if (action) {
      dispatch(action);
    }
  }

  return (
    <button
      type="button"
      onClick={practise}
      className="short:py-2 flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300/30 bg-amber-300/8 py-3 font-medium text-amber-200 transition hover:bg-amber-300/15"
    >
      <Target className="size-4" />
      {t.practiseMissed}
      <span className="text-sm text-amber-200/70 tabular-nums">
        ({Math.min(missed.length, PRACTICE_ROUND)})
      </span>
    </button>
  );
}

/** Score, accuracy and time of a quiz round, against the best one played the same way. */
export function QuizResult() {
  const state = useGame();
  const { t } = useLang();
  const { summary, scored, title } = quizOutcome(state);
  const previous = state.best?.previous ?? null;
  const improved = state.best?.improved ?? false;
  const bestText = scored
    ? `${previous?.correct ?? 0} ${t.points}`
    : `${previous?.correct ?? 0} / ${summary.total}`;

  return (
    <>
      {title && (
        <div className="text-sm font-medium tracking-wider text-slate-400 uppercase">
          {t[title]}
        </div>
      )}
      <motion.div
        className="text-5xl font-bold text-white tabular-nums"
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 16 }}
      >
        {scored ? (
          <>
            {summary.points}
            <span className="text-2xl text-slate-500"> {t.points}</span>
          </>
        ) : (
          <>
            {summary.correct}
            <span className="text-2xl text-slate-500"> / {summary.total}</span>
          </>
        )}
      </motion.div>

      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-sm text-slate-300">
        {scored && summary.averageKm !== null && (
          <span>
            {Math.round(summary.averageKm)} {t.km} {t.averageOff}
          </span>
        )}
        {scored && (
          <span>
            {summary.correct} / {summary.total} ✓
          </span>
        )}
        {!scored && state.settings.mode !== "all" && (
          <span>
            {summary.firstTry} {t.firstTry}
          </span>
        )}
        <span className="flex items-center gap-1.5 tabular-nums">
          <Clock className="size-3.5 text-slate-500" aria-label={t.time} />
          {formatTime(summary.elapsedMs)}
        </span>
      </div>

      {improved && (
        <div className="flex items-center gap-1.5 text-sm text-amber-300">
          <Trophy className="size-4" />
          {t.newBest}
        </div>
      )}
      {!improved && previous && (
        <div className="text-sm text-slate-400">
          {t.best}: {bestText}, {formatTime(previous.ms)}
        </div>
      )}
    </>
  );
}
