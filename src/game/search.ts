import { z } from "zod";
import { readStored, writeStored } from "~/lib/storage";
import {
  LevelSchema,
  MetroLineSchema,
  MetroStyleSchema,
  ModeSchema,
  ProvinceIdSchema,
  RailLineSchema,
  RoadKindSchema,
  RoundSizeSchema,
  SecondsSchema,
  TierSchema,
} from "./settings-schema";
import { modeOn, seesCity } from "./modes";
import { roundOf } from "./setup";
import type { Settings } from "./state";

const ViewSchema = z.enum(["near", "free"]);

/** Several ids in one link field, as in `BG-16.BG-09`: dots survive in an address unescaped. */
function listField<T extends string>(schema: z.ZodType<T>) {
  return z.string().refine((text) => z.array(schema).safeParse(text.split(".")).success);
}

/** A link's list, in the data's order and without repeats. */
function readList<T extends string>(schema: z.ZodType<T>, text: string | undefined): T[] {
  if (!text) {
    return [];
  }

  return [...new Set(z.array(schema).parse(text.split(".")))].toSorted();
}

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
  /** Municipalities: the provinces' ids, joined by dots. */
  province: field(listField(ProvinceIdSchema)),
  /** Metro: the lines, joined by dots. */
  lines: field(listField(MetroLineSchema)),
  /** Roads: the kinds, joined by dots. */
  roads: field(listField(RoadKindSchema)),
  /** Trains: the main lines, joined by dots. */
  railways: field(listField(RailLineSchema)),
  /** "Name all": seconds on the clock. */
  time: field(SecondsSchema),
  /** "Find" and "name": how many questions; every place when left out. */
  round: field(RoundSizeSchema),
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

  const level = search.level ?? base.level;
  return {
    ...base,
    level,
    mode: modeOn(level, search.mode ?? base.mode),
    // A link names everything its game uses, so a missing province or time means none.
    provinces: readList(ProvinceIdSchema, search.province),
    lines: readList(MetroLineSchema, search.lines),
    roads: readList(RoadKindSchema, search.roads),
    railways: readList(RailLineSchema, search.railways),
    timeLimit: search.time ?? null,
    roundSize: search.round ?? null,
    minPopulation: search.pop ?? base.minPopulation,
    freeView: search.view ? search.view === "free" : base.freeView,
    metroStyle: search.map ?? base.metroStyle,
  };
}

/** The link for some settings: only what applies to their level and mode. */
export function searchFromSettings(settings: Settings): GameSearch {
  const search: GameSearch = { level: settings.level, mode: settings.mode };
  if (settings.level === "municipalities" && settings.provinces.length > 0) {
    search.province = settings.provinces.join(".");
  }

  if (settings.mode === "all" && settings.timeLimit) {
    search.time = settings.timeLimit;
  }

  const round = roundOf(settings);
  if (round) {
    search.round = round;
  }

  if (settings.level === "cities") {
    search.pop = settings.minPopulation;
    if (seesCity(settings)) {
      search.view = settings.freeView ? "free" : "near";
    }
  }

  if (settings.level === "roads" && settings.roads.length > 0) {
    search.roads = settings.roads.join(".");
  }

  if (settings.level === "trains" && settings.railways.length > 0) {
    search.railways = settings.railways.join(".");
  }

  if (settings.level === "metro") {
    search.map = settings.metroStyle;
    if (settings.lines.length > 0) {
      search.lines = settings.lines.join(".");
    }
  }

  return search;
}

/** Whether two settings open the same game from a link; how the metro map looks doesn't count. */
export function sameLink(a: Settings, b: Settings) {
  const { metroStyle } = a;
  const theirs = searchFromSettings({ ...b, metroStyle });
  return JSON.stringify(searchFromSettings(a)) === JSON.stringify(theirs);
}

const SETTINGS_KEY = "settings";

const DEFAULT_SETTINGS: Settings = {
  level: "provinces",
  provinces: [],
  lines: [],
  roads: [],
  railways: [],
  mode: "find",
  timeLimit: null,
  roundSize: null,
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
  return sameSearch(canonical, search) ? null : canonical;
}

/** Whether two searches are the same address. */
export function sameSearch(a: GameSearch, b: GameSearch) {
  const keys = Object.keys(GameSearchSchema.shape) as Array<keyof GameSearch>;
  return keys.every((key) => a[key] === b[key]);
}

/** Saves from when a game took one province, or the whole country, as its `scope`. */
const OldScopeSchema = z.object({ scope: ProvinceIdSchema }).transform((old) => [old.scope]);

/**
 * Settings this browser saved, checked field by field: an old or broken save keeps `fallback`
 * for anything it gets wrong.
 * @internal
 */
export function cleanSettings(saved: unknown, fallback: Settings): Settings {
  const oldScope = OldScopeSchema.safeParse(saved);
  const SavedSettingsSchema = z.object({
    level: LevelSchema.catch(fallback.level),
    mode: ModeSchema.catch(fallback.mode),
    provinces: z.array(ProvinceIdSchema).catch(oldScope.data ?? []),
    lines: z.array(MetroLineSchema).catch([]),
    roads: z.array(RoadKindSchema).catch([]),
    railways: z.array(RailLineSchema).catch([]),
    timeLimit: SecondsSchema.nullable().catch(null),
    roundSize: RoundSizeSchema.nullable().catch(null),
    minPopulation: TierSchema.catch(fallback.minPopulation),
    freeView: z.boolean().catch(fallback.freeView),
    metroStyle: MetroStyleSchema.catch(fallback.metroStyle),
  });

  const parsed = SavedSettingsSchema.safeParse(saved);
  if (!parsed.success) {
    return fallback;
  }

  return { ...parsed.data, mode: modeOn(parsed.data.level, parsed.data.mode) };
}
