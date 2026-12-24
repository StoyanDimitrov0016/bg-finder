import { Play, Users } from "lucide-react";
import { stations } from "~/data/metro";
import { municipalities, provinces } from "~/data/regions";
import { useChangeSettings, useGame, useStartGame } from "~/game/game-context";
import { canStart, levelChange } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { ModeCards } from "./mode-cards";
import { SetupOptions } from "./setup-options";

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
      <div className="grid grid-cols-2 gap-2 @md:grid-cols-[3fr_2fr]">
        <button
          type="button"
          onClick={startGame}
          disabled={!canStart(settings)}
          className="btn-primary flex items-center justify-center gap-2 py-3 text-base"
        >
          <Play className="size-4 fill-current" />
          {t.start}
        </button>
        <button
          type="button"
          onClick={onFriends}
          className="btn-quiet flex min-w-0 items-center justify-center gap-2 px-2 py-3"
        >
          <Users className="size-4 shrink-0" />
          <span className="truncate">{t.withFriends}</span>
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
