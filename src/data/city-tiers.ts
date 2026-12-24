/** The population floors a city game can be played at. */
export const CITY_TIERS = [100_000, 50_000, 20_000, 10_000] as const;
export type CityTier = (typeof CITY_TIERS)[number];
