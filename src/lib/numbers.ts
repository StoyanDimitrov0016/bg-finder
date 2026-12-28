import type { Lang } from "./i18n";

const whole = { bg: new Intl.NumberFormat("bg"), en: new Intl.NumberFormat("en") };
const SHORT = { notation: "compact", maximumSignificantDigits: 3 } as const;
const short = { bg: new Intl.NumberFormat("bg", SHORT), en: new Intl.NumberFormat("en", SHORT) };

/** A number in full, such as 189,086. */
export function formatNumber(value: number, lang: Lang) {
  return whole[lang].format(value);
}

/** A number where there is little room, such as 189K. */
export function shortNumber(value: number, lang: Lang) {
  return short[lang].format(value);
}
