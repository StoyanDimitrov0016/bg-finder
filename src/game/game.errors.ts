import { AppError } from "~/lib/app-error";

/** The game's state broke a rule the reducer keeps, so the screen can't show it. */
export class GameStateError extends AppError<"GAME_STATE"> {
  constructor(message: string) {
    super({
      code: "GAME_STATE",
      message,
      description: {
        bg: "Играта стигна до състояние, което не може да покаже.",
        en: "The game reached a state it can't show.",
      },
    });
  }
}
