import { useNavigate } from "@tanstack/react-router";
import { type ReactNode, createContext, use, useEffect, useEffectEvent, useReducer } from "react";
import { MissingProviderError } from "~/lib/app-error";
import { type GameState, type Settings, initialState } from "./state";
import { startAction } from "./new-game";
import { type GameAction, gameReducer } from "./reducer";
import { recordKey, saveBest } from "./records";
import {
  type GameSearch,
  saveSettings,
  savedSettings,
  searchFromSettings,
  settingsFromSearch,
} from "./search";

type GameDispatch = (action: GameAction) => void;

// Two contexts, as React's docs suggest for a reducer: the state, and the function that changes
// it. Here the function reads the state (it runs the reducer ahead, see `send`), so it changes
// with every state; the split keeps the two hooks apart rather than saving renders.
const GameContext = createContext<GameState | null>(null);
const GameDispatchContext = createContext<GameDispatch | null>(null);

function initGame(search: GameSearch) {
  return initialState(settingsFromSearch(savedSettings(), search));
}

interface GameProviderProps {
  /** The link the page opened with: its settings win over the last ones used here. */
  search: GameSearch;
  children: ReactNode;
}

/** Holds the game for everything below it, and runs its clock while a game is on. */
export function GameProvider({ search, children }: GameProviderProps) {
  const navigate = useNavigate({ from: "/" });
  const [state, dispatch] = useReducer(gameReducer, search, initGame);

  /** Dispatches, then does what the change means outside React: storage and the address. */
  function send(action: GameAction) {
    // React's docs: to act on the next state in an event handler, run the reducer yourself.
    const next = gameReducer(state, action);
    dispatch(action);

    // Each tab keeps its settings in its own address (so a link opens the same game), and the
    // browser remembers the ones last played or picked, for a visit without a link.
    if (next.settings !== state.settings) {
      void navigate({ search: searchFromSettings(next.settings), replace: true });
    }
    if (next.settings !== state.settings || action.type === "started") {
      saveSettings(next.settings);
    }

    if (next.best && next.best !== state.best && next.best.improved) {
      saveBest(recordKey(next.settings), next.best.record);
    }
  }

  // One clock for everything timed: the countdown, the time limit and the shown answers.
  const tick = useEffectEvent(() => send({ type: "ticked", now: Date.now() }));
  const { phase, clockPending } = state;
  useEffect(
    function runClock() {
      if (phase !== "playing") {
        return;
      }

      const timer = setInterval(() => tick(), clockPending ? 100 : 200);
      return function stopClock() {
        clearInterval(timer);
      };
    },
    [phase, clockPending],
  );

  return (
    <GameContext value={state}>
      {/* The React Compiler memoizes `send` on what it reads (the state among them), which
          this rule can't see. */}
      {/* oxlint-disable-next-line react/jsx-no-constructed-context-values */}
      <GameDispatchContext value={send}>{children}</GameDispatchContext>
    </GameContext>
  );
}

/** The current game. */
export function useGame() {
  const state = use(GameContext);
  if (!state) {
    throw new MissingProviderError("useGame", "GameProvider");
  }

  return state;
}

/** Sends an action to the game. */
export function useGameDispatch() {
  const dispatch = use(GameDispatchContext);
  if (!dispatch) {
    throw new MissingProviderError("useGameDispatch", "GameProvider");
  }

  return dispatch;
}

/** Deals a game with the current settings: from the menu, again after one, or a restart. */
export function useStartGame() {
  const { settings } = useGame();
  const dispatch = useGameDispatch();

  return () => {
    // Null only for a route no scope can fit; the menu disables starting one.
    const action = startAction(settings);
    if (action) {
      dispatch(action);
    }
  };
}

/** Changes some of the settings, from the menu. */
export function useChangeSettings() {
  const dispatch = useGameDispatch();
  return (change: Partial<Settings>) => dispatch({ type: "settingsChanged", change });
}
