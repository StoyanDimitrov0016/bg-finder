import { defaultParseSearch, useRouter } from "@tanstack/react-router";
import { useEffect, useEffectEvent, useRef } from "react";
import type { GameChange } from "~/game/game-context";
import { asksPeople } from "~/game/modes";
import {
  type GameSearch,
  GameSearchSchema,
  sameSearch,
  searchFromSettings,
  settingsFromSearch,
} from "~/game/search";
import { type Settings, menuSettings } from "~/game/state";

/*
 * What the browser's Back button goes through on the `/` page. A level or a mode card is a step
 * of its own, and so is a game or a sheet over the menu. Smaller options only change the step
 * they are on, or leaving would take a press for each of them.
 */

/** What is open over the menu. A history entry keeps it, not the address: links stay the same. */
type Step = "game" | "friends" | "progress";

declare module "@tanstack/react-router" {
  interface HistoryState {
    step?: Step;
  }
}

/** The menu's card for a mode: the two about people share one. */
function cardOf({ mode }: GameSearch) {
  return mode && asksPeople(mode) ? "compare" : mode;
}

/** Two addresses with the same level and mode card chosen. */
function sameChoice(a: GameSearch, b: GameSearch) {
  return a.level === b.level && cardOf(a) === cardOf(b);
}

function searchOf(location: { search: string }) {
  return GameSearchSchema.parse(defaultParseSearch(location.search));
}

/** Keeps the address and the history in line with the game, after every change to it. */
export function useKeepSteps() {
  const router = useRouter();

  return ({ previous, next, action }: GameChange) => {
    const here = router.history.location;
    const { step } = here.state;
    // Practice has settings of its own; what counts here is the menu's choice.
    const search = searchFromSettings(menuSettings(next));

    if (action.type === "started") {
      // From a sheet, the game takes its place: Back then leads to the menu.
      if (step !== "game") {
        void router.navigate({ to: "/", search, state: { step: "game" }, replace: Boolean(step) });
      }
      return;
    }

    if (step === "game" && previous.phase !== "setup" && next.phase === "setup") {
      router.history.back();
      return;
    }

    // Already there when the change came from the Back button itself.
    const current = searchOf(here);
    if (!sameSearch(current, search)) {
      const replace = sameChoice(current, search);
      void router.navigate({ to: "/", search, replace, state: replace ? true : {} });
    }
  };
}

interface UseBackButtonOptions {
  settings: Settings;
  /** Whether a game, or its result, is on the screen. */
  inGame: boolean;
  /** Back out of a game: to the menu, which offers to go on with it. */
  onLeaveGame: () => void;
  /** Back, or forward, to other choices in the menu. */
  onChoose: (settings: Settings) => void;
}

/**
 * Brings the game in line with the history when the player goes back or forward in it. Returns
 * the way out of an open game or sheet, for the buttons that close them.
 */
export function useBackButton({ settings, inGame, onLeaveGame, onChoose }: UseBackButtonOptions) {
  const router = useRouter();
  const leaving = useRef(false);

  const follow = useEffectEvent((location: typeof router.history.location) => {
    // Another page: this one is about to go.
    if (location.pathname !== "/") {
      return;
    }

    if (inGame) {
      onLeaveGame();
      return;
    }

    const search = searchOf(location);
    if (!sameSearch(search, searchFromSettings(settings))) {
      onChoose(settingsFromSearch(settings, search));
    }
  });

  useEffect(
    function followHistory() {
      return router.history.subscribe(({ location, action }) => {
        if (action.type !== "PUSH" && action.type !== "REPLACE") {
          leaving.current = false;
          follow(location);
        }
      });
    },
    [router],
  );

  // The browser goes back a moment later, so a double tap would take two steps.
  return function leaveStep() {
    if (router.history.location.state.step && !leaving.current) {
      leaving.current = true;
      router.history.back();
    }
  };
}
