import {
  Crosshair,
  ListChecks,
  MapPinned,
  MousePointerClick,
  Route,
  TextCursorInput,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Mode } from "~/game/state";
import { useChangeSettings, useGame } from "~/game/game-context";
import { canRoute, modesFor } from "~/game/setup";
import type { Strings } from "~/lib/i18n";
import { useLang } from "~/lib/lang-context";
import { modeHint } from "./mode-hints";

const GRID_COLUMNS: Record<number, string> = {
  3: "grid-cols-3",
  4: "grid-cols-4",
};

const MODE_ICONS: Record<Mode, ReactNode> = {
  find: <MousePointerClick />,
  name: <TextCursorInput />,
  all: <ListChecks />,
  route: <Route />,
  both: <MapPinned />,
};

const MODE_TITLES = {
  find: "modeFind",
  name: "modeName",
  all: "modeAll",
  route: "modeRoute",
  both: "modeBoth",
} as const satisfies Record<Mode, keyof Strings>;

/** The modes the level plays, as a row of cards. */
export function ModeCards() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const { level, mode } = settings;
  const modes = modesFor(level);

  return (
    <div className={`grid gap-2 ${GRID_COLUMNS[modes.length]}`}>
      {modes.map((card) => (
        <button
          key={card}
          type="button"
          aria-pressed={mode === card}
          title={modeHint(level, card, t)}
          disabled={card === "route" && !canRoute(settings)}
          onClick={() => change({ mode: card })}
          className="group flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border border-white/8 bg-white/3 px-1 text-center transition hover:border-white/20 hover:bg-white/6 aria-pressed:border-emerald-400/60 aria-pressed:bg-emerald-400/10"
        >
          <span className="text-slate-400 transition group-aria-pressed:text-emerald-300 [&>svg]:size-5">
            {/* Cities are found by pin, not by clicking a shape. */}
            {level === "cities" && card === "find" ? <Crosshair /> : MODE_ICONS[card]}
          </span>
          <span className="max-w-full truncate text-sm font-semibold text-slate-100">
            {t[MODE_TITLES[card]]}
          </span>
        </button>
      ))}
    </div>
  );
}
