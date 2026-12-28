/** The kinds of road a game can play, the biggest first. Apart from the roads: links check it too. */
export const ROAD_KINDS = ["motorway", "european", "national"] as const;
export type RoadKind = (typeof ROAD_KINDS)[number];
