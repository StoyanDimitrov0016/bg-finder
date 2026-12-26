import { Play, Users } from "lucide-react";
import { useGame, useStartGame } from "~/game/game-context";
import { canStart } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Button } from "~/ui/button";
import { GameBar } from "./game-bar";

interface SetupPanelProps {
  /** Opens the panel for playing in a room. */
  onFriends: () => void;
}

/** The menu: what to play, then start it alone or with friends. */
export function SetupPanel({ onFriends }: SetupPanelProps) {
  const { settings } = useGame();
  const startGame = useStartGame();
  const { t } = useLang();

  return (
    <GameBar>
      {/* The main button is on the right, by the thumb of most hands, as in every panel. */}
      <Button
        onClick={onFriends}
        variant="outline"
        aria-label={t("withFriends")}
        title={t("withFriends")}
        className="h-11 flex-1 px-3 @3xl:flex-none"
      >
        <Users />
        <span className="truncate @3xl:hidden">{t("withFriends")}</span>
      </Button>
      <Button
        onClick={startGame}
        disabled={!canStart(settings)}
        className="h-11 flex-1 px-6 text-base @3xl:flex-none"
      >
        <Play className="fill-current" />
        {t("start")}
      </Button>
    </GameBar>
  );
}
