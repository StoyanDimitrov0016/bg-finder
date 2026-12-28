import { cn } from "cn";
import {
  ChartNoAxesColumn,
  ListOrdered,
  ListChecks,
  MousePointerClick,
  X,
  Map as MapIcon,
  Route,
  Satellite,
  Timer,
} from "lucide-react";
import type { ReactNode } from "react";
import { CITY_TIERS } from "~/data/city-tiers";
import { type MetroLine, lines } from "~/data/metro";
import { useChangeSettings, useGame } from "~/game/game-context";
import type { Settings } from "~/game/state";
import { asksPeople, seesCity } from "~/game/modes";
import { placeCount, roundOf, roundSizesFor, timeLimitsFor, toggleLine } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { MODE_TITLES, modeHint } from "./mode-hints";
import { provincesLabel } from "./settings-summary";
import { SMALL_SEGMENT, SMALL_TRAY } from "~/ui/segment-styles";
import { Toggle } from "~/ui/toggle-group";

/**
 * The menu's two lines under the modes, the same two on every level: which places are played,
 * then how. A line with nothing to choose says what applies, so nothing moves between levels.
 */
export function SetupOptions() {
  const { settings } = useGame();
  const { t } = useLang();

  return (
    <div className="flex flex-col gap-1.5 text-sm">
      <OptionRow icon={<MapIcon />} label={t("area")}>
        <AreaOption />
      </OptionRow>
      <OptionRow icon={rulesIcon(settings)} label={t("rules")}>
        <RulesOption />
      </OptionRow>
    </div>
  );
}

/**
 * What the second line chooses: the clock, which game about people, how the city is seen, or how
 * long the round is.
 */
function rulesIcon(settings: Settings) {
  if (timeLimitsFor(settings).length > 0) {
    return <Timer />;
  }

  if (asksPeople(settings.mode)) {
    return <ChartNoAxesColumn />;
  }

  if (seesCity(settings)) {
    return <Satellite />;
  }

  if (settings.mode === "all") {
    return <ListChecks />;
  }

  return settings.mode === "route" ? <Route /> : <ListOrdered />;
}

interface OptionRowProps {
  icon: ReactNode;
  /** For screen readers and as a tooltip. */
  label: string;
  children: ReactNode;
}

function OptionRow({ icon, label, children }: OptionRowProps) {
  return (
    <div className="flex h-8 items-center gap-3">
      <span title={label} className="text-muted-foreground shrink-0 pl-1 [&>svg]:size-4.5">
        {icon}
        <span className="sr-only">{label}</span>
      </span>
      <div className="flex min-w-0 flex-1 items-center">{children}</div>
    </div>
  );
}

/** Which places: provinces picked on the map, metro lines, the size of the cities, or all. */
function AreaOption() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();

  if (settings.level === "municipalities") {
    return <PickedProvinces />;
  }

  if (settings.level === "metro") {
    return <LinePicker />;
  }

  if (settings.level === "cities") {
    return (
      <>
        <Segmented
          size="sm"
          label={t("population")}
          value={String(settings.minPopulation)}
          onChange={(value) => {
            const tier = CITY_TIERS.find((size) => String(size) === value);
            if (tier) {
              change({ minPopulation: tier });
            }
          }}
          options={CITY_TIERS.map((tier) => ({ value: String(tier), label: `${tier / 1000}k+` }))}
        />
        <span className="text-muted-foreground ml-2.5 tabular-nums">{placeCount(settings)}</span>
      </>
    );
  }

  return (
    <span className="text-foreground/85 truncate">
      {t("wholeCountry")}
      <span className="text-muted-foreground ml-1.5 tabular-nums">{placeCount(settings)}</span>
    </span>
  );
}

