import { z } from "zod";
import { CITY_TIERS } from "~/data/city-tiers";
import type { MetroLine } from "~/data/metro";
import { RAIL_LINES } from "~/data/rail-lines";
import { ROAD_KINDS } from "~/data/road-kinds";
import type { Level } from "~/data/regions";
import { modesFor } from "./modes";
import { type MetroStyle, type Mode, ROUND_SIZES, type Settings } from "./state";

/*
 * The settings as schemas, without the map data: links, saved settings and the room server all
 * check against these.
 */

const LEVELS = [
  "provinces",
  "municipalities",
  "plates",
  "cities",
  "roads",
  "trains",
  "rivers",
  "mountains",
  "metro",
] as const satisfies Level[];
const MODES = [
  "find",
  "name",
  "all",
  "route",
  "both",
  "compare",
  "estimate",
] as const satisfies Mode[];
const LINES = ["M1", "M2", "M3", "M4"] as const satisfies MetroLine[];
const STYLES = ["drawn", "satellite"] as const satisfies MetroStyle[];

export const LevelSchema = z.enum(LEVELS);
export const ModeSchema = z.enum(MODES);
/** The 28 provinces' ISO codes, BG-01 to BG-28. */
export const ProvinceIdSchema = z.string().regex(/^BG-(0[1-9]|1\d|2[0-8])$/);
export const MetroLineSchema = z.enum(LINES);
export const RoadKindSchema = z.enum(ROAD_KINDS);
export const RailLineSchema = z.enum(RAIL_LINES);
export const SecondsSchema = z.number().int().positive().max(3600);
export const RoundSizeSchema = z.literal(ROUND_SIZES);
export const TierSchema = z.literal(CITY_TIERS);
export const MetroStyleSchema = z.enum(STYLES);

const FieldsSchema = z.object({
  level: LevelSchema,
  provinces: z.array(ProvinceIdSchema).max(28),
  lines: z.array(MetroLineSchema).max(LINES.length),
  // Games and rooms begun before there were roads and trains don't have these two.
  roads: z.array(RoadKindSchema).max(ROAD_KINDS.length).default([]),
  railways: z.array(RailLineSchema).max(RAIL_LINES.length).default([]),
  mode: ModeSchema,
  timeLimit: SecondsSchema.nullable(),
  roundSize: RoundSizeSchema.nullable(),
  minPopulation: TierSchema,
  freeView: z.boolean(),
  metroStyle: MetroStyleSchema,
});

/** Complete settings, as a room's host sends them. */
export const SettingsSchema: z.ZodType<Settings> = FieldsSchema.refine(
  ({ level, mode }) => modesFor(level).includes(mode),
  "This level doesn't have this mode",
);
