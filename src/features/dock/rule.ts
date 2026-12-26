import { seesCity } from "~/game/modes";
import { roundOf, roundSizesFor, timeLimitsFor } from "~/game/setup";
import type { Settings } from "~/game/state";
import type { Translate } from "~/lib/i18n";

interface RuleOption {
  id: string;
  name: string;
  hint?: string;
  /** Said next to the mode on the closed button: only what differs from a plain game. */
  short?: string;
  chosen: boolean;
  change: Partial<Settings>;
}

interface Rule {
  label: string;
  /** Short names, which fit next to each other. */
  inRow: boolean;
  /** None where the mode has nothing to choose. */
  options: RuleOption[];
}

function minutes(seconds: number) {
  return `${seconds / 60}′`;
}

/** The one rule a mode leaves open: the clock, the view, or how long a round is. */
export function ruleOf(settings: Settings, t: Translate): Rule {
  const timeLimits = timeLimitsFor(settings);
  if (timeLimits.length > 0) {
    return {
      label: t("timeLimit"),
      inRow: true,
      options: timeLimits.map((limit) => {
        const name = limit ? minutes(limit) : t("noLimit");
        return {
          id: String(limit),
          name,
          short: limit ? name : "",
          chosen: settings.timeLimit === limit,
          change: { timeLimit: limit },
        };
      }),
    };
  }

  if (seesCity(settings)) {
    return {
      label: t("satelliteStyle"),
      inRow: false,
      options: [
        {
          id: "near",
          name: t("lockedView"),
          hint: t("lockedViewHint"),
          chosen: !settings.freeView,
          change: { freeView: false },
        },
        {
          id: "free",
          name: t("freeView"),
          hint: t("freeViewHint"),
          chosen: settings.freeView,
          change: { freeView: true },
        },
      ],
    };
  }

  const round = roundOf(settings);
  return {
    label: t("questions"),
    inRow: true,
    options: roundSizesFor(settings).map((size) => ({
      id: String(size),
      name: size ? String(size) : t("allOfThem"),
      short: size ? String(size) : "",
      chosen: round === size,
      change: { roundSize: size },
    })),
  };
}
