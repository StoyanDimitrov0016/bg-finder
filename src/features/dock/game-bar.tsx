import { cn } from "cn";
import {
  ChartNoAxesColumn,
  Crosshair,
  ListChecks,
  ListFilter,
  MapPinned,
  MousePointerClick,
  Route,
  TextCursorInput,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";
import type { Level } from "~/data/regions";
import { LEVEL_ICONS } from "~/features/levels/level-icons";
import { useChangeSettings, useGame } from "~/game/game-context";
import { LEVEL_GROUPS } from "~/game/levels";
import { modesFor } from "~/game/modes";
import { canRoute, levelChange, modeChange, placeCount } from "~/game/setup";
import type { Mode } from "~/game/state";
import { useLang } from "~/lib/lang-context";
import { Picker } from "~/ui/picker";
import { PICKER_BUTTON } from "~/ui/picker-face";
import { MODE_TITLES, modeHint } from "./mode-hints";
import { ruleOf } from "./rule";
import { ALL, PLACE_COUNTS, type Scope, scopeOf } from "./scope";

const GROUPS = ["territory", "transport", "nature"] as const;

const MODE_ICONS: Record<Mode, ReactNode> = {
  find: <MousePointerClick />,
  name: <TextCursorInput />,
  all: <ListChecks />,
  route: <Route />,
  both: <MapPinned />,
  compare: <ChartNoAxesColumn />,
  estimate: <Users />,
};

interface GameBarProps {
  /** What starts the game. */
  children: ReactNode;
}

/**
 * What to play, in one bar: the level, the mode with its one rule, and the places, which can be
 * picked on the map as well, or are all in play where a level has nothing to narrow down. All
 * three always stand there at the same size, so nothing moves under the pointer whatever is
 * chosen. The solo menu and a room's host share it.
 */
export function GameBar({ children }: GameBarProps) {
  const { settings } = useGame();
  const { lang, t } = useLang();
  const scope = scopeOf(settings, lang, t);
  const count = t(PLACE_COUNTS[settings.level], { count: placeCount(settings) });

  return (
    <div data-bar="" className="flex flex-col gap-2 @3xl:flex-row">
      <div className="grid flex-1 grid-cols-2 gap-2 @3xl:grid-cols-3">
        <LevelPicker />
        <ModePicker />
        <div className="col-span-2 grid h-11 @3xl:col-span-1">
          {scope ? (
            <PlacesPicker scope={scope} count={count} />
          ) : (
            <p
              className={cn(
                PICKER_BUTTON,
                "text-muted-foreground pointer-events-none border-dashed bg-transparent",
              )}
            >
              {t("allOf", { places: count })}
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

function LevelPicker() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const Icon = LEVEL_ICONS[settings.level];

  return (
    <Picker
      label={t("levels")}
      icon={<Icon />}
      groups={GROUPS.map((group) => ({
        id: group,
        label: t(group),
        options: LEVEL_GROUPS[group].map((level: Level) => {
          const LevelIcon = LEVEL_ICONS[level];
          return { id: level, name: t(level), lead: <LevelIcon /> };
        }),
      }))}
      chosen={[settings.level]}
      onPick={(id) => {
        const level = Object.values(LEVEL_GROUPS)
          .flat()
          .find((each) => each === id);
        if (level) {
          change(levelChange(settings, level));
        }
      }}
    >
      <span className="truncate font-semibold">{t(settings.level)}</span>
    </Picker>
  );
}

function ModePicker() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const { level, mode } = settings;
  const modes = modesFor(level).filter((each) => each !== "route" || canRoute(settings));
  const rule = ruleOf(settings, t);
  const rules = rule.options.map((option) => ({ ...option, id: `rule-${option.id}` }));
  const ruled = rules.find((option) => option.chosen);

  /** Cities are found by pin, not by clicking a shape. */
  function iconOf(each: Mode) {
    return level === "cities" && each === "find" ? <Crosshair /> : MODE_ICONS[each];
  }

  return (
    <Picker
      label={t("mode")}
      icon={iconOf(mode)}
      groups={[
        {
          id: "modes",
          options: modes.map((each) => ({
            id: each,
            name: t(MODE_TITLES[each]),
            hint: modeHint(level, each, t),
            lead: iconOf(each),
          })),
        },
        ...(rules.length > 0
          ? [{ id: "rule", label: rule.label, inRow: rule.inRow, options: rules }]
          : []),
      ]}
      chosen={ruled ? [mode, ruled.id] : [mode]}
      onPick={(id) => {
        const next = modes.find((each) => each === id);
        const option = rules.find((each) => each.id === id);
        if (next && next !== mode) {
          change(modeChange(settings, next));
        } else if (option) {
          change(option.change);
        }
      }}
    >
      <span className="truncate font-semibold">
        {t(mode === "compare" ? "compareShort" : MODE_TITLES[mode])}
      </span>
      {ruled?.short && (
        <span className="text-muted-foreground ml-auto shrink-0">{ruled.short}</span>
      )}
    </Picker>
  );
}

interface PlacesPickerProps {
  scope: Scope;
  count: string;
}

function PlacesPicker({ scope, count }: PlacesPickerProps) {
  const change = useChangeSettings();
  const { label, all, items, multiple } = scope;
  const picked = items.filter((item) => item.picked);

  return (
    <Picker
      label={label}
      icon={<ListFilter />}
      multiple={multiple}
      groups={[
        ...(all ? [{ id: "all", options: [{ id: ALL, name: all.name }] }] : []),
        {
          id: "items",
          options: items.map(({ id, name, hint, number, color }) => ({
            id,
            name,
            ...(hint && { hint }),
            ...(number && { lead: <b className="text-foreground">{number}</b> }),
            ...(color && {
              lead: <span className="h-1.5 w-4 rounded-full" style={{ backgroundColor: color }} />,
            }),
          })),
        },
      ]}
      chosen={picked.length > 0 ? picked.map(({ id }) => id) : [ALL]}
      onPick={(id) => {
        const next = id === ALL ? all : items.find((item) => item.id === id);
        if (next) {
          change(next.change);
        }
      }}
    >
      {/* Where there is room for one of the two, it's what was picked, or else how many. */}
      {picked.length > 0 ? (
        <>
          <span className="truncate">
            {picked.map(({ name, number }) => number ?? name).join(", ")}
          </span>
          <span className="text-muted-foreground ml-auto shrink-0 @max-[11rem]/value:hidden">
            {count}
          </span>
        </>
      ) : (
        <>
          <span className="truncate @max-[13rem]/value:hidden">{all?.name}</span>
          <span className="@[13rem]/value:text-muted-foreground truncate @[13rem]/value:ml-auto @[13rem]/value:shrink-0">
            {count}
          </span>
        </>
      )}
    </Picker>
  );
}
