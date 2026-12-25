import { Target } from "lucide-react";
import type { Level } from "~/data/regions";
import { useGame, useGameDispatch } from "~/game/game-context";
import { placeCount } from "~/game/setup";
import { weakSpotsAction } from "~/game/new-game";
import { useLang } from "~/lib/lang-context";
import { type Progress as PlayerProgress, knownCount, levelOf } from "~/progress/progress";
import { useProgress } from "~/progress/progress-store";
import { Segmented } from "~/ui/segmented";
import { Sheet } from "~/ui/sheet";
import { BadgeRow } from "./badge-row";
import { Button } from "~/ui/button";
import { Progress } from "~/ui/progress";

const LEVELS: Level[] = ["provinces", "municipalities", "plates", "cities", "metro"];

interface ProgressSheetProps {
  open: boolean;
  /** Whose places the map shows. */
  level: Level;
  onLevelChange: (level: Level) => void;
  onClose: () => void;
}

/** What the player has built up: level, what they know of each map, and badges. */
export function ProgressSheet({ open, level, onLevelChange, onClose }: ProgressSheetProps) {
  const state = useGame();
  const dispatch = useGameDispatch();
  const { progress } = useProgress();
  const { t } = useLang();

  function practise() {
    const action = weakSpotsAction(state, level, progress);
    if (action) {
      onClose();
      dispatch(action);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title={t("progress")} closeLabel={t("close")} besideMap>
      <div className="short:gap-1.5 flex flex-col gap-3">
        <LevelBar xp={progress.xp} />

        <Segmented
          label={t("progress")}
          value={level}
          onChange={onLevelChange}
          options={LEVELS.map((value) => ({ value, label: t(value) }))}
        />
        <Known progress={progress} level={level} />

        <Button onClick={practise} size="lg">
          <Target />
          {t("practiseWeak")}
        </Button>
        <BadgeRow won={progress.badges} />
      </div>
    </Sheet>
  );
}

function LevelBar({ xp }: { xp: number }) {
  const { t } = useLang();
  const { level, into, needed } = levelOf(xp);

  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className="text-foreground shrink-0 text-lg font-semibold">
        {t("levelNumber", { level })}
      </span>
      <Progress value={(into / needed) * 100} label={t("levelNumber", { level })} />
      <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
        {into}/{needed} XP
      </span>
    </div>
  );
}

interface KnownProps {
  progress: PlayerProgress;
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
        {t("known")} {knownCount(progress, level)}/{total}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="bg-fair size-2.5 rounded-full" />
        {t("learning")}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="bg-bad size-2.5 rounded-full" />
        {t("weak")}
      </span>
    </div>
  );
}
