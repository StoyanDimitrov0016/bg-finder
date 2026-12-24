import { PlayPanel } from "~/features/dock/play-panel";
import { ResultPanel } from "~/features/dock/result-panel";
import { SetupPanel } from "~/features/dock/setup-panel";
import { useGame, useGameDispatch, useStartGame } from "~/game/game-context";
import { useLang } from "~/lib/lang-context";
import { GameScreen } from "./game-screen";

/** The solo game: the menu, the game and its result. */
export function GamePage() {
  const { phase } = useGame();
  const dispatch = useGameDispatch();
  const startGame = useStartGame();
  const { t } = useLang();

  return (
    <GameScreen
      panelKey={phase}
      onRestart={startGame}
      onQuit={() => dispatch({ type: "quit" })}
      quitLabel={t.quit}
    >
      {phase === "setup" && <SetupPanel />}
      {phase === "playing" && <PlayPanel />}
      {phase === "done" && <ResultPanel />}
    </GameScreen>
  );
}
