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
import { lines } from "~/data/metro";
import { placeName } from "~/data/places";
import { RAIL_LINES, railNumber } from "~/data/rail-lines";
import { railEnds } from "~/data/transport";
import { ROAD_KINDS } from "~/data/road-kinds";
import { useChangeSettings, useGame } from "~/game/game-context";
import type { Settings } from "~/game/state";
import { asksPeople, seesCity } from "~/game/modes";
import {
  placeCount,
  roundOf,
  roundSizesFor,
  timeLimitsFor,
  toggleLine,
  toggleRailway,
  toggleRoads,
} from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { MODE_TITLES, modeHint } from "./mode-hints";
import { provincesLabel } from "./settings-summary";
import { SwitchTray } from "./switch-tray";
import { SMALL_SEGMENT, SMALL_TRAY } from "~/ui/segment-styles";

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

/** Which places: provinces picked on the map, metro or railway lines, kinds of road, the size of the cities, or all. */
function AreaOption() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();

  if (settings.level === "municipalities") {
    return <PickedProvinces />;
  }

  if (settings.level === "metro" || settings.level === "roads" || settings.level === "trains") {
    return <Switches />;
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

/** The metro's lines, the kinds of road, or the railway's lines, which the map picks too. */
function Switches() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { lang, t } = useLang();

  return (
    <>
      {settings.level === "trains" && (
        <SwitchTray
          label={t("railLines")}
          options={RAIL_LINES.map((line) => ({
            value: line,
            label: railNumber(line),
            hint: railEnds(line)
              .map((id) => placeName(id, lang))
              .join(" – "),
          }))}
          chosen={settings.railways}
          onToggle={(line) => change(toggleRailway(settings, line))}
        />
      )}
      {settings.level === "metro" && (
        <SwitchTray
          label={t("metroLines")}
          options={lines.map(({ id, color }) => ({ value: id, label: id, color }))}
          chosen={settings.lines}
          onToggle={(line) => change(toggleLine(settings, line))}
        />
      )}
      {settings.level === "roads" && (
        <SwitchTray
          label={t("roads")}
          options={ROAD_KINDS.map((kind) => ({ value: kind, label: t(kind) }))}
          chosen={settings.roads}
          onToggle={(kind) => change(toggleRoads(settings, kind))}
        />
      )}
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
