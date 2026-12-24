import type { Settings } from "~/game/state";
import { type CreateRefusal, CreateRefusedSchema, RoomCreatedSchema } from "~/room/protocol";

type CreateResult = { code: string } | { refused: CreateRefusal };

/** Asks for a new room. Anything unexpected, no connection included, is a plain "failed". */
export async function createRoom(settings: Settings): Promise<CreateResult> {
  try {
    const response = await fetch("/api/rooms", {
      method: "POST",
      body: JSON.stringify({ settings }),
    });
    const json: unknown = await response.json();
    const created = RoomCreatedSchema.safeParse(json);
    if (created.success) {
      return created.data;
    }

    const refused = CreateRefusedSchema.safeParse(json);
    return refused.success ? refused.data : { refused: "failed" };
  } catch {
    return { refused: "failed" };
  }
}
