import { useLocation, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ContinuePanel } from "~/features/dock/continue-panel";
import { PlayPanel } from "~/features/dock/play-panel";
import { ResultPanel } from "~/features/dock/result-panel";
import { SetupPanel } from "~/features/dock/setup-panel";
import { useGame, useGameDispatch, useStartGame } from "~/game/game-context";
import { type SoloRun, forgetSoloRun, loadSoloRun, resumeAction } from "~/game/solo-run";
import { useLang } from "~/lib/lang-context";
import { HeaderMenu } from "~/features/shell/header-menu";
import { FriendsSheet, ProgressSheet } from "~/features/shell/lazy-sheets";
import { OnceOpened } from "~/ui/once-opened";
import { GameScreen } from "./game-screen";
import { useBackButton } from "./steps";

interface GamePageProps {
  onHome: () => void;
}

/** The solo game: the menu, the game and its result, and the way into a room. */
export function GamePage({ onHome }: GamePageProps) {
  const { phase, settings } = useGame();
  const dispatch = useGameDispatch();
  const startGame = useStartGame();
  const { t } = useLang();
  const router = useRouter();
  const step = useLocation({ select: (location) => location.state.step });
  const [unfinished, setUnfinished] = useState(() => loadSoloRun(settings));
  const [overview, setOverview] = useState(settings.level);
  const menu = unfinished ? "continue" : "menu";
  const panel = phase === "setup" ? menu : phase;

  const leaveStep = useBackButton({
    settings,
    inGame: phase !== "setup",
    onLeaveGame: onHome,
    onChoose: (chosen) => {
      setUnfinished(loadSoloRun(chosen));
      dispatch({ type: "settingsChanged", change: chosen });
    },
  });

  function open(sheet: "friends" | "progress") {
    void router.navigate({ to: "/", search: true, state: { step: sheet } });
  }

  function goOn(saved: SoloRun) {
    const action = resumeAction(saved, Date.now());
    setUnfinished(null);
    if (action) {
      dispatch(action);
    } else {
      forgetSoloRun();
    }
  }

  function showProgress() {
    setOverview(settings.level);
    open("progress");
  }

  function startOver() {
    setUnfinished(null);
    forgetSoloRun();
  }

  return (
    <>
      <GameScreen
        panelKey={panel}
        onRestart={startGame}
        onQuit={() => dispatch({ type: "quit" })}
        quitLabel={t("quit")}
        // With a game or a sheet open, the menu is one step back.
        onHome={step ? leaveStep : onHome}
        headerMenu={<HeaderMenu onProgress={showProgress} />}
        overview={step === "progress" ? overview : null}
      >
        {panel === "continue" && unfinished && (
          <ContinuePanel saved={unfinished} onContinue={() => goOn(unfinished)} onNew={startOver} />
        )}
        {panel === "menu" && <SetupPanel onFriends={() => open("friends")} />}
        {panel === "playing" && <PlayPanel />}
        {panel === "done" && <ResultPanel />}
      </GameScreen>

      <OnceOpened open={step === "friends"}>
        <FriendsSheet open={step === "friends"} onClose={leaveStep} />
      </OnceOpened>
      <OnceOpened open={step === "progress"}>
        <ProgressSheet
          open={step === "progress"}
          level={overview}
          onLevelChange={setOverview}
          onClose={leaveStep}
        />
      </OnceOpened>
    </>
  );
}
