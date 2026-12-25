import { Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Flame, Play, Share2 } from "lucide-react";
import { describeGame } from "~/features/dock/settings-summary";
import { type DailyRecord, type Mark, rightAnswers, shareText } from "~/game/daily";
import type { Settings } from "~/game/state";
import { useLang } from "~/lib/lang-context";
import { useCopy } from "~/lib/use-copy";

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
        <div className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          {t.dailyTitle}
        </div>
        <div className="text-foreground text-xl font-semibold">
          {describeGame(settings, lang, t).title}
        </div>
        <div className="text-muted-foreground text-sm">{t.dailyHint}</div>
        {streak > 0 && <Streak days={streak} />}
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <BackToMenu />
        <button
          type="button"
          onClick={onPlay}
          className="btn-primary flex items-center justify-center gap-2 py-3"
        >
          <Play className="size-4 fill-current" />
          {started ? t.continueGame : t.start}
        </button>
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
        <div className="text-muted-foreground text-xs font-medium tracking-wider uppercase">
          {t.dailyTitle}
        </div>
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
            {record.points} {t.points}
          </div>
        )}
        <Streak days={record.streak} />
      </div>
      <div className="grid grid-cols-[auto_1fr] gap-2">
        <BackToMenu />
        <button
          type="button"
          onClick={() => copy(shareText(record, title, window.location.href))}
          className="btn-primary short:py-2 flex items-center justify-center gap-2 py-3"
        >
          {copied ? <Check className="size-4" /> : <Share2 className="size-4" />}
          {copied ? t.linkCopied : t.share}
        </button>
      </div>
    </div>
  );
}

function BackToMenu() {
  const { t } = useLang();
  return (
    <Link to="/" className="btn-quiet short:py-2 flex items-center justify-center gap-2 px-4 py-3">
      <ArrowLeft className="size-4" />
      {t.menu}
    </Link>
  );
}

function Streak({ days }: { days: number }) {
  const { t } = useLang();
  return (
    <div className="text-warning flex items-center gap-1.5 text-sm tabular-nums">
      <Flame className="size-4" />
      {days} {days === 1 ? t.dayInRow : t.daysInRow}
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
