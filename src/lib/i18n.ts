import { createTranslator } from "use-intl/core";
import { z } from "zod";
import bg from "~/messages/bg.json";
import en from "~/messages/en.json";

export const LangSchema = z.enum(["bg", "en"]);

export type Lang = z.infer<typeof LangSchema>;

export const LANGS = LangSchema.options;

/** Each language in its own words, so its speakers find it whatever the page speaks now. */
export const LANG_NAMES: Record<Lang, string> = { bg: "Български", en: "English" };

type Messages = typeof bg;

/** The interface's texts, one file per language, with the same keys in each. */
export const messages: Record<Lang, Messages> = { bg, en };

const translators = {
  bg: createTranslator({ locale: "bg", messages: bg }),
  en: createTranslator({ locale: "en", messages: en as Messages }),
};

/** `t("start")`, or `t("points", { count: 3 })` for a text with something in it. */
export type Translate = (typeof translators)["bg"];

/** The texts that stand alone; the badges' and avatars' names sit in groups of their own. */
export type MessageKey = {
  [Key in keyof Messages]: Messages[Key] extends string ? Key : never;
}[keyof Messages];

/** Both languages are always at hand, so a switch needs no loading and works on an error page. */
export function translator(lang: Lang): Translate {
  return translators[lang];
}

export function formatTime(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
