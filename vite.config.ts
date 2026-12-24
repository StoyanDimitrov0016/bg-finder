import { cloudflare } from "@cloudflare/vite-plugin";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import viteReact, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  build: {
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
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
    // Reads cloudflare.config.ts; runs dev and preview in the Workers runtime. The tests need no
    // Worker: the rooms' rules are plain functions.
    process.env.VITEST ? null : cloudflare(),
  ],
});
