import { Play, Target } from "lucide-react";
import type { SoloRun } from "~/game/solo-run";
import { formatTime } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import { describeGame } from "./settings-summary";
import { Button } from "~/ui/button";

interface ContinuePanelProps {
  saved: SoloRun;
  onContinue: () => void;
  onNew: () => void;
}

/** After a reload in the middle of a game: go on with it, or leave it for the menu. */
export function ContinuePanel({ saved, onContinue, onNew }: ContinuePanelProps) {
  const { lang, t } = useLang();
  const game = describeGame(saved.settings, lang, t);
  const { results, guesses } = saved.run;
  const answered = Object.keys(results).length + guesses.length;

  return (
    <div className="flex flex-col gap-3 text-center">
      <div className="flex flex-col items-center gap-1 py-1">
        <div className="text-foreground flex items-center gap-2 text-xl font-semibold">
          {saved.kind === "practice" && (
            <Target className="text-warning size-5" aria-label={t("practice")} />
          )}
          {game.title}
        </div>
        <div className="text-foreground/85 text-sm tabular-nums">
          {answered}/{saved.total}
          {saved.settings.timeLimit !== null && `, ${formatTime(saved.elapsedMs)}`}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onNew} variant="outline" size="lg">
          {t("newGame")}
        </Button>
        <Button onClick={onContinue} size="lg">
          <Play className="fill-current" />
          {t("continueGame")}
        </Button>
      </div>
    </div>
  );
}
