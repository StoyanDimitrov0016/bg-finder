import { defineConfig } from "cf/config";

/**
 * The game on Cloudflare Workers: static assets only, no Worker code yet, so it stays on the
 * free plan, where requests for static assets are free and unlimited. A Worker entrypoint
 * (rooms, accounts, Durable Objects) comes later; see docs/future-plans.md.
 */
export default defineConfig({
  worker: {
    name: "bg-finder",
    compatibilityDate: "2026-12-21",
    assets: {
      // The router owns every path: unknown ones get index.html, and the app shows its 404.
      notFoundHandling: "single-page-application",
    },
  },
});
