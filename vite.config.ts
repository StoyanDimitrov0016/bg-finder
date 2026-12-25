import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  build: {
    // The first browsers with `light-dark()` (spring 2024). For older ones the build would replace
    // it with something that can't keep an area dark on a light page, as the satellite maps are.
    cssTarget: ["chrome123", "edge123", "firefox120", "safari17.5"],
    rolldownOptions: {
      output: {
        codeSplitting: {
          // React and the map only change on upgrades or a map rebuild. In their own chunks they
          // stay cached across deploys, and the entry chunk holds the game's own code.
          groups: [
            { name: "react", test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: "map", test: /src[\\/]data[\\/]bulgaria\.json/ },
          ],
        },
      },
    },
  },
  plugins: [
    tailwindcss(),
    // The tests need neither the Worker nor the app shell: they run plain functions.
    process.env.VITEST
      ? null
      : [
          // Reads cloudflare.config.ts; runs dev and preview in the Workers runtime.
          cloudflare({
            viteEnvironment: { name: "ssr" },
            // The browser tests start with no rooms and none of the day's limits used up.
            persistState: !process.env.E2E,
          }),
          tanstackStart({
            server: { entry: "./server/index.ts" },
            router: { generatedRouteTree: "route-tree.gen.ts" },
            // One static page for every address, built once: Cloudflare serves index.html without
            // running the Worker, so solo games are free and unlimited.
            spa: { enabled: true, prerender: { outputPath: "/index" } },
          }),
        ],
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
  ],
});
