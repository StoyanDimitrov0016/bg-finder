import { z } from "zod";
import { CITY_TIERS } from "~/data/cities";
import { type Level, regionById } from "~/data/regions";
import { readStored, writeStored } from "~/lib/storage";
import type { MetroStyle, Mode, Settings } from "./state";

const LEVELS = [
  "provinces",
  "municipalities",
  "plates",
  "cities",
  "metro",
] as const satisfies Level[];
const MODES = ["find", "name", "all", "route", "both"] as const satisfies Mode[];

const LevelSchema = z.enum(LEVELS);
const ModeSchema = z.enum(MODES);
const ProvinceSchema = z.string().refine((id) => regionById(id) !== null);
const SecondsSchema = z.number().int().positive();
const TierSchema = z.literal(CITY_TIERS);
const ViewSchema = z.enum(["near", "free"]);
const MetroStyleSchema = z.enum(["drawn", "satellite"] as const satisfies MetroStyle[]);

/** A search field: optional, and undefined when invalid (the router drops undefined fields). */
function field<T extends z.ZodType>(schema: T) {
  // The router needs undefined here, not null: null would be written into the link.
  // oxlint-disable-next-line unicorn/no-useless-undefined
  return schema.optional().catch(undefined);
}

/**
 * The settings a link carries, such as `?level=cities&mode=find&pop=100000&view=free` or
 * `?level=metro&mode=name&map=satellite`: the `/`
 * route's `validateSearch`. Every field is optional, and an invalid one becomes undefined, so a
 * broken link still opens the game. (The router spreads the result over the raw params, so each
 * field must be named here to replace its raw value.)
 */
export const GameSearchSchema = z.object({
  level: field(LevelSchema),
  mode: field(ModeSchema),
  /** Municipalities: one province's id. */
  province: field(ProvinceSchema),
  /** "Name all": seconds on the clock. */
  time: field(SecondsSchema),
  /** Cities: the smallest population in the game. */
  pop: field(TierSchema),
  /** Cities: the satellite image stays near the city, or pans freely. */
  view: field(ViewSchema),
  /** Metro: the drawn map or the satellite image. */
  map: field(MetroStyleSchema),
});

export type GameSearch = z.infer<typeof GameSearchSchema>;

/** Settings from a link, over `base` for what the link leaves out. */
export function settingsFromSearch(base: Settings, search: GameSearch): Settings {
  if (Object.values(search).every((value) => value === undefined)) {
    return base;
  }

  return {
    ...base,
    level: search.level ?? base.level,
    mode: search.mode ?? base.mode,
    // A link names everything its game uses, so a missing province or time means none.
    scope: search.province ?? null,
    timeLimit: search.time ?? null,
    minPopulation: search.pop ?? base.minPopulation,
    freeView: search.view ? search.view === "free" : base.freeView,
    metroStyle: search.map ?? base.metroStyle,
  };
}

/** The link for some settings: only what applies to their level and mode. */
export function searchFromSettings(settings: Settings): GameSearch {
  const search: GameSearch = { level: settings.level, mode: settings.mode };
  if (settings.level === "municipalities" && settings.scope) {
    search.province = settings.scope;
  }

  if (settings.mode === "all" && settings.timeLimit) {
    search.time = settings.timeLimit;
  }

  if (settings.level === "cities") {
    search.pop = settings.minPopulation;
    if (settings.mode !== "all") {
      search.view = settings.freeView ? "free" : "near";
    }
  }

  if (settings.level === "metro") {
    search.map = settings.metroStyle;
  }

  return search;
}

const SETTINGS_KEY = "settings";

const DEFAULT_SETTINGS: Settings = {
  level: "provinces",
  scope: null,
  mode: "find",
  timeLimit: null,
  minPopulation: 50_000,
  freeView: false,
  metroStyle: "drawn",
};

/** The settings this browser used last, or the defaults. */
export function savedSettings(): Settings {
  // Read as anything: cleanSettings keeps each valid field and defaults the rest.
  return cleanSettings(readStored(SETTINGS_KEY, z.unknown()), DEFAULT_SETTINGS);
}

/** Remembers settings for the next visit without a link. */
export function saveSettings(settings: Settings) {
  writeStored(SETTINGS_KEY, settings);
}

/**
 * The full link for what a visit opened with: the link's own settings over the saved ones,
 * without anything invalid or unused. Null when the link is that already.
 */
export function canonicalSearch(search: GameSearch): GameSearch | null {
  const canonical = searchFromSettings(settingsFromSearch(savedSettings(), search));
  const keys = Object.keys(GameSearchSchema.shape) as Array<keyof GameSearch>;
  return keys.every((key) => canonical[key] === search[key]) ? null : canonical;
}

/**
 * Settings this browser saved, checked field by field: an old or broken save keeps `fallback`
 * for anything it gets wrong.
 */
export function cleanSettings(saved: unknown, fallback: Settings): Settings {
  const SavedSettingsSchema = z.object({
    level: LevelSchema.catch(fallback.level),
    mode: ModeSchema.catch(fallback.mode),
    scope: ProvinceSchema.nullable().catch(null),
    timeLimit: SecondsSchema.nullable().catch(null),
    minPopulation: TierSchema.catch(CITY_TIERS[1]),
    freeView: z.boolean().catch(fallback.freeView),
    metroStyle: MetroStyleSchema.catch(fallback.metroStyle),
  });

  const parsed = SavedSettingsSchema.safeParse(saved);
  return parsed.success ? parsed.data : fallback;
}
