import { describe, expect, it } from "vitest";
import { type Lang, messages, translator } from "./i18n";

/** Every text under its full key, such as "badge.week.name". */
function flat(group: object, prefix = ""): Array<[string, string]> {
  return Object.entries(group).flatMap(([key, value]: [string, unknown]) =>
    typeof value === "object" && value !== null
      ? flat(value, `${prefix}${key}.`)
      : [[prefix + key, String(value)] as [string, string]],
  );
}

/** What a text leaves open: the names after a `{`, plurals' own words aside. */
function blanks(text: string) {
  return [...new Set([...text.matchAll(/\{(\w+)(?=[,}])/g)].map((match) => match[1]))]
    .filter((name) => !text.includes(`one {${name}}`) && !text.includes(`other {${name}}`))
    .toSorted();
}

function shape(lang: Lang) {
  return flat(messages[lang]).map(([key, text]) => [key, blanks(text)]);
}

describe("messages", () => {
  it("has the same texts with the same blanks in both languages", () => {
    expect(shape("en")).toEqual(shape("bg"));
  });

  it("counts in each language's own grammar", () => {
    expect([1, 2].map((count) => translator("en")("points", { count }))).toEqual([
      "1 point",
      "2 points",
    ]);
    expect([1, 21].map((count) => translator("bg")("daysInRow", { count }))).toEqual([
      "1 ден подред",
      "21 дни подред",
    ]);
  });
});
