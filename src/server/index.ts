import {
  CLOSE_CODES,
  CODE_ALPHABET,
  CODE_LENGTH,
  type CreateRefusal,
  CreateRoomSchema,
  RoomCodeSchema,
} from "~/room/protocol";

import { networkOf } from "./network";

export { RoomObject } from "./room-object";
export { RoomQuota } from "./room-quota";

/** More than any real settings need. */
const MAX_BODY_LENGTH = 4000;
const CODE_ATTEMPTS = 3;

const STATUS: Record<CreateRefusal, number> = { off: 503, dayFull: 503, tooFast: 429, failed: 400 };

function refuse(refused: CreateRefusal) {
  return Response.json({ refused }, { status: STATUS[refused] });
}

/** Turns a connection away for good; as a plain error, the browser would only see a drop. */
function refuseSocket() {
  const { 0: client, 1: server } = new WebSocketPair();
  server.accept();
  server.close(CLOSE_CODES.off, "off");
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

async function readSettings(request: Request) {
  const body = await request.text();
  if (body.length > MAX_BODY_LENGTH) {
    return null;
  }

  try {
    const parsed = CreateRoomSchema.safeParse(JSON.parse(body));
    return parsed.success ? parsed.data.settings : null;
  } catch {
    return null;
  }
}

/** Opens a room and answers with its code. The cheapest checks come first. */
async function createRoom(request: Request, env: Env, ctx: ExecutionContext) {
  const { success } = await env.CREATE_LIMIT.limit({ key: visitorKey(request) });
  if (!success) {
    return refuse("tooFast");
  }

  const settings = await readSettings(request);
  if (!settings) {
    return refuse("failed");
  }

  if (!(await ctx.exports.RoomQuota.getByName("all").take())) {
    return refuse("dayFull");
  }

  for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
    const code = newCode();
    // One at a time: another code is only needed when this one is taken.
    // oxlint-disable-next-line no-await-in-loop
    if (await ctx.exports.RoomObject.getByName(code).open(code, settings)) {
      return Response.json({ code }, { status: 201 });
    }
  }

  return refuse("failed");
}

/** Connects a browser to a room, which answers for itself whether it exists. */
async function joinRoom(code: string, request: Request, env: Env, ctx: ExecutionContext) {
  if (request.headers.get("Upgrade") !== "websocket") {
    return new Response("Expected a WebSocket", { status: 426 });
  }

  const { success } = await env.JOIN_LIMIT.limit({ key: visitorKey(request) });
  if (!success) {
    return new Response("Too many attempts", { status: 429 });
  }

  return ctx.exports.RoomObject.getByName(code).fetch(request);
}

/**
 * The API for rooms, and nothing else: the game's files are static assets, served without this
 * Worker, so solo games keep working (and stay free and unlimited) whatever happens here.
 */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!fromThisSite(request, url)) {
      return new Response("Forbidden", { status: 403 });
    }

    if (env.ROOMS !== "on") {
      return request.headers.get("Upgrade") === "websocket" ? refuseSocket() : refuse("off");
    }

    if (url.pathname === "/api/rooms" && request.method === "POST") {
      return createRoom(request, env, ctx);
    }

    const code = RoomCodeSchema.safeParse(url.pathname.match(/^\/api\/rooms\/([^/]+)$/)?.[1]);
    if (code.success) {
      return joinRoom(code.data, request, env, ctx);
    }

    return new Response("Not found", { status: 404 });
  },
} satisfies ExportedHandler<Env>;
