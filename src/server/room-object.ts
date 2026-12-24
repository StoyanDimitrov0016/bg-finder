import { DurableObject } from "cloudflare:workers";
import { z } from "zod";
import type { Settings } from "~/game/state";
import { newSeed } from "~/lib/random";
import { MAX_MESSAGE_LENGTH, MAX_SOCKETS, RATE_MESSAGES, RATE_WINDOW_MS } from "~/room/limits";
import {
  CLOSE_CODES,
  type ClientMessage,
  ClientMessageSchema,
  type CloseReason,
  RunSchema,
  type ServerMessage,
} from "~/room/protocol";
import {
  type Room,
  RoomSchema,
  backToLobby,
  changeSettings,
  createRoom,
  disconnect,
  endRound,
  finish,
  isSpent,
  join,
  leave,
  nextDeadline,
  report,
  startRound,
  tick,
  viewOf,
} from "~/room/room-rules";

const ROOM_KEY = "room";
/** WebSocket's own close code for "try again later". */
const TRY_AGAIN = 1013;

/**
 * What a connection carries through hibernation: whose it is, and that player's latest progress,
 * which changes too often to save (each save is a row of the free plan's daily 100,000).
 */
const AttachmentSchema = z.object({
  playerId: z.string(),
  round: z.number(),
  run: RunSchema.nullable(),
  activeAt: z.number(),
  messages: z.number(),
});

function readAttachment(socket: WebSocket) {
  const parsed = AttachmentSchema.safeParse(socket.deserializeAttachment());
  return parsed.success ? parsed.data : null;
}

/**
 * One room. It carries messages, storage and the alarm to the rules in room-rules.ts.
 *
 * It uses hibernating WebSockets and no timers, so a quiet room costs nothing: Cloudflare drops
 * it from memory and wakes it with the next message, and the constructor picks up where it was.
 */
export class RoomObject extends DurableObject<Env> {
  #room: Room | null;
  /** Recent messages per connection. Hibernation forgets them; MAX_MESSAGES still counts. */
  #recent = new WeakMap<WebSocket, { since: number; count: number }>();

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    // Answered without waking the room; browsers send it to keep the connection open.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));

