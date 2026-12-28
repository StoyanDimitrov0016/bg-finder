import { Play, Users } from "lucide-react";
import { useChangeSettings, useGame, useStartGame } from "~/game/game-context";
import { canStart, levelChange } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { ModeCards } from "./mode-cards";
import { SetupOptions } from "./setup-options";
import { Button } from "~/ui/button";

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
    <div className="flex flex-col gap-3">
      <GamePicker />
      {/* The main button is on the right, by the thumb of most hands, as in every panel. */}
      <div className="grid grid-cols-2 gap-2 @md:grid-cols-[2fr_3fr]">
        <Button onClick={onFriends} variant="outline" size="lg">
          <Users />
          <span className="truncate">{t("withFriends")}</span>
        </Button>
        <Button onClick={startGame} disabled={!canStart(settings)} size="lg">
          <Play className="fill-current" />
          {t("start")}
        </Button>
      </div>
    </div>
  );
}

/**
 * What to play: the level, the mode, and two lines of options. Every level and mode keeps the
 * same rows at the same height, so switching between them never moves anything. The solo menu
 * and a room's host share it.
 */
export function GamePicker() {
  return (
    <div className="flex flex-col gap-3">
      <LevelPicker />
      <ModeCards />
      <SetupOptions />
    </div>
  );
}

function LevelPicker() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();

  return (
    <Segmented
      label={t("levels")}
      value={settings.level}
      onChange={(level) => change(levelChange(settings, level))}
      options={[
        { value: "provinces", label: t("provinces") },
        {
          value: "municipalities",
          label: t("municipalities"),
        },
        { value: "plates", label: t("plates") },
        { value: "cities", label: t("cities") },
        { value: "metro", label: t("metro") },
      ]}
    />
  );
}
