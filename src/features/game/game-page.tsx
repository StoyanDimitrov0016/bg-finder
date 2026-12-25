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

/** What the dock shows while no game is on. */
type MenuPanel = "menu" | "continue";

/** What is open over the menu. */
type MenuSheet = "friends" | "progress";

interface GamePageProps {
  onHome: () => void;
}

/** The solo game: the menu, the game and its result, and the way into a room. */
export function GamePage({ onHome }: GamePageProps) {
  const { phase, settings } = useGame();
  const dispatch = useGameDispatch();
  const startGame = useStartGame();
  const { t } = useLang();
  const [unfinished] = useState(() => loadSoloRun(settings));
  const [menu, setMenu] = useState<MenuPanel>(unfinished ? "continue" : "menu");
  const [sheet, setSheet] = useState<MenuSheet | null>(null);
  const [overview, setOverview] = useState(settings.level);
  const panel = phase === "setup" ? menu : phase;

  function goOn(saved: SoloRun) {
    const action = resumeAction(saved, Date.now());
    setMenu("menu");
    if (action) {
      dispatch(action);
    } else {
      forgetSoloRun();
    }
  }

  function showProgress() {
    setOverview(settings.level);
    setSheet("progress");
  }

  function startOver() {
    setMenu("menu");
    forgetSoloRun();
  }

  return (
    <>
      <GameScreen
        panelKey={panel}
        onRestart={startGame}
        onQuit={() => dispatch({ type: "quit" })}
        quitLabel={t("quit")}
        onHome={onHome}
        headerMenu={<HeaderMenu onProgress={showProgress} />}
        overview={sheet === "progress" ? overview : null}
      >
        {panel === "continue" && unfinished && (
          <ContinuePanel saved={unfinished} onContinue={() => goOn(unfinished)} onNew={startOver} />
        )}
        {panel === "menu" && <SetupPanel onFriends={() => setSheet("friends")} />}
        {panel === "playing" && <PlayPanel />}
        {panel === "done" && <ResultPanel />}
      </GameScreen>

      <OnceOpened open={sheet === "friends"}>
        <FriendsSheet open={sheet === "friends"} onClose={() => setSheet(null)} />
      </OnceOpened>
      <OnceOpened open={sheet === "progress"}>
        <ProgressSheet
          open={sheet === "progress"}
          level={overview}
          onLevelChange={setOverview}
          onClose={() => setSheet(null)}
        />
      </OnceOpened>
    </>
  );
}
