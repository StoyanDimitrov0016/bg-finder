import startHandler from "@tanstack/react-start/server-entry";
import type { Settings } from "~/game/state";
import type { OpenRoomResult, ServerContext } from "~/room/open-room";
import {
  CLOSE_CODES,
  CODE_ALPHABET,
  CODE_LENGTH,
  type CloseReason,
  RoomCodeSchema,
  closeReason,
} from "~/room/protocol";

import { networkOf } from "./network";

export { RoomObject } from "./room-object";
export { RoomQuota } from "./room-quota";

/** More than any real call to a server function needs. */
const MAX_BODY_LENGTH = 4000;
const CODE_ATTEMPTS = 3;

/** Turns a connection away for good; as a plain error, the browser would only see a drop. */
function refuseSocket(reason: CloseReason) {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.close(CLOSE_CODES[reason], reason);
  return new Response(null, { status: 101, webSocket: client });
}

/** Who is asking, for the rate limits. */
function visitorKey(request: Request) {
  return networkOf(request.headers.get("CF-Connecting-IP") ?? "local");
}

/** Browsers always say which site a request comes from; other sites and plain scripts stop here. */
function fromThisSite(request: Request, url: URL) {
  return request.headers.get("Origin") === url.origin;
}

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  // 31 characters don't divide 256 evenly; the slight preference doesn't matter for a room code.
  return [...bytes].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

interface OpenOptions {
  request: Request;
  settings: Settings;
  env: Env;
  ctx: ExecutionContext;
}

/** Opens a room and answers with its code. The cheapest checks come first. */
async function openRoom({ request, settings, env, ctx }: OpenOptions): Promise<OpenRoomResult> {
  if (env.ROOMS !== "on") {
    return { refused: "off" };
  }

  const visitor = visitorKey(request);
  const { success } = await env.CREATE_LIMIT.limit({ key: visitor });
  if (!success) {
    return { refused: "tooFast" };
  }

  const usedUp = await ctx.exports.RoomQuota.getByName("all").take(visitor);
  if (usedUp) {
    return { refused: usedUp };
  }

  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    const code = newCode();
    // One at a time: another code is only needed when this one is taken.
    // oxlint-disable-next-line no-await-in-loop
    if (await ctx.exports.RoomObject.getByName(code).open(code, settings)) {
      return { code };
    }
  }

  return { refused: "failed" };
}

/** Connects a browser to a room, which answers for itself whether it exists. */
async function joinRoom(code: string, request: Request, env: Env, ctx: ExecutionContext) {
  const { success } = await env.JOIN_LIMIT.limit({ key: visitorKey(request) });
  if (!success) {
    return new Response("Too many attempts", { status: 429 });
  }

  const response = await ctx.exports.RoomObject.getByName(code).fetch(request);
  if (response.status === 101) {
    return response;
  }

  // The room answers a refusal with the code to close with.
  const reason = closeReason(Number(await response.text()));
  return reason ? refuseSocket(reason) : new Response("Not available", { status: 502 });
}

/** `/api/rooms/<code>`: a WebSocket into a room, from this site only. */
function connect(url: URL, request: Request, env: Env, ctx: ExecutionContext) {
  if (!fromThisSite(request, url)) {
    return new Response("Forbidden", { status: 403 });
  }

  const code = RoomCodeSchema.safeParse(url.pathname.match(/^\/api\/rooms\/([^/]+)$/)?.[1]);
  if (!code.success) {
    return new Response("Not found", { status: 404 });
  }

  if (request.headers.get("Upgrade") !== "websocket") {
    return new Response("Expected a WebSocket", { status: 426 });
  }

  return env.ROOMS === "on" ? joinRoom(code.data, request, env, ctx) : refuseSocket("off");
}

/** Calls to server functions are short; an endless one is stopped before anything reads it. */
function isTooLong(request: Request) {
  const length = Number(request.headers.get("Content-Length") ?? Infinity);
  return request.method === "POST" && length > MAX_BODY_LENGTH;
}

/**
 * The Worker: rooms' connections go to their Durable Objects, server functions to TanStack Start,
 * which also refuses calls from other sites. The page and its files are static assets, served
 * without this Worker, so solo games keep working (and stay free and unlimited) whatever happens
 * here; Start renders that page only while building, and in dev.
 */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      return connect(url, request, env, ctx);
    }

    if (isTooLong(request)) {
      return new Response("Too long", { status: 413 });
    }

    const context: ServerContext = {
      openRoom: (from, settings) => openRoom({ request: from, settings, env, ctx }),
    };
    return startHandler.fetch(request, { context });
  },
} satisfies ExportedHandler<Env>;
