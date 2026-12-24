import { WebSocket as ReconnectingWebSocket } from "partysocket";
import { useEffect, useRef, useState } from "react";
import {
  type ClientMessage,
  type CloseReason,
  type RoomView,
  ServerMessageSchema,
  closeReason,
} from "~/room/protocol";
import { type Guest, forgetRoom } from "./guest";

/** The room answers a ping without waking up. Two silent rounds mean the line is dead. */
const PING_MS = 25_000;
/** Attempts in a row, about ten minutes of them, before a room counts as out of reach. */
const MAX_FAILURES = 32;
const MAX_RETRY_MS = 20_000;

interface ConnectionState {
  /** The room as last heard; null until the first message. It stays after the room closes. */
  room: RoomView | null;
  /** This browser's player id. */
  you: string | null;
  /** When `room` arrived, by this browser's clock: its "in so many ms" count from here. */
  receivedAt: number;
  /** Grows with every new connection: what was sent before a drop may not have arrived. */
  connection: number;
  online: boolean;
  /** Why the connection is over for good, or null while it is open or being retried. */
  closed: CloseReason | "unreachable" | null;
}

const CONNECTING: ConnectionState = {
  room: null,
  you: null,
  receivedAt: 0,
  connection: 0,
  online: false,
  closed: null,
};

interface UseRoomConnectionOptions {
  code: string;
  guest: Guest;
}

export interface RoomConnection extends ConnectionState {
  /** Sends a message; one sent while offline is lost, which `connection` lets callers mend. */
  send: (message: ClientMessage) => void;
}

/** Keeps a connection to a room, coming back after drops until the room itself says goodbye. */
export function useRoomConnection({ code, guest }: UseRoomConnectionOptions): RoomConnection {
  const [state, setState] = useState(CONNECTING);
  const socketRef = useRef<ReconnectingWebSocket | null>(null);

  useEffect(
    function connectToRoom() {
      const scheme = window.location.protocol === "https:" ? "wss" : "ws";
      const url = `${scheme}://${window.location.host}/api/rooms/${code}`;
      const socket = new ReconnectingWebSocket(url, [], {
        // Queued messages would go out before "join"; room-context.tsx resends what matters.
        maxEnqueuedMessages: 0,
        maxReconnectionDelay: MAX_RETRY_MS,
        shouldReconnectOnClose: (event) => closeReason(event.code) === null,
      });
      socketRef.current = socket;
      let silent = 0;
      let failures = 0;

      socket.addEventListener("open", () => {
        silent = 0;
        const { key, profile } = guest;
        socket.send(JSON.stringify({ type: "join", key, profile } satisfies ClientMessage));
        setState((s) => ({ ...s, connection: s.connection + 1 }));
      });

      socket.addEventListener("message", (event) => {
        silent = 0;
        const message = readServerMessage(event.data);
        if (message) {
          failures = 0;
          const { room, you } = message;
          setState((s) => ({ ...s, room, you, receivedAt: Date.now(), online: true }));
        }
      });

      socket.addEventListener("close", (event) => {
        const reason = closeReason(event.code);
        if (reason && reason !== "replaced") {
          forgetRoom();
        }

        // A browser can't tell why a connection failed: no network, a used-up day, or a limit.
        failures += 1;
        const givingUp = failures >= MAX_FAILURES;
        if (givingUp) {
          socket.close();
        }
        const closed = reason ?? (givingUp ? "unreachable" : null);
        setState((s) => ({ ...s, online: false, closed: s.closed ?? closed }));
      });

      const timer = setInterval(() => {
        if (socket.readyState !== socket.OPEN) {
          return;
        }

        silent += 1;
        if (silent > 2) {
          silent = 0;
          socket.reconnect();
          return;
        }
        socket.send("ping");
      }, PING_MS);

      return function disconnectFromRoom() {
        clearInterval(timer);
        socket.close();
        socketRef.current = null;
      };
    },
    [code, guest],
  );

  function send(message: ClientMessage) {
    const socket = socketRef.current;
    if (socket && socket.readyState === socket.OPEN) {
      socket.send(JSON.stringify(message));
    }
  }

  return { ...state, send };
}

function readServerMessage(data: unknown) {
  // "pong" is the room's automatic answer to a ping.
  if (typeof data !== "string" || data === "pong") {
    return null;
  }

  const parsed = ServerMessageSchema.safeParse(JSON.parse(data));
  return parsed.success ? parsed.data : null;
}
