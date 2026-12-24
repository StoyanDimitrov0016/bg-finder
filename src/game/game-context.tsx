import { type ReactNode, createContext, use, useEffect, useEffectEvent, useReducer } from "react";
import { recordProgress } from "~/progress/progress-store";
import { MissingProviderError } from "~/lib/app-error";
import { type GameState, type Settings, initialState } from "./state";
import { practiceAction, startAction } from "./new-game";
import { type GameAction, gameReducer } from "./reducer";
import { recordKey, saveBest } from "./records";

type GameDispatch = (action: GameAction) => void;

// Two contexts, as React's docs suggest for a reducer: the state, and the function that changes
// it. Here the function reads the state (it runs the reducer ahead, see `send`), so it changes
// with every state; the split keeps the two hooks apart rather than saving renders.
const GameContext = createContext<GameState | null>(null);
const GameDispatchContext = createContext<GameDispatch | null>(null);

/** A change to the game, for the page around it: the address, saved settings, a room. */
export interface GameChange {
  previous: GameState;
  next: GameState;
  action: GameAction;
}

interface GameProviderProps {
  /** The settings the page opened with. */
  initial: Settings;
  /** Called after every action, with what it changed. */
  onChange: (change: GameChange) => void;
  children: ReactNode;
}

/** Holds the game for everything below it, and runs its clock while a game is on. */
export function GameProvider({ initial, onChange, children }: GameProviderProps) {
  const [state, dispatch] = useReducer(gameReducer, initial, initialState);

  /** Dispatches, then does what the change means outside React. */
  function send(action: GameAction) {
    // React's docs: to act on the next state in an event handler, run the reducer yourself.
    const next = gameReducer(state, action);
    dispatch(action);

    if (next.best && next.best !== state.best && next.best.improved) {
      saveBest(recordKey(next.settings), next.best.record);
    }
    onChange({ previous: state, next, action });
    // Last, so a badge for the daily challenge's streak sees today's result.
    recordProgress({ previous: state, next, action });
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
  const state = useGame();
  const dispatch = useGameDispatch();

  return () => {
    // Null only for a route no scope can fit; the menu disables starting one.
    const action =
      state.kind === "practice" ? practiceAction(state, state.queue) : startAction(state.settings);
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
