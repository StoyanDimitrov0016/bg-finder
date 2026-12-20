/**
 * Fetches which car plate series are in use, from a public Google Sheet kept by plate spotters
 * ("Регистрационни Номера"), and writes src/data/plate-series.json: for every province code, the
 * two-letter series already issued, oldest first, and the one(s) running now. The game draws its
 * plates from those, newer ones more often, so a shown plate is one likely to be on the road. Run
 * with `pnpm plates`.
 *
 * The sheet marks each series by its cell colour (free, used up, currently running), which the
 * CSV export drops; its HTML view keeps the colours as CSS classes, so this reads that. The
 * colours are taken from the sheet's own legend, not assumed. The issue order comes from each
 * block's "Ред/Order" rows. The same sheet always gives the same file, and a run that finds less
 * than it should writes nothing.
 */
import { existsSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { readJson } from "./json.ts";

const SHEET_ID = "1iGReDKgAWtSTIuaz4-6k9o4Ed1VuKpLJ52j-Tpd2qug";
/** The "Коли/Cars" tab. */
const CARS_TAB = 0;
const OUTPUT = "src/data/plate-series.json";
/** Every province code (28, with Sofia's three), less a margin for a renamed block. */
const MIN_CODES = 28;

/** The sheet mixes Latin look-alikes into Cyrillic codes; plates use the Cyrillic letters. */
const LATIN_TO_CYRILLIC: Record<string, string> = {
  A: "А",
  B: "В",
  E: "Е",
  K: "К",
  M: "М",
  H: "Н",
  O: "О",
  P: "Р",
  C: "С",
  T: "Т",
  Y: "У",
  X: "Х",
};

type Status = "free" | "used" | "current";

interface Cell {
  className: string;
  text: string;
}

const CodeSeriesSchema = z.object({
  /** Series already issued, the running ones included, oldest first. */
  issued: z.array(z.string()),
  /** Series being issued now. */
  current: z.array(z.string()),
});

export type CodeSeries = z.infer<typeof CodeSeriesSchema>;

function cyrillic(text: string) {
  return [...text.trim().toUpperCase()].map((ch) => LATIN_TO_CYRILLIC[ch] ?? ch).join("");
}

function decode(html: string) {
  return html
    .replaceAll(/<[^>]+>/g, "")
    .replaceAll("&amp;", "&")
    .replaceAll("&nbsp;", " ")
    .trim();
}

/** The table's rows as cells, merged cells repeated so every row lines up with the header. */
function rowsOf(html: string): Cell[][] {
  return [...html.matchAll(/<tr[^>]*>(.*?)<\/tr>/gs)].map(([, row = ""]) => {
    const cells: Cell[] = [];
    for (const [, attributes = "", body = ""] of row.matchAll(/<td([^>]*)>(.*?)<\/td>/gs)) {
      const className = /class="([^"]+)"/.exec(attributes)?.[1] ?? "";
      const span = Number(/colspan="(\d+)"/.exec(attributes)?.[1] ?? 1);
      for (let i = 0; i < span; i++) {
        cells.push({ className, text: i === 0 ? decode(body) : "" });
      }
    }

    return cells;
  });
}

/** Each CSS class's background colour, from the page's style sheet. */
function backgrounds(html: string) {
  const colours = new Map<string, string>();
  for (const [, name = "", rules = ""] of html.matchAll(/\.ritz \.waffle \.(s\d+)\{([^}]*)\}/g)) {
    const colour = /background-color:([^;]+)/.exec(rules)?.[1];
    if (colour) {
      colours.set(name, colour.trim().toLowerCase());
    }
  }

  return colours;
}

/** The legend's colours: the cell holding each label is painted in its colour. */
function legend(rows: Cell[][], colours: Map<string, string>) {
  const labels: Array<[Status, RegExp]> = [
    ["free", /Free/i],
    ["used", /Used up/i],
    ["current", /Currently running/i],
  ];
  const statusOf = new Map<string, Status>();
  for (const [status, label] of labels) {
    const cell = rows.flat().find((c) => label.test(c.text));
    const colour = cell ? colours.get(cell.className) : null;
    if (!colour) {
      throw new Error(`The sheet's legend has no colour for "${status}"`);
    }

    statusOf.set(colour, status);
  }

  return statusOf;
}

/**
 * The series a block's "Ред/Order" rows list, in issue order. The label cell spans every order
 * row, so the rows below the first start straight with series; the notes row ends them.
 */