    const saved = RoomSchema.safeParse(ctx.storage.kv.get(ROOM_KEY));
    this.#room = saved.success ? this.#withLiveRuns(saved.data) : null;
    this.#dropLostPlayers();
  }

  /** A restart, unlike hibernation, cuts every connection without telling the new object. */
  #dropLostPlayers() {
    if (!this.#room) {
      return;
    }

    let room = this.#room;
    for (const player of room.players) {
      if (player.connected && this.#socketsOf(player.id).length === 0) {
        room = disconnect(room, player.id, Date.now());
      }
    }
    if (room !== this.#room) {
      void this.ctx.blockConcurrencyWhile(() => this.#save(room));
    }
  }

  /** The saved room with the progress its connections carried through hibernation. */
  #withLiveRuns(room: Room): Room {
    const live = this.ctx.getWebSockets().flatMap((socket) => readAttachment(socket) ?? []);
    const players = room.players.map((player) => {
      const carried = live.find((item) => item.playerId === player.id);
      const open = player.run && !player.run.ended && carried?.round === room.round;
      return open ? { ...player, run: carried.run } : player;
    });
    return {
      ...room,
      players,
      activeAt: Math.max(room.activeAt, ...live.map((item) => item.activeAt)),
      messages: Math.max(room.messages, ...live.map((item) => item.messages)),
    };
  }

  /** Opens the room under this code; false when it is taken. */
  async open(code: string, settings: Settings) {
    if (this.#room) {
      return false;
    }

    await this.#save(createRoom({ code, settings, now: Date.now() }));
    return true;
  }

  /** A browser connects. It says who it is in its first message, not in the address. */
  override async fetch() {
    const refusal = this.#refusal();
    if (refusal) {
      // The Worker tells the browser. A hibernating socket closed before its handshake is over
      // loses the close, and a plain one would keep this room awake until the browser answers.
      return new Response(String(CLOSE_CODES[refusal]), { status: 409 });
    }

    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Why nobody can connect now; a full room first drops a connection without a player. */
  #refusal(): CloseReason | null {
    if (!this.#room) {
      return "notFound";
    }

    const open = this.ctx.getWebSockets().filter((socket) => socket.readyState === WebSocket.OPEN);
    if (open.length < MAX_SOCKETS) {
      return null;
    }

    // One that never said who it is makes way; a browser cut off this way tries again.
    const stranger = open.find((socket) => !readAttachment(socket));
    stranger?.close(TRY_AGAIN);
    return stranger ? null : "full";
  }

  override async webSocketMessage(socket: WebSocket, data: string | ArrayBuffer) {
    if (!this.#room) {
      socket.close(CLOSE_CODES.notFound, "notFound");
      return;
    }

    this.#room = { ...this.#room, messages: this.#room.messages + 1 };
    if (isSpent(this.#room) || this.#isFlooding(socket)) {
      // A flood costs its sender the connection; a spent room closes for everyone.
      await (isSpent(this.#room) ? this.#close("tooMuch") : this.#drop(socket, "tooMuch"));
      return;
    }

    const message = readMessage(data);
    const player = readAttachment(socket);
    // A connection joins first, and once: joining again as someone else would leave a player
    // behind whom no connection could ever mark as gone.
    if (!message || (message.type === "join") === (player !== null)) {
      await this.#drop(socket, "invalid");
      return;
    }

    if (message.type === "join") {
      await this.#join(socket, message);
      return;
    }

    if (player) {
      // The count of messages survives hibernation here.
      socket.serializeAttachment({ ...player, messages: this.#room.messages });
      await this.#act(socket, player.playerId, message);
    }
  }

  #isFlooding(socket: WebSocket) {
    const now = Date.now();
    const recent = this.#recent.get(socket);
    if (!recent || now - recent.since > RATE_WINDOW_MS) {
      this.#recent.set(socket, { since: now, count: 1 });
      return false;
    }

    recent.count += 1;
    return recent.count > RATE_MESSAGES;
  }

  async #join(socket: WebSocket, message: Extract<ClientMessage, { type: "join" }>) {
    if (!this.#room) {
      return;
    }

    const { key, profile } = message;
    const entered = join(this.#room, { key, profile, now: Date.now() });
    if (!entered) {
      socket.close(CLOSE_CODES.full, "full");
      return;
    }

    const { room, playerId } = entered;
    const older = this.#socketsOf(playerId).filter((other) => other !== socket);
    this.#attach(socket, room, playerId);
    for (const other of older) {
      // No longer that player's, so its closing doesn't count as them dropping out.
      other.serializeAttachment(null);
      other.close(CLOSE_CODES.replaced, "replaced");
    }

    await this.#change(room);
  }

  async #act(
    socket: WebSocket,
    playerId: string,
    message: Exclude<ClientMessage, { type: "join" }>,
  ) {
    const room = this.#room;
    if (!room) {
      return;
    }

    const now = Date.now();
    switch (message.type) {
      case "settings": {
        await this.#change(changeSettings(room, playerId, message.settings, now));
        break;
      }
      case "start": {
        const chosen = changeSettings(room, playerId, message.settings, now);
        await this.#change(startRound(chosen, playerId, newSeed(), now));
        break;
      }
      case "progress": {
        // Kept on the connection, not saved: see AttachmentSchema.
        const { round, progress } = message;
        const reported = report(room, playerId, { round, progress, now });
        if (reported !== room) {
          this.#room = reported;
          this.#attach(socket, reported, playerId);
          this.#broadcast();
        }
        break;
      }
      case "finish": {
        const { round, progress } = message;
        await this.#change(finish(room, playerId, { round, progress, now }));
        break;
      }
      case "endRound": {
        await this.#change(endRound(room, playerId, now));
        break;
      }
      case "backToLobby": {
        await this.#change(backToLobby(room, playerId, now));
        break;
      }
      case "leave": {
        socket.serializeAttachment(null);
        socket.close(CLOSE_CODES.left, "left");
        await this.#change(leave(room, playerId, now));
        break;
      }
    }
  }

  override async webSocketClose(socket: WebSocket, code: number) {
    // 1006 is a dropped connection: there is no closing handshake to finish.
    if (code !== 1006) {
      socket.close();
    }
    await this.#lost(socket);
  }

  override async webSocketError(socket: WebSocket) {
    await this.#lost(socket);
  }

  /** Marks a player as gone, unless another connection took over. */
  async #lost(socket: WebSocket) {
    const player = readAttachment(socket);
    socket.serializeAttachment(null);
    if (!this.#room || !player) {
      return;
    }

    // If the object slept, this connection may be the only one that kept the count.
    const { messages, playerId } = player;
    const room = messages > this.#room.messages ? { ...this.#room, messages } : this.#room;
    const replaced = this.#socketsOf(playerId).some((other) => other !== socket);
    await this.#change(replaced ? room : disconnect(room, playerId, Date.now()));
  }

  async #drop(socket: WebSocket, reason: CloseReason) {
    socket.close(CLOSE_CODES[reason], reason);
    await this.#lost(socket);
  }

  /** The room's own clock: closes it, or hands it to a new host. */
  override async alarm() {
    if (!this.#room) {
      return;
    }

    const { room, close } = tick(this.#room, Date.now());
    if (close) {
      await this.#close(close);
      return;
    }

    if (room !== this.#room) {
      await this.#change(room);
      return;
    }

    // Woken for a deadline that has since moved.
    await this.ctx.storage.setAlarm(nextDeadline(room));
  }

  /** Saves a changed room and tells everyone; an unchanged one (a refused action) is neither. */
  async #change(room: Room) {
    if (room === this.#room) {
      return;
    }

    await this.#save(room);
    this.#broadcast();
  }

  async #save(room: Room) {
    // Only an earlier deadline moves the alarm, since each move is another row written. A later
    // one lets it ring: alarm() sees nothing is due and sets the next.
    this.#room = room;
    const deadline = nextDeadline(room);
    const alarm = await this.ctx.storage.getAlarm();
    const moved = alarm === null || deadline < alarm;

    // An alarm costs its own row and the one that sets the next.
    const saved = { ...room, writes: room.writes + (moved ? 3 : 1) };
    this.#room = saved;
    this.ctx.storage.kv.put(ROOM_KEY, saved);
    if (moved) {
      await this.ctx.storage.setAlarm(deadline);
    }
  }

  #broadcast() {
    if (!this.#room) {
      return;
    }

    const view = viewOf(this.#room, Date.now());
    for (const socket of this.ctx.getWebSockets()) {
      const you = readAttachment(socket)?.playerId;
      if (you) {
        socket.send(JSON.stringify({ type: "room", you, room: view } satisfies ServerMessage));
      }
    }
  }

  async #close(reason: CloseReason) {
    this.#room = null;
    for (const socket of this.ctx.getWebSockets()) {
      socket.serializeAttachment(null);
      socket.close(CLOSE_CODES[reason], reason);
    }

    // Everything, the alarm included, so a closed room takes no space.
    await this.ctx.storage.deleteAll();
  }

  #socketsOf(playerId: string) {
    return this.ctx
      .getWebSockets()
      .filter((socket) => readAttachment(socket)?.playerId === playerId);
  }

  #attach(socket: WebSocket, room: Room, playerId: string) {
    socket.serializeAttachment({
      playerId,
      round: room.round,
      run: room.players.find((player) => player.id === playerId)?.run ?? null,
      activeAt: room.activeAt,
      messages: room.messages,
    } satisfies z.infer<typeof AttachmentSchema>);
  }
}

function readMessage(data: string | ArrayBuffer): ClientMessage | null {
  if (typeof data !== "string" || data.length > MAX_MESSAGE_LENGTH) {
    return null;
  }

  try {
    const parsed = ClientMessageSchema.safeParse(JSON.parse(data));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
