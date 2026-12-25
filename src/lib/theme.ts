import { useSyncExternalStore } from "react";
import { z } from "zod";
import { removeStored, writeStored } from "./storage";
import { useMediaQuery } from "./use-media-query";

/*
 * The light and the dark theme. CSS does the work: colours are `light-dark()` pairs that follow
 * the system (app.css). Only a player's own choice needs JavaScript: it goes on the page as
 * `data-theme`, and it's remembered.
 */

const ChosenSchema = z.enum(["light", "dark"]);
type Chosen = z.infer<typeof ChosenSchema>;
type Theme = Chosen | "system";

const THEME_KEY = "theme";
const SYSTEM_IS_DARK = "(prefers-color-scheme: dark)";

/** The page's ground, for the browser's own bar around it. */
export const THEME_COLORS = { light: "#dfe9f1", dark: "#0b1220" } as const;

/**
 * Runs in the page's head before anything is drawn, so a chosen theme never flashes the other
 * one. It reads the entry as storage.ts writes it.
 */
export const THEME_SCRIPT = `try{var t=JSON.parse(localStorage.getItem("bgq:${THEME_KEY}")).value;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return function unsubscribe() {
    listeners.delete(listener);
  };
}

/** The page itself holds the choice: the script above put it there. */
function chosenTheme(): Theme {
  return ChosenSchema.safeParse(document.documentElement.dataset["theme"]).data ?? "system";
}

/** Back at what the system uses, the page follows the system again. */
export function chooseTheme(theme: Chosen) {
  const system = window.matchMedia(SYSTEM_IS_DARK).matches ? "dark" : "light";
  if (theme === system) {
    delete document.documentElement.dataset["theme"];
    removeStored(THEME_KEY);
  } else {
    document.documentElement.dataset["theme"] = theme;
    writeStored(THEME_KEY, theme);
  }

  for (const listener of listeners) {
    listener();
  }
}

export function useTheme() {
  return useSyncExternalStore(subscribe, chosenTheme);
}

/** Colours the browser's own bar around the page. */
export function paintBrowserBar(theme: Theme) {
  for (const bar of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const system = bar.media.includes("dark") ? "dark" : "light";
    bar.content = THEME_COLORS[theme === "system" ? system : theme];
  }
}

/** Whether the page is dark now, for what CSS can't do: a canvas, or the theme's own switch. */
export function useIsDark() {
  const theme = useTheme();
  const systemIsDark = useMediaQuery({ query: SYSTEM_IS_DARK });
  return theme === "system" ? systemIsDark : theme === "dark";
}
