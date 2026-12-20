/**
 * The data scripts' one way in for JSON, from a server or from a file in data/raw: each is a
 * boundary (servers change their answers, raw files are downloaded by hand), so every value is
 * checked against a schema, and a mismatch stops the build with the reason instead of writing
 * a broken map.
 */
import { readFileSync } from "node:fs";
import { z } from "zod";

/** `json` as `schema` describes it; throws, naming `source`, when it doesn't fit. */
export function checkJson<T>(json: unknown, schema: z.ZodType<T>, source: string): T {
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`${source} is not what the build expects:\n${z.prettifyError(parsed.error)}`);
  }

  return parsed.data;
}

export function readJson<T>(path: string, schema: z.ZodType<T>): T {
  return checkJson(JSON.parse(readFileSync(path, "utf8")), schema, path);
}

export async function responseJson<T>(response: Response, schema: z.ZodType<T>): Promise<T> {
  return checkJson(await response.json(), schema, response.url);
}

/** Longitude, latitude, and an elevation some sources add. */
const PositionSchema = z.array(z.number()).min(2);
const PolygonSchema = z.object({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(PositionSchema)),
});
const MultiPolygonSchema = z.object({
  type: z.literal("MultiPolygon"),
  coordinates: z.array(z.array(z.array(PositionSchema))),
});

/** A GeoJSON feature with an area shape and `properties` of the given schema. */
export function AreaFeatureSchema<P extends z.ZodType>(properties: P) {
  return z.object({
    type: z.literal("Feature"),
    properties,
    geometry: z.discriminatedUnion("type", [PolygonSchema, MultiPolygonSchema]),
  });
}

export function AreaCollectionSchema<P extends z.ZodType>(properties: P) {
  return z.object({
    type: z.literal("FeatureCollection"),
    features: z.array(AreaFeatureSchema(properties)),
  });
}
