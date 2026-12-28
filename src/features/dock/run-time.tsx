import { Clock } from "lucide-react";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";

/** How long a finished game took. */
export function RunTime({ ms }: { ms: number }) {
  const { t } = useLang();

  return (
    <span className="text-foreground/85 flex items-center gap-1.5 text-sm tabular-nums">
      <Clock className="text-muted-foreground size-3.5" aria-label={t("time")} />
      {formatTime(ms)}
    </span>
  );
}
