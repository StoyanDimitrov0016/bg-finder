import { WifiOff } from "lucide-react";
import { useLang } from "~/lib/lang-context";

/** Says that the satellite images aren't loading. */
export function MissingImagery() {
  const { t } = useLang();

  return (
    <output className="bg-card/85 text-foreground/85 flex max-w-xs items-center gap-2 rounded-xl px-3 py-2 text-sm">
      <WifiOff className="text-warning size-4 shrink-0" />
      {t("imageryMissing")}
    </output>
  );
}
