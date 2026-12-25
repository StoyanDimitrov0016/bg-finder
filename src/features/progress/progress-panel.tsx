import { ArrowLeft, Target } from "lucide-react";
import type { Level } from "~/data/regions";
import { useGame, useGameDispatch } from "~/game/game-context";
import { placeCount } from "~/game/setup";
import { weakSpotsAction } from "~/game/new-game";
import { useLang } from "~/lib/lang-context";
import { type Progress, knownCount, levelOf } from "~/progress/progress";
import { useProgress } from "~/progress/progress-store";
import { Segmented } from "~/ui/segmented";
import { BadgeRow } from "./badge-row";

const LEVELS: Level[] = ["provinces", "municipalities", "plates", "cities", "metro"];

interface ProgressPanelProps {
  /** Whose places the map shows. */
  level: Level;
  onLevelChange: (level: Level) => void;
  onBack: () => void;
}

/** What the player has built up: level, what they know of each map, and badges. */
export function ProgressPanel({ level, onLevelChange, onBack }: ProgressPanelProps) {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { progress } = useProgress();
  const { t } = useLang();

  function practise() {
    const action = weakSpotsAction(state, level, progress);
    if (action) {
      dispatch(action);
    }
  }

  return (
    <div className="short:gap-1.5 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onBack}
          aria-label={t.back}
          title={t.back}
          className="text-muted-foreground hover:bg-foreground/10 hover:text-foreground grid size-8 shrink-0 place-items-center rounded-full transition"
        >
          <ArrowLeft className="size-4" />
        </button>
        <LevelBar xp={progress.xp} />
      </div>

      <Segmented
        label={t.progress}
        value={level}
        onChange={onLevelChange}
        options={LEVELS.map((value) => ({ value, label: t[value] }))}
      />
      <Known progress={progress} level={level} />

      <button
        type="button"
        onClick={practise}
        className="btn-primary short:py-2 flex items-center justify-center gap-2 py-3"
      >
        <Target className="size-4" />
        {t.practiseWeak}
      </button>
      <BadgeRow won={progress.badges} />
    </div>
  );
}

function LevelBar({ xp }: { xp: number }) {
  const { t } = useLang();
  const { level, into, needed } = levelOf(xp);

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3">
      <span className="text-foreground shrink-0 text-lg font-semibold">
        {t.level} {level}
      </span>
      <div className="bg-foreground/10 h-2 min-w-0 flex-1 overflow-hidden rounded-full">
        <div
          className="bg-good h-full rounded-full"
          style={{ width: `${(into / needed) * 100}%` }}
        />
      </div>
      <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
        {into}/{needed} XP
      </span>
    </div>
  );
}

interface KnownProps {
  progress: Progress;
  level: Level;
}

/** How many of the level's places are known, and what the colours on the map mean. */
function Known({ progress, level }: KnownProps) {
  const { settings } = useGame();
  const { t } = useLang();
  const all = { ...settings, level, mode: "all", provinces: [], lines: [] } as const;
  const total = placeCount({ ...all, minPopulation: 10_000, provinces: [], lines: [] });

  return (
    <div className="text-muted-foreground flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs">
      <span className="text-foreground/85 flex items-center gap-1.5 text-sm tabular-nums">
        <span className="bg-good size-2.5 rounded-full" />
        {t.known} {knownCount(progress, level)}/{total}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="bg-fair size-2.5 rounded-full" />
        {t.learning}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="bg-bad size-2.5 rounded-full" />
        {t.weak}
      </span>
    </div>
  );
}
