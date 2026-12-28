import { Clock } from "lucide-react";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";

interface RunTimeProps {
  ms: number;
  /** How much slower than the best run, negative when faster; null when they don't compare. */
  behindMs?: number | null;
}

/** How long a finished game took, and how far that is from the best run. */
export function RunTime({ ms, behindMs = null }: RunTimeProps) {
  const { t } = useLang();

  return (
    <span className="text-foreground/85 flex items-center gap-1.5 text-sm tabular-nums">
      <Clock className="text-muted-foreground size-3.5" aria-label={t("time")} />
      {formatTime(ms)}
      {behindMs !== null && <TimeGap ms={behindMs} />}
    </span>
  );
}

/** Such as "−4.2 s": tenths, as fast runs differ by little. */
function TimeGap({ ms }: { ms: number }) {
  const { lang, t } = useLang();
  const faster = ms < 0;
  const gap = Math.abs(ms);
  const tenths = new Intl.NumberFormat(lang, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(Math.max(0.1, gap / 1000));
  const text = gap < 60_000 ? t("secondsShort", { seconds: tenths }) : formatTime(gap);

  return (
    <span
      title={faster ? t("fasterThanBest") : t("slowerThanBest")}
      className="text-muted-foreground data-faster:text-success font-semibold"
      data-faster={faster ? "" : null}
    >
      {faster ? "−" : "+"}
      {text}
    </span>
  );
}
