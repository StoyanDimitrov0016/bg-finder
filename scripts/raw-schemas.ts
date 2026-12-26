/**
 * The raw files in data/raw that one script writes and another reads, so both check against
 * the same shape.
 */
import { z } from "zod";

const LatLonSchema = z.object({ lat: z.number(), lon: z.number() });

/** What Overpass answers for scripts/fetch-metro-osm.ts, as far as scripts/build-metro.ts reads. */
export const OsmResponseSchema = z.object({
  osm3s: z.object({ timestamp_osm_base: z.string() }).partial().optional(),
  elements: z.array(
    z.object({
      type: z.enum(["node", "way", "relation"]),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      nodes: z.array(z.number()).optional(),
      geometry: z.array(LatLonSchema).optional(),
      tags: z.record(z.string(), z.string()).optional(),
      members: z
        .array(
          z.object({
            type: z.string(),
            role: z.string(),
            geometry: z.array(LatLonSchema).optional(),
          }),
        )
        .optional(),
    }),
  ),
});

/** data/raw/wikidata-metro.json, from scripts/fetch-metro.ts. */
export const WikidataMetroSchema = z.object({
  lines: z.array(z.object({ id: z.string(), rgb: z.string() })),
  stations: z.record(
    z.string(),
    z.object({
      bg: z.string().nullable(),
      en: z.string().nullable(),
      coord: z.string().nullable(),
      opened: z.string().nullable(),
      lines: z.array(z.string()),
    }),
  ),
  adjacent: z.array(z.object({ station: z.string(), next: z.string(), line: z.string() })),
  transfers: z.array(z.tuple([z.string(), z.string()])),
});

/** data/raw/wikidata-population.json, from scripts/fetch-population.ts. */
export const PopulationSchema = z.object({
  /** The day everyone was counted. */
  day: z.iso.date(),
  /** People by the place's Wikidata id. */
  people: z.record(z.string(), z.number().int().positive()),
});

const LonLatPointSchema = z.tuple([z.number(), z.number()]);

/** data/raw/osm-transport.json, from scripts/fetch-transport.ts. */
export const TransportSchema = z.object({
  date: z.string(),
  /** Each road's route relation, as the ids of its ways. */
  roads: z.array(z.object({ ref: z.string(), network: z.string(), ways: z.array(z.number()) })),
  ways: z.record(z.string(), z.array(LonLatPointSchema)),
  rails: z.array(z.array(LonLatPointSchema)),
  stations: z.array(z.object({ name: z.string(), lonLat: LonLatPointSchema })),
});

/** data/raw/osm-nature.json, from scripts/fetch-nature.ts. */
export const NatureSchema = z.object({
  date: z.string(),
  /** Every river's ways, by its name. */
  rivers: z.record(z.string(), z.array(z.array(LonLatPointSchema))),
  /** The outer rings of an area, by its relation. */
  areas: z.record(z.string(), z.array(z.array(LonLatPointSchema))),
});
