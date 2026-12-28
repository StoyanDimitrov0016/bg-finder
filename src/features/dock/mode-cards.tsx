import { cn } from "cn";
import {
  ChartNoAxesColumn,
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
import { asksPeople, modesFor } from "~/game/modes";
import { canRoute, modeChange } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { CARD_TITLES, modeHint } from "./mode-hints";
import { ToggleGroup, ToggleGroupItem } from "~/ui/toggle-group";

const GRID_COLUMNS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5 gap-1.5 @md:gap-2",
};

const MODE_ICONS: Record<Mode, ReactNode> = {
  find: <MousePointerClick />,
  name: <TextCursorInput />,
  all: <ListChecks />,
  route: <Route />,
  both: <MapPinned />,
  compare: <ChartNoAxesColumn />,
  estimate: <ChartNoAxesColumn />,
};

/** The modes the level plays, as a row of cards. The two about people share one: the options tell. */
export function ModeCards() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const { level, mode } = settings;
  const cards = modesFor(level).filter((each) => each !== "estimate");

  return (
    <ToggleGroup
      label={t("mode")}
      value={asksPeople(mode) ? "compare" : mode}
      onChange={(next) => next && change(modeChange(settings, next))}
      className={cn("grid gap-2", GRID_COLUMNS[cards.length])}
    >
      {cards.map((card) => (
        <ToggleGroupItem
          key={card}
          value={card}
          title={modeHint(level, card, t)}
          disabled={card === "route" && !canRoute(settings)}
          className="group border-border bg-foreground/3 hover:border-foreground/20 hover:bg-foreground/6 aria-pressed:border-good/60 aria-pressed:bg-good/10 flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-xl border px-1 text-center"
        >
          <span className="text-muted-foreground group-aria-pressed:text-success transition [&>svg]:size-5">
            {/* Cities are found by pin, not by clicking a shape. */}
            {level === "cities" && card === "find" ? <Crosshair /> : MODE_ICONS[card]}
          </span>
          <span className="text-foreground max-w-full truncate text-xs font-semibold @sm:text-sm">
            {t(CARD_TITLES[card])}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
