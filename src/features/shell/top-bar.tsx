import { motion } from "motion/react";
import { Check, RotateCcw, X } from "lucide-react";
import type { ReactNode } from "react";
import { useGame } from "~/game/game-context";
import { scoreboard } from "~/game/scoreboard";
import { formatTime } from "~/lib/i18n";
import { keepFocus } from "~/lib/keep-focus";
import { useLang } from "~/lib/lang-context";
import { Brand, HEADER_ROW, LangSwitch } from "./brand";

interface TopBarProps {
  /** In the header's middle while no game is on. */
  menu: ReactNode;
  /** Null in a room, where nobody restarts alone. */
  onRestart: (() => void) | null;
  onQuit: () => void;
  quitLabel: string;
  /** See `Brand`. */
  onHome: (() => void) | null;
}

/** The header: the name, the score and clock while playing, and the language switch. */
export function TopBar({ menu, onRestart, onQuit, quitLabel, onHome }: TopBarProps) {
  const state = useGame();
  const { t } = useLang();
  const playing = state.phase === "playing";
  const route = state.route;
  const { answered, total, correct, progress, clockMs, lowTime } = scoreboard(state);
  const iconButton =
    "tap-area grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/10 hover:text-foreground";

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
                <Check className="size-3.5" />
                {correct}
              </span>
            )}
            <span className="text-muted-foreground mx-1 tabular-nums">
              {answered}/{total}
            </span>
            <span
              className="text-foreground/85 data-low:text-destructive w-12 text-center tabular-nums data-low:animate-pulse"
              data-low={lowTime ? "" : null}
            >
              {formatTime(clockMs)}
            </span>
            {onRestart && (
              <button
                type="button"
                onClick={onRestart}
                aria-label={t.restart}
                title={t.restart}
                className={iconButton}
              >
                <RotateCcw className="size-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onQuit}
              aria-label={quitLabel}
              title={quitLabel}
              className={iconButton}
            >
              <X className="size-4" />
            </button>
          </div>
        )}

        <LangSwitch />
      </div>
    </header>
  );
}