function PickedProvinces() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { lang, t } = useLang();

  if (settings.provinces.length === 0) {
    return (
      <span className="text-foreground/85 flex min-w-0 items-center">
        <span className="truncate">{t("wholeCountry")}</span>
        <span className="text-muted-foreground ml-1.5 tabular-nums">{placeCount(settings)}</span>
        <span className="text-muted-foreground ml-3 flex shrink-0 items-center gap-1">
          <MousePointerClick className="size-3.5" />
          {t("pickOnMap")}
        </span>
      </span>
    );
  }

  return (
    <>
      <div className={cn("flex min-w-0", SMALL_TRAY)}>
        <button
          type="button"
          onClick={() => change({ provinces: [] })}
          className={cn(
            "flex min-w-0 items-center gap-1.5 bg-selected shadow-sm transition outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            SMALL_SEGMENT,
          )}
        >
          <span className="truncate">{provincesLabel(settings, lang, t)}</span>
          <X className="text-muted-foreground size-3.5 shrink-0" />
        </button>
      </div>
      <span className="text-muted-foreground ml-2.5 tabular-nums">{placeCount(settings)}</span>
    </>
  );
}

/** The four lines as switches: the first pressed is played alone, more add to it. */
function LinePicker() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const isPlayed = (id: MetroLine) => settings.lines.length === 0 || settings.lines.includes(id);

  return (
    <>
      <fieldset aria-label={t("metroLines")} className={cn("flex min-w-0 gap-0.5", SMALL_TRAY)}>
        {lines.map((line) => (
          <Toggle
            key={line.id}
            pressed={isPlayed(line.id)}
            onPressedChange={() => change(toggleLine(settings, line.id))}
            className={cn(
              "group flex items-center gap-1.5 text-muted-foreground hover:text-foreground aria-pressed:bg-selected aria-pressed:text-foreground aria-pressed:shadow-sm",
              SMALL_SEGMENT,
            )}
          >
            <span
              className="h-1 w-2 rounded-full opacity-50 group-aria-pressed:opacity-100 @md:w-3"
              style={{ backgroundColor: line.color }}
            />
            {line.id}
          </Toggle>
        ))}
      </fieldset>
      <span className="text-muted-foreground ml-2.5 tabular-nums">{placeCount(settings)}</span>
    </>
  );
}

/**
 * How: the clock for "name all", which game about people, the satellite view for city rounds, the
 * round's length, or a hint.
 */
function RulesOption() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const timeLimits = timeLimitsFor(settings);
  const roundSizes = roundSizesFor(settings);
  const round = roundOf(settings);

  if (timeLimits.length > 0) {
    return (
      <Segmented
        size="sm"
        label={t("timeLimit")}
        value={String(settings.timeLimit)}
        onChange={(value) => change({ timeLimit: value === "null" ? null : Number(value) })}
        options={timeLimits.map((limit) => ({
          value: String(limit),
          label: limit ? `${limit / 60}′` : t("noLimit"),
        }))}
      />
    );
  }

  if (asksPeople(settings.mode)) {
    return (
      <Segmented
        size="sm"
        label={t("mode")}
        value={settings.mode}
        onChange={(mode) => change({ mode })}
        options={(["compare", "estimate"] as const).map((mode) => ({
          value: mode,
          label: t(MODE_TITLES[mode]),
        }))}
      />
    );
  }

  if (seesCity(settings)) {
    return (
      <Segmented
        size="sm"
        label={t("satelliteStyle")}
        value={settings.freeView ? "free" : "near"}
        onChange={(view) => change({ freeView: view === "free" })}
        options={[
          { value: "near", label: t("lockedView"), hint: t("lockedViewHint") },
          { value: "free", label: t("freeView"), hint: t("freeViewHint") },
        ]}
      />
    );
  }

  if (roundSizes.length > 0) {
    return (
      <Segmented
        size="sm"
        label={t("questions")}
        value={String(round)}
        onChange={(value) =>
          change({ roundSize: roundSizes.find((size) => String(size) === value) ?? null })
        }
        options={roundSizes.map((size) => ({
          value: String(size),
          label: size ? String(size) : t("allOfThem"),
        }))}
      />
    );
  }

  return (
    <span className="text-muted-foreground truncate">
      {modeHint(settings.level, settings.mode, t)}
    </span>
  );
}
