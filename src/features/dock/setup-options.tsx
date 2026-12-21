import { Lock, LockOpen, X } from "lucide-react";
import { CITY_TIERS } from "~/data/cities";
import { regionById, regionName } from "~/data/regions";
import { useChangeSettings, useGame } from "~/game/game-context";
import { placeCount, timeLimitsFor } from "~/game/setup";
import { useLang } from "~/lib/lang-context";
import { Segmented } from "~/ui/segmented";
import { modeHint } from "./mode-hints";

/**
 * The menu's one line under the modes: the level's own option or the mode's hint on the left,
 * then the population tiers and the time limit where they apply.
 */
export function SetupOptions() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { t } = useLang();
  const timeLimits = timeLimitsFor(settings);

  return (
    <div className="flex h-8 items-center gap-2 text-sm">
      <div className="flex min-w-0 flex-1 items-center">
        <OptionHint />
      </div>
      {settings.level === "cities" && (
        <div className="shrink-0">
          <Segmented
            size="sm"
            label={t.population}
            value={settings.minPopulation}
            onChange={(minPopulation) => change({ minPopulation })}
            options={CITY_TIERS.map((tier) => ({ value: tier, label: `${tier / 1000}k+` }))}
          />
        </div>
      )}
      {timeLimits.length > 0 && (
        <div className="shrink-0">
          <Segmented
            size="sm"
            label={t.timeLimit}
            value={String(settings.timeLimit)}
            onChange={(value) => change({ timeLimit: value === "null" ? null : Number(value) })}
            options={timeLimits.map((limit) => ({
              value: String(limit),
              label: limit ? `${limit / 60}′` : t.noLimit,
            }))}
          />
        </div>
      )}
    </div>
  );
}

/** Municipalities: the province picked on the map. Cities: the view lock. Else the mode's hint. */
function OptionHint() {
  const { settings } = useGame();
  const change = useChangeSettings();
  const { lang, t } = useLang();
  const scope = settings.scope ? regionById(settings.scope) : null;

  if (settings.level === "municipalities" && scope) {
    return (
      <button
        type="button"
        onClick={() => change({ scope: null })}
        className="flex min-w-0 items-center gap-1.5 rounded-full bg-emerald-400/15 py-1 pr-2 pl-3 text-emerald-200 transition hover:bg-emerald-400/25"
      >
        <span className="truncate">
          {regionName(scope, lang)} · {placeCount(settings)}
        </span>
        <X className="size-3.5 shrink-0" />
      </button>
    );
  }

  if (settings.level === "municipalities") {
    return (
      <span className="truncate text-slate-400">
        {t.wholeCountry} · <span className="text-slate-500">{t.pickProvinceHint}</span>
      </span>
    );
  }

  if (settings.level === "cities" && settings.mode !== "all") {
    const free = settings.freeView;
    return (
      <button
        type="button"
        aria-pressed={free}
        title={free ? t.freeViewHint : t.lockedViewHint}
        onClick={() => change({ freeView: !free })}
        className="flex min-w-0 items-center gap-1.5 rounded-full border border-white/10 py-1 pr-3 pl-2.5 text-slate-300 transition hover:bg-white/8 aria-pressed:border-amber-300/40 aria-pressed:text-amber-200"
      >
        {free ? <LockOpen className="size-3.5 shrink-0" /> : <Lock className="size-3.5 shrink-0" />}
        <span className="truncate">{free ? t.freeView : t.lockedView}</span>
      </button>
    );
  }

  return (
    <span className="truncate text-slate-400">{modeHint(settings.level, settings.mode, t)}</span>
  );
}
