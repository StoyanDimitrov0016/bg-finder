import { Play } from "lucide-react";
import { stations } from "~/data/metro";
import { municipalities, provinces } from "~/data/regions";
import { useChangeSettings, useGame, useStartGame } from "~/game/game-context";
import { canRoute, cityRoundSize, levelChange } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { ModeCards } from "./mode-cards";
import { SetupOptions } from "./setup-options";

/**
 * The menu. Every level and mode keeps the same four rows at the same height (level, modes, one
 * line of options, start), so switching between them never moves anything.
 */
export function SetupPanel() {
  return (
    <div className="flex flex-col gap-3">
      <LevelPicker />
      <ModeCards />
      <SetupOptions />
      <StartButton />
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

function StartButton() {
  const { settings } = useGame();
  const startGame = useStartGame();
  const { t } = useLang();

  return (
    <button
      type="button"
      onClick={startGame}
      disabled={settings.mode === "route" && !canRoute(settings)}
      className="btn-primary flex items-center justify-center gap-2 py-3 text-base"
    >
      <Play className="size-4 fill-current" />
      {t.start}
      {settings.level === "cities" && (
        <span className="text-sm font-medium text-emerald-900/70 tabular-nums">
          · {cityRoundSize(settings)}
        </span>
      )}
    </button>
  );
}
