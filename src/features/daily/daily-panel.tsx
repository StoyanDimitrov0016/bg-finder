import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Heart,
  ListOrdered,
  Check,
  Flame,
  Play,
  Share2,
} from "lucide-react";
import { RunTime } from "~/features/dock/run-time";
import { describeGame } from "~/features/dock/settings-summary";
import { DAILY_LENGTH, type DailyRecord, type Mark, rightAnswers, shareText } from "~/game/daily";
import type { Settings } from "~/game/state";
import { useLang } from "~/lib/lang-context";
import { useCopy } from "~/lib/use-copy";
import { Button, buttonVariants } from "~/ui/button";

interface DailyPanelProps {
  settings: Settings;
  /** Days in a row so far. */
  streak: number;
  /** The challenge was left in the middle. */
  started: boolean;
  onPlay: () => void;
}

/** The day's challenge before it is played: what it asks today, and the streak at stake. */
export function DailyPanel({ settings, streak, started, onPlay }: DailyPanelProps) {
  const { lang, t } = useLang();

  return (
    <div className="flex flex-col gap-3 text-center">
      <div className="flex flex-col items-center gap-1 py-1">
        <CalendarDays aria-label={t("dailyTitle")} className="text-success size-6" />
        <div className="text-foreground text-xl font-semibold">
          {describeGame(settings, lang, t).title}
        </div>
        <div
          title={t("dailyHint")}
          className="text-muted-foreground flex items-center gap-3 text-sm tabular-nums"
        >
          <span aria-hidden="true" className="flex items-center gap-1.5">
            <ListOrdered className="size-4" />
            {DAILY_LENGTH}
          </span>
          {/* One life, as games have it. */}
          <span aria-hidden="true" className="flex items-center gap-1.5">
            <Heart className="text-destructive size-4 fill-current" />1
          </span>
          <span className="sr-only">{t("dailyHint")}</span>
        </div>
        {streak > 0 && <Streak days={streak} />}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <BackToMenu />
        <Button onClick={onPlay} size="lg">
          <Play className="fill-current" />
          {started ? t("continueGame") : t("start")}
        </Button>
      </div>
    </div>
  );
}

interface DailyResultProps {
  record: DailyRecord;
  settings: Settings;
}

/** The day's result, with the squares people send each other. */
export function DailyResult({ record, settings }: DailyResultProps) {
  const { lang, t } = useLang();
  const { copied, copy } = useCopy();
  const { title } = describeGame(settings, lang, t);

  return (
    <div className="short:gap-2 flex flex-col gap-3 text-center">
      <div className="short:gap-1.5 short:py-0 flex flex-col items-center gap-2 py-1">
        <div className="short:text-3xl text-foreground text-5xl font-bold tabular-nums">
          {rightAnswers(record)}
          <span className="short:text-lg text-muted-foreground text-2xl">
            {" "}
            / {record.marks.length}
          </span>
        </div>
        <Marks marks={record.marks} />
        {record.points !== null && (
          <div className="text-foreground/85 text-sm tabular-nums">
            {t("points", { count: record.points })}
          </div>
        )}
        <div className="flex items-center gap-4">
          {record.elapsedMs !== null && <RunTime ms={record.elapsedMs} />}
          <Streak days={record.streak} />
        </div>
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <BackToMenu />
        <Button onClick={() => copy(shareText(record, title, window.location.href))} size="lg">
          {copied ? <Check /> : <Share2 />}
          {copied ? t("linkCopied") : t("share")}
        </Button>
      </div>
    </div>
  );
}

function BackToMenu() {
  const { t } = useLang();
  return (
    <Link to="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
      <ArrowLeft />
      {t("menu")}
    </Link>
  );
}

function Streak({ days }: { days: number }) {
  const { t } = useLang();
  return (
    <div className="text-warning flex items-center gap-1.5 text-sm tabular-nums">
      <Flame className="size-4" />
      <span aria-hidden="true">{days}</span>
      <span className="sr-only">{t("daysInRow", { count: days })}</span>
    </div>
  );
}

const MARK_COLORS: Record<Mark, string> = {
  first: "bg-good",
  later: "bg-fair",
  missed: "bg-bad",
};

/** A square for each question, in the order they were asked. */
function Marks({ marks }: { marks: Mark[] }) {
  return (
    <div className="flex gap-1" aria-hidden>
      {marks.map((mark, i) => (
        // The questions never change places, so their number is their identity.
        // oxlint-disable-next-line react/no-array-index-key
        <span key={i} className={`size-5 rounded-sm ${MARK_COLORS[mark]}`} />
      ))}
    </div>
  );
}
