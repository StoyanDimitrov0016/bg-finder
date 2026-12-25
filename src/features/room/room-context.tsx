import {
  type ReactNode,
  createContext,
  use,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { type GameChange, GameProvider, useGame, useGameDispatch } from "~/game/game-context";
import { dealGame } from "~/game/new-game";
import { savedRunOf } from "~/game/saved-run";
import { savedSettings } from "~/game/search";
import { triesUsed } from "~/game/state";
import { MissingProviderError } from "~/lib/app-error";
import { createThrottle } from "~/lib/throttle";
import { PROGRESS_MS, SETTINGS_MS } from "~/room/limits";
import { progressOf } from "~/room/progress";
import type { RoomView } from "~/room/protocol";
import { sameGame } from "~/room/same-game";
import { type Guest, loadRoomRun, saveRoomRun } from "./guest";
import { type RoomConnection, useRoomConnection } from "./use-room-connection";

const RoomContext = createContext<RoomConnection | null>(null);

interface RoomProviderProps {
  code: string;
  guest: Guest;
  children: ReactNode;
}

/**
 * A game played in a room. The room says what is played and when it starts; this browser plays
 * it with the same reducer as a solo game, and reports how far it got.
 */
export function RoomProvider({ code, guest, children }: RoomProviderProps) {
  const connection = useRoomConnection({ code, guest });
  const { room, you, closed, send } = connection;
  const [reports] = useState(() => createThrottle(PROGRESS_MS));
  const [choices] = useState(() => createThrottle(SETTINGS_MS));

  /** Passes on what the player did: the host's choice of game, or progress in the round. */
  function tellRoom({ previous, next }: GameChange) {
    if (!room || closed) {
      return;
    }

    const choosing = room.phase === "lobby" && room.hostId === you && next.phase === "setup";
    if (choosing && !sameGame(next.settings, previous.settings)) {
      choices.run(() => send({ type: "settings", settings: next.settings }));
    }

    // "setup" counts too: a run resumed after its last answer is done as soon as it's dealt.
    if (room.phase !== "playing" || previous.phase === "done" || next.phase === "setup") {
      return;
    }

    const { round } = room;
    if (next.phase === "done") {
      reports.cancel();
      send({ type: "finish", round, progress: progressOf(next) });
      return;
    }

    const progress = progressOf(next);
    const before = progressOf(previous);
    if (progress.answered !== before.answered || progress.score !== before.score) {
      reports.run(() => send({ type: "progress", round, progress }));
    }
    const moved = next.results !== previous.results || next.route !== previous.route;
    if (moved || triesUsed(next) !== triesUsed(previous)) {
      saveRoomRun({ code, round, run: savedRunOf(next) });
    }
  }

  return (
    <RoomContext value={connection}>
      <GameProvider initial={savedSettings()} onChange={tellRoom}>
        <RoomFollower />
        {children}
      </GameProvider>
    </RoomContext>
  );
}

/** Brings the game in line with the room whenever the room changes; draws nothing. */
function RoomFollower() {
  const { room: latest, you, receivedAt, connection, closed, send } = useRoom();
  const state = useGame();
  const dispatch = useGameDispatch();
  const dealtRound = useRef(0);
  /** The connection whose settings a host has taken over; after a drop, the room's count. */
  const settledConnection = useRef(0);
  /** The connection that knows how far this player is; one before it may have lost a report. */
  const reportedConnection = useRef(0);

  function playRound(room: RoomView) {
    const { round } = room;
    if (dealtRound.current !== round) {
      dealtRound.current = round;
      reportedConnection.current = connection;
      const run = loadRoomRun(room.code, round);
      const game = dealGame({
        settings: { ...room.settings, metroStyle: state.settings.metroStyle },
        seed: room.seed,
        now: receivedAt + room.startsInMs,
        countdown: true,
        resume: run ? { run, at: Date.now() } : null,
      });
      if (game) {
        dispatch({ type: "started", game });
      }
      return;
    }

    // Finished here, but the room doesn't know: the message was lost with the connection.
    if (state.phase === "done") {
      send({ type: "finish", round, progress: progressOf(state) });
      return;
    }

    if (reportedConnection.current !== connection) {
      reportedConnection.current = connection;
      send({ type: "progress", round, progress: progressOf(state) });
    }
  }

  /** Shows the room's settings. A host edits their own copy, so an echo never undoes a click. */
  function followSettings(room: RoomView) {
    const choosing = room.phase === "lobby" && room.hostId === you;
    if (choosing && settledConnection.current === connection) {
      return;
    }

    settledConnection.current = connection;
    if (!sameGame(room.settings, state.settings)) {
      const { metroStyle } = state.settings;
      dispatch({ type: "settingsChanged", change: { ...room.settings, metroStyle } });
    }
  }

  const follow = useEffectEvent((room: RoomView | null) => {
    if (!room) {
      return;
    }

    const run = room.players.find((player) => player.id === you)?.run;
    if (room.phase === "playing" && run && !run.ended) {
      playRound(room);
      return;
    }

    const thisRound = room.phase !== "lobby" && dealtRound.current === room.round;
    if (thisRound && state.phase === "done") {
      return;
    }

    if (thisRound && room.phase === "results" && state.phase === "playing") {
      // The host ended the round. The room has already counted what was reported.
      dispatch({ type: "gaveUp", now: Date.now() });
      return;
    }

    // Whatever is still on screen is over: the lobby is open, or a later round began while this
    // player was away. The settings below must never reach a game in progress.
    if (state.phase !== "setup") {
      dispatch({ type: "quit" });
    }

    followSettings(room);
  });

  useEffect(
    function followRoom() {
      follow(closed ? null : latest);
    },
    [latest, closed],
  );

  return null;
}

/** The room, this browser's place in it, and the way to talk to it. */
export function useRoom() {
  const value = use(RoomContext);
  if (!value) {
    throw new MissingProviderError("useRoom", "RoomProvider");
  }

  return value;
}
