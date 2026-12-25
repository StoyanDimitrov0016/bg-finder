/** Esri World Imagery: satellite tiles with no labels, so the image never names a place. */
export const IMAGERY_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
/** Now and then the server drops a connection: a tile is quickly asked for again this often. */
export const MAX_TILE_RETRIES = 3;
export const TILE_RETRY_MS = 400;
