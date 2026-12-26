import { type Page, expect, test } from "@playwright/test";
import type { Level } from "../src/data/regions";
import { modesFor } from "../src/game/modes";
import type { Mode } from "../src/game/state";
import { button } from "./helpers";

/*
 * Every mode of every level: it starts, takes an answer the way a player gives one, and counts it.
 * A new mode in `modes.ts` is played here by itself. What is special about one game has its own
 * test in `solo.spec.ts`.
 */

/* oxlint-disable no-await-in-loop -- one after another: each is a guess of its own. */

/** Three real answers for each level: at least one of them counts, whatever is asked. */
const NAMES: Record<Level, [string, string, string]> = {
  provinces: ["Varna", "Burgas", "Ruse"],
  municipalities: ["Varna", "Burgas", "Ruse"],
  plates: ["B", "A", "P"],
  cities: ["Varna", "Burgas", "Ruse"],
  roads: ["A1", "E79", "6"],
  trains: ["Mezdra", "Plovdiv", "Karlovo"],
  metro: ["Serdika", "Vardar", "Orlov Most"],
  rivers: ["Danube", "Iskar", "Maritsa"],
  mountains: ["Rila", "Pirin", "Vitosha"],
};

async function type(page: Page, names: string[]) {
  for (const name of names) {
    await page.getByRole("textbox").fill(name);
    await page.keyboard.press("Enter");
  }
}

async function dropPin(page: Page) {
  await page.getByRole("img", { name: "Bulgaria" }).click();
  await expect(page.locator(".map-pin")).toHaveCount(1);
}

/** A road or a river is a line: the middle of its box may lie far from it. */
async function clickLines(page: Page) {
  const roads = page.locator(".map-road, .map-river");
  for (const nth of [0, 5, 9]) {
    const road = await roads.nth(nth).elementHandle();
    await road?.waitForElementState("stable");
    const point = await road?.evaluate((path) => {
      const line = path as SVGPathElement;
      const middle = line.getPointAtLength(line.getTotalLength() / 2);
      const { x, y } = middle.matrixTransform(line.getScreenCTM() ?? undefined);
      return { x, y };
    });
    if (!point) {
      throw new Error("A road isn't on the screen");
    }

    await page.mouse.click(point.x, point.y);
  }
}

const PLACES: Partial<Record<Level, string>> = {
  metro: '.map-metro path[d*="a"]',
  trains: ".map-city-dot",
  mountains: ".map-mountain",
};

/** Three different places: right or wrong, the question is over after them. */
async function clickPlaces(page: Page, level: Level) {
  const places = page.locator(PLACES[level] ?? "path.map-region");
  for (const nth of [10, 14, 18]) {
    const place = await places.nth(nth).elementHandle();
    // The map glides to its new size when a game starts.
    await place?.waitForElementState("stable");
    const box = await place?.boundingBox();
    if (!box) {
      throw new Error("A place isn't on the screen");
    }

    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
}

const ANSWER: Record<Mode, (page: Page, level: Level) => Promise<void>> = {
  async find(page, level) {
    if (level === "cities") {
      await dropPin(page);
      await button(page, "Confirm").click();
      return;
    }

    await (level === "roads" || level === "rivers" ? clickLines(page) : clickPlaces(page, level));
  },
  async both(page) {
    await dropPin(page);
    await type(page, ["Varna"]);
  },
  // Three misses end a question; a hit ends it sooner.
  name: (page) => type(page, ["first", "second", "third"]),
  all: (page, level) => type(page, NAMES[level]),
  // Two of the three may be the route's own ends, which aren't guesses.
  route: (page, level) => type(page, NAMES[level]),
  async compare(page) {
    await page
      .getByRole("group", { name: "Which has more people?" })
      .getByRole("button")
      .first()
      .click();
  },
  async estimate(page) {
    await page.getByRole("slider").press("ArrowRight");
    await button(page, "Confirm").click();
  },
};

const LEVELS: Level[] = [
  "provinces",
  "municipalities",
  "plates",
  "cities",
  "roads",
  "trains",
  "metro",
  "rivers",
  "mountains",
];

/** One grey pixel: the satellite's pictures, without asking their server for them. */
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAICAgAAAACwAAAAAAQABAAACAkQBADs=", "base64");

for (const level of LEVELS) {
  for (const mode of modesFor(level)) {
    test(`${level}, ${mode}`, async ({ page }) => {
      const crashes: string[] = [];
      page.on("pageerror", ({ message }) => crashes.push(message));
      await page.route(/arcgisonline/, (route) =>
        route.fulfill({ body: PIXEL, contentType: "image/gif" }),
      );

      await page.goto(`/?level=${level}&mode=${mode}`);
      await button(page, "Start").click();
      await expect(page.locator("header")).toContainText("0/");
      await ANSWER[mode](page, level);
      await expect(page.locator("header")).toContainText(/[1-9]\d*\/\d/);

      if (mode === "all" || mode === "route") {
        await button(page, "Give up").click();
        await expect(button(page, "Again")).toBeVisible();
      }
      expect(crashes).toEqual([]);
    });
  }
}
