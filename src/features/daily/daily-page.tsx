import { useEffect, useEffectEvent, useState } from "react";
import { PlayPanel } from "~/features/dock/play-panel";
import { PractiseMissed, ResultPanel } from "~/features/dock/result-panel";
import { AwardLine } from "~/features/progress/award-line";
import { GameScreen } from "~/features/game/game-screen";
import { type DailyRecord, currentStreak, dayOf } from "~/game/daily";
import { dailyAction, isDailyStarted } from "~/game/daily-run";
import { useGame, useGameDispatch, useStartGame } from "~/game/game-context";
import type { GameState } from "~/game/state";
import { useLang } from "~/lib/lang-context";
import { DailyPanel, DailyResult } from "./daily-panel";

/** Which panel the dock shows; practice after the challenge is a game like any other. */
function panelFor({ phase, kind }: GameState, played: boolean) {
  if (phase === "playing") {
    return "playing";
  }

  if (phase === "done" && kind === "practice") {
    return "practiced";
  }

  return played ? "result" : "intro";
}

interface DailyPageProps {
  day: string;
  /** The last challenge played, today's or an earlier one. */
  record: DailyRecord | null;
  /** Midnight passed with no game or result on screen. */
  onNewDay: (day: string) => void;
}

/** The day's challenge: what it is, the game, then its result until midnight. */
export function DailyPage({ day, record, onNewDay }: DailyPageProps) {
  const state = useGame();
  const dispatch = useGameDispatch();
  const practiseAgain = useStartGame();
  const { t } = useLang();
  const [started, setStarted] = useState(() => isDailyStarted(day));
  const played = record !== null && record.day >= day;
  const panel = panelFor(state, played);
  const practising = state.kind === "practice";

  const lookAtDate = useEffectEvent(() => {
    const today = dayOf(Date.now());
    if (today !== day && state.phase === "setup") {
      onNewDay(today);
    }
  });
  useEffect(function watchForMidnight() {
    const timer = setInterval(() => lookAtDate(), 15_000);
    return function stopWatching() {
      clearInterval(timer);
    };
  }, []);

  function play() {
    const action = dailyAction(day, state.settings.metroStyle, Date.now());
    if (action) {
      setStarted(true);
      dispatch(action);
    }
  }

  return (
    <GameScreen
      panelKey={panel}
      mapLocked
      onRestart={practising ? practiseAgain : null}
      onQuit={() => dispatch({ type: "quit" })}
      quitLabel={t.quit}
    >
      {panel === "intro" && (
        <DailyPanel
          day={day}
          settings={state.settings}
          streak={currentStreak(record, day)}
          started={started}
          onPlay={play}
        />
      )}
      {panel === "playing" && <PlayPanel />}
      {panel === "result" && record && (
        <div className="flex flex-col gap-2">
          <DailyResult record={record} settings={state.settings} />
          {state.phase === "done" && (
            <>
              <AwardLine />
              <PractiseMissed />
            </>
          )}
        </div>
      )}
      {panel === "practiced" && <ResultPanel />}
    </GameScreen>
  );
}
