import { cn } from "cn";
import { Check, Sprout, Star, Target, X } from "lucide-react";
import type { Level } from "~/data/regions";
import { useGame, useGameDispatch } from "~/game/game-context";
import { placeCount } from "~/game/setup";
import { weakSpotsAction } from "~/game/new-game";
import { useLang } from "~/lib/lang-context";
import { type Progress as PlayerProgress, gradeCounts, levelOf } from "~/progress/progress";
import { useProgress } from "~/progress/progress-store";
import { Segmented } from "~/ui/segmented";
import { Sheet } from "~/ui/sheet";
import { BadgeRow } from "./badge-row";
import { Button } from "~/ui/button";
import { Progress } from "~/ui/progress";

const LEVELS: Level[] = [
  "provinces",
  "municipalities",
  "plates",
  "cities",
  "roads",
  "trains",
  "metro",
];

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
    // The game takes the sheet's place in the history, which closes it.
    if (action) {
      dispatch(action);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={
        <>
          <Star aria-hidden="true" className="text-fair size-5 fill-current" />
          {t("levelNumber", { level: levelOf(progress.xp).level })}
        </>
      }
      closeLabel={t("close")}
      besideMap
    >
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

/** The level's places as one bar: known, being learned, missed, and the rest not met yet. */
function Known({ progress, level }: KnownProps) {
  const { settings } = useGame();
  const { t } = useLang();
  const total = placeCount({
    ...settings,
    level,
    mode: "all",
    provinces: [],
    lines: [],
    roads: [],
    minPopulation: 10_000,
  });
  const counts = gradeCounts(progress, level);
  const parts = [
    { label: t("known"), count: counts.known, color: "bg-good", ink: "text-success", Icon: Check },
    {
      label: t("learning"),
      count: counts.learning,
      color: "bg-fair",
      ink: "text-warning",
      Icon: Sprout,
    },
    { label: t("weak"), count: counts.missed, color: "bg-bad", ink: "text-destructive", Icon: X },
  ];

  return (
    <div className="flex flex-col gap-1.5">
      <div aria-hidden="true" className="bg-foreground/10 flex h-2 overflow-hidden rounded-full">
        {parts.map(({ label, count, color }) => (
          <span
            key={label}
            className={cn("transition-[width] duration-500 ease-out", color)}
            style={{ width: `${(count / total) * 100}%` }}
          />
        ))}
      </div>
      <div className="text-foreground/85 flex items-center gap-4 text-sm tabular-nums">
        {parts.map(({ label, count, ink, Icon }) => (
          <span key={label} title={label} className="flex items-center gap-1.5">
            <Icon aria-hidden="true" className={cn("size-4", ink)} />
            <span className="sr-only">{label}</span>
            {count}
          </span>
        ))}
        <span className="text-muted-foreground ml-auto">{total}</span>
      </div>
    </div>
  );
}
