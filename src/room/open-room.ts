import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import type { Settings } from "~/game/state";
import { type CreateRefusal, CreateRoomSchema } from "./protocol";

export type OpenRoomResult = { code: string } | { refused: CreateRefusal };

/** What the Worker (src/server/index.ts) gives every server function. */
export interface ServerContext {
  openRoom: (request: Request, settings: Settings) => Promise<OpenRoomResult>;
}

declare module "@tanstack/react-start" {
  interface Register {
    server: { requestContext: ServerContext };
  }
}

/** Opens a room for a game with these settings: call it from the browser, it runs in the Worker. */
export const openRoom = createServerFn({ method: "POST" })
  .validator(CreateRoomSchema)
  .handler(({ data, context }) => context.openRoom(getRequest(), data.settings));
