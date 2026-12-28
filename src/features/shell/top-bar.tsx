import { motion } from "motion/react";
import { Check, RotateCcw, Trophy, X } from "lucide-react";
import type { ReactNode } from "react";
import { useGame } from "~/game/game-context";
import { scoreboard } from "~/game/scoreboard";
import { formatTime } from "~/lib/i18n";
import { keepFocus } from "~/lib/keep-focus";
import { useLang } from "~/lib/lang-context";
import { Brand, HEADER_ROW } from "./brand";
import { HeaderSwitches } from "./header-switches";
import { Button } from "~/ui/button";

interface TopBarProps {
  /** In the header's middle while no game is on. */
  menu: ReactNode;
  /** Null in a room, where nobody restarts alone. */
  onRestart: (() => void) | null;
  /** Against others: the clock shows also without a time limit. */
  racing: boolean;
  onQuit: () => void;
  quitLabel: string;
  /** See `Brand`. */
  onHome: (() => void) | null;
}

/** The header: the name, the score and clock while playing, and the language and theme. */
export function TopBar({ menu, onRestart, racing, onQuit, quitLabel, onHome }: TopBarProps) {
  const state = useGame();
  const { t } = useLang();
  const playing = state.phase === "playing";
  const route = state.route;
  const { answered, total, scored, score, progress, clockMs, lowTime } = scoreboard(state);
  // On your own without a limit, a running clock would only press; the result tells the time.
  const timed = racing || state.settings.timeLimit !== null;

  return (
    <header
      className="short:keyboard:hidden absolute inset-x-0 top-0 z-10"
      onMouseDown={playing ? keepFocus : undefined}
    >
      {playing && (
        <div className="bg-foreground/5 h-0.5">
          <motion.div
            className="bg-good h-full"
            animate={{ width: `${progress * 100}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 20 }}
          />
        </div>
      )}

      <div className={HEADER_ROW}>
        {/* On a phone, the score or the menu's links need the room: the pin alone stands in. */}
        <Brand compact={playing || menu !== null} onHome={onHome} />

        {state.phase === "setup" && menu}
        {playing && (
          <div className="glass flex items-center gap-1 rounded-full py-1 pr-1 pl-3 text-sm">
            {!route && (
              <span className="text-success flex items-center gap-1 tabular-nums">
                {scored ? <Trophy className="size-3.5" /> : <Check className="size-3.5" />}
                {score}
              </span>
            )}
            <span className="text-muted-foreground mx-1 tabular-nums">
              {answered}/{total}
            </span>
            {timed && (
              <span
                className="text-foreground/85 data-low:text-destructive w-10 text-center tabular-nums data-low:animate-pulse sm:w-12"
                data-low={lowTime ? "" : null}
              >
                {formatTime(clockMs)}
              </span>
            )}
            {onRestart && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onRestart}
                aria-label={t("restart")}
                title={t("restart")}
                className="size-7"
              >
                <RotateCcw className="size-3.5" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onQuit}
              aria-label={quitLabel}
              title={quitLabel}
              className="size-7"
            >
              <X />
            </Button>
          </div>
        )}

        <HeaderSwitches />
      </div>
    </header>
  );
}
