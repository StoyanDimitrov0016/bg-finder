import { useState } from "react";
import { PlayPanel } from "~/features/dock/play-panel";
import { ResultPanel } from "~/features/dock/result-panel";
import { SetupPanel } from "~/features/dock/setup-panel";
import { FriendsPanel } from "~/features/room/friends-panel";
import { useGame, useGameDispatch, useStartGame } from "~/game/game-context";
import { useLang } from "~/lib/lang-context";
import { GameScreen } from "./game-screen";

/** The solo game: the menu, the game and its result, and the way into a room. */
export function GamePage() {
  const { phase } = useGame();
  const dispatch = useGameDispatch();
  const startGame = useStartGame();
  const { t } = useLang();
  const [friends, setFriends] = useState(false);
  const inviting = friends && phase === "setup";

  return (
    <GameScreen
      panelKey={inviting ? "friends" : phase}
      onRestart={startGame}
      onQuit={() => dispatch({ type: "quit" })}
      quitLabel={t.quit}
    >
      {inviting && <FriendsPanel onBack={() => setFriends(false)} />}
      {phase === "setup" && !inviting && <SetupPanel onFriends={() => setFriends(true)} />}
      {phase === "playing" && <PlayPanel />}
      {phase === "done" && <ResultPanel />}
    </GameScreen>
  );
}
