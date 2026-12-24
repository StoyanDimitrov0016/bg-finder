import { Play } from "lucide-react";
import { stations } from "~/data/metro";
import { municipalities, provinces } from "~/data/regions";
import { useChangeSettings, useGame, useStartGame } from "~/game/game-context";
import { canStart, levelChange } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { ModeCards } from "./mode-cards";
import { SetupOptions } from "./setup-options";

/** The menu: what to play, then start it. */
export function SetupPanel() {
  const { settings } = useGame();
  const startGame = useStartGame();
  const { t } = useLang();

  return (
    <div className="flex flex-col gap-3">
      <GamePicker />
      <div className="grid gap-2">
        <button
          type="button"
          onClick={startGame}
          disabled={!canStart(settings)}
          className="btn-primary flex items-center justify-center gap-2 py-3 text-base"
        >
          <Play className="size-4 fill-current" />
          {t.start}
        </button>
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
      label={t.provinces}
      value={settings.level}
      onChange={(level) => change(levelChange(settings, level))}
      options={[
        { value: "provinces", label: t.provinces, detail: String(provinces.length) },
        { value: "municipalities", label: t.municipalities, detail: String(municipalities.length) },
        { value: "plates", label: t.plates },
        { value: "cities", label: t.cities },
        { value: "metro", label: t.metro, detail: String(stations.length) },
      ]}
    />
  );
}
