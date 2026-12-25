import { useSyncExternalStore } from "react";
import { z } from "zod";
import { removeStored, writeStored } from "./storage";
import { useMediaQuery } from "./use-media-query";

/*
 * The light and the dark theme. CSS does the work: colours are `light-dark()` pairs that follow
 * the system (app.css). Only a player's own choice needs JavaScript: it goes on the page as
 * `data-theme`, and it's remembered.
 */

export const THEMES = ["system", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

const THEME_KEY = "theme";
const ChosenSchema = z.enum(["light", "dark"]);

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

export function setTheme(theme: Theme) {
  if (theme === "system") {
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

/** Whether the page is dark now, for a canvas, which can't read CSS. */
export function useIsDark() {
  const theme = useTheme();
  const systemIsDark = useMediaQuery({ query: "(prefers-color-scheme: dark)" });
  return theme === "system" ? systemIsDark : theme === "dark";
}
