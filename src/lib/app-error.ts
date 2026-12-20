import type { Lang } from "./i18n";

/** What a player reads about an error, in each interface language. */
export type ErrorDescription = Record<Lang, string>;

interface AppErrorOptions<Code extends string> {
  /** Stable and short, shown on the error page so a report can name it. */
  code: Code;
  /** For the console and the developer: what broke, in English. */
  message: string;
  /** For the player: what it means for them. */
  description: ErrorDescription;
  cause?: unknown;
}

/**
 * Every error the app throws on purpose. Each domain extends it in its own `*.errors.ts` file
 * with its codes and descriptions, so the error page can show any of them without knowing which.
 */
export class AppError<Code extends string = string> extends Error {
  readonly code: Code;
  readonly description: ErrorDescription;

  constructor({ code, message, description, cause }: AppErrorOptions<Code>) {
    super(message, { cause });
    this.name = new.target.name;
    this.code = code;
    this.description = description;
  }
}

/** A hook used outside the provider that gives it its value. */
export class MissingProviderError extends AppError<"MISSING_PROVIDER"> {
  constructor(hook: string, provider: string) {
    super({
      code: "MISSING_PROVIDER",
      message: `${hook} needs a ${provider} above it`,
      description: {
        bg: "Част от играта се зареди без нужните ѝ данни.",
        en: "Part of the game loaded without the data it needs.",
      },
    });
  }
}

export interface ShownError {
  code: string | null;
  /** The player's text, or null for an error the app didn't throw on purpose. */
  description: string | null;
  message: string;
}

/** What the error page shows for anything thrown: an AppError's own text, or just its message. */
export function describeError(error: unknown, lang: Lang): ShownError {
  if (error instanceof AppError) {
    return { code: error.code, description: error.description[lang], message: error.message };
  }

  return {
    code: null,
    description: null,
    message: error instanceof Error ? error.message : String(error),
  };
}