function issueOrder(rows: Cell[][], start: number) {
  const order: string[] = [];
  const at = rows.slice(start).findIndex((row) => (row[0]?.text ?? "").startsWith("Ред/Order"));
  if (at === -1) {
    return order;
  }

  for (const [i, row] of rows.slice(start + at).entries()) {
    if (i > 0 && /Бележки|Notes|\(/.test(row[0]?.text ?? "")) {
      break;
    }

    const tokens = row
      .slice(i === 0 ? 1 : 0)
      .flatMap((cell) => cell.text.split(","))
      .map((token) => cyrillic(token.replaceAll(/[^\p{L}]/gu, "")))
      .filter((token) => token.length === 2);
    if (tokens.length === 0) {
      break;
    }

    order.push(...tokens);
  }

  return order;
}

/** Issued series in issue order; any the order rows miss go first, as the oldest. */
function byIssue(issued: string[], order: string[]) {
  const listed = [...new Set(order)].filter((series) => issued.includes(series));
  const missing = issued.filter((series) => !listed.includes(series)).toSorted();
  return [...missing, ...listed];
}

/**
 * Reads every code's block: a header such as "CB (Sofia)" followed by the second letters, then a
 * row per first letter. A series is named by its row and column, not by the cell's text, which
 * now and then has a typo.
 */
export function parseSheet(html: string): Record<string, CodeSeries> {
  const rows = rowsOf(html);
  const colours = backgrounds(html);
  const statusOf = legend(rows, colours);
  const result: Record<string, CodeSeries> = {};

  for (const [index, header] of rows.entries()) {
    const title = /^(\S{1,2}) \((.+)\)$/.exec(header[0]?.text ?? "");
    if (!title?.[1] || /electric/i.test(title[2] ?? "")) {
      continue;
    }

    const code = cyrillic(title[1]);
    const columns = header.slice(1).map((cell) => cyrillic(cell.text));
    const series: CodeSeries = { issued: [], current: [] };
    for (const row of rows.slice(index + 1)) {
      const first = cyrillic(row[0]?.text ?? "");
      if (first.length !== 1) {
        break;
      }

      for (const [column, second] of columns.entries()) {
        const status = statusOf.get(colours.get(row[column + 1]?.className ?? "") ?? "");
        if (second.length !== 1 || !status || status === "free") {
          continue;
        }

        series.issued.push(first + second);
        if (status === "current") {
          series.current.push(first + second);
        }
      }
    }

    result[code] = {
      issued: byIssue(series.issued, issueOrder(rows, index + 1)),
      current: series.current.toSorted(),
    };
  }

  return result;
}

/** What changed since the last run, as lines for the log. */
function changes(before: Record<string, CodeSeries>, after: Record<string, CodeSeries>) {
  const lines: string[] = [];
  for (const code of Object.keys(after)) {
    const was = new Set(before[code]?.issued ?? []);
    const now = new Set(after[code]?.issued ?? []);
    const added = [...now].filter((s) => !was.has(s));
    const running = (after[code]?.current ?? []).join(", ");
    const wasRunning = (before[code]?.current ?? []).join(", ");
    if (added.length > 0) {
      lines.push(`${code}: issued ${added.join(", ")}`);
    }
    if (running !== wasRunning) {
      lines.push(`${code}: now running ${running || "none"} (was ${wasRunning || "none"})`);
    }
  }

  return lines;
}

async function main() {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/htmlview/sheet?headers=false&gid=${CARS_TAB}`;
  const response = await fetch(url, { headers: { "User-Agent": "bg-finder-data-build/1.0" } });
  if (!response.ok) {
    throw new Error(`The sheet answered ${response.status}`);
  }

  const series = parseSheet(await response.text());
  const codes = Object.keys(series).toSorted();
  const empty = codes.filter((code) => (series[code]?.issued.length ?? 0) === 0);
  if (codes.length < MIN_CODES || empty.length > 0) {
    throw new Error(`Found ${codes.length} codes, ${empty.length} without series; wrote nothing`);
  }

  // The first run has nothing to compare with.
  const before = existsSync(OUTPUT) ? readJson(OUTPUT, z.record(z.string(), CodeSeriesSchema)) : {};

  const sorted = Object.fromEntries(codes.map((code) => [code, series[code]]));
  writeFileSync(OUTPUT, `${JSON.stringify(sorted, null, 2)}\n`);
  const lines = changes(before, sorted as Record<string, CodeSeries>);
  console.warn(`${codes.length} codes. ${lines.length ? lines.join("\n") : "No changes."}`);
}

await main();
