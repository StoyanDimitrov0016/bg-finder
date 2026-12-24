import { bindings, defineConfig, exports } from "cf/config";
import * as entrypoint from "./src/server/index.ts" with { type: "cf-worker" };

/**
 * The game on Cloudflare Workers, on the free plan. The game itself is static assets, whose
 * requests are free and unlimited; only `/api/*` (rooms) runs code, in the Worker and its
 * Durable Objects. Over a free limit those requests fail until midnight UTC: nothing is charged.
 */
export default defineConfig({
  worker: {
    name: "bg-finder",
    entrypoint,
    compatibilityDate: "2026-12-21",
    assets: {
      // The router owns every path: unknown ones get index.html, and the app shows its 404.
      notFoundHandling: "single-page-application",
      runWorkerFirst: ["/api/*", "/_serverFn/*"],
    },
    env: {
      // Anything but "on" closes the rooms; solo games don't need them.
      ROOMS: bindings.text<string>("on"),
      // Per visitor, each minute.
      CREATE_LIMIT: bindings.rateLimit({ namespace: "4201", simple: { limit: 5, period: 60 } }),
      JOIN_LIMIT: bindings.rateLimit({ namespace: "4202", simple: { limit: 20, period: 60 } }),
    },
    exports: {
      RoomObject: exports.durableObject({ storage: "sqlite" }),
      RoomQuota: exports.durableObject({ storage: "sqlite" }),
    },
  },
});
