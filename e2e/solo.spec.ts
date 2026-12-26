import { type Page, devices, expect, test } from "@playwright/test";
import country from "../src/data/bulgaria.json" with { type: "json" };
import { button, choose, controlTime, moveTimeBy, moveTimeTo, skipRound } from "./helpers";

test("a short round, its missed places, and the menu as it was", async ({ page }) => {
  await controlTime(page);
  await page.goto("/?level=municipalities&mode=find&round=10");
  await button(page, "Start").click();
  await skipRound(page);

  await expect(page.getByText("0 / 10").first()).toBeVisible();
  await button(page, /Practise the missed/).click();
  await expect(page.locator("header")).toContainText("0/10");

  await button(page, "Back to menu").click();
  await expect(button(page, "Start")).toBeVisible();
  await expect(page).toHaveURL(/level=municipalities&mode=find&round=10/);
});

test("a game goes on after a reload, but not in a link to another game", async ({ page }) => {
  await page.goto("/?level=metro&mode=all&map=drawn");
  await button(page, "Start").click();
  await page.getByRole("textbox").fill("Serdika");
  await page.keyboard.press("Enter");
  await expect(page.locator("header")).toContainText("1/50");

  await page.goto("/?level=plates&mode=find");
  await expect(button(page, "Start")).toBeVisible();
  await expect(button(page, "Continue")).toHaveCount(0);

  await page.goto("/?level=metro&mode=all&map=drawn");
  await button(page, "Continue").click();
  await expect(page.locator("header")).toContainText("1/50");
});

test("the logo leads home, and an unfinished game waits there", async ({ page }) => {
  const logo = page.getByRole("link", { name: /BG Finder/ });
  await page.goto("/?level=metro&mode=all&map=drawn");
  await button(page, "Start").click();
  await page.getByRole("textbox").fill("Serdika");
  await page.keyboard.press("Enter");
  await expect(page.locator("header")).toContainText("1/50");

  await logo.click();
  await expect(button(page, "Continue")).toBeVisible();
  await expect(page).toHaveURL(/level=metro&mode=all/);
  await button(page, "Continue").click();
  await expect(page.locator("header")).toContainText("1/50");

  await page.goto("/daily");
  await expect(page.getByText("one try")).toBeVisible();
  await logo.click();
  await expect(page).toHaveURL(/\/\?level=/);
  await expect(page.getByRole("link", { name: /Daily/ })).toBeVisible();
});

test("Back goes one step back: a sheet, a game, then the choices before", async ({ page }) => {
  const header = page.locator("header");
  await page.goto("/?level=provinces&mode=find");
  await choose(page, "What to play", "Plates");
  await expect(page).toHaveURL(/level=plates&mode=find/);
  await choose(page, "Mode", "Name all");
  await expect(page).toHaveURL(/level=plates&mode=all/);

  await page.getByTitle("Progress").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/level=plates&mode=all/);

  // An impatient double tap on Close is still one step.
  await page.getByTitle("Progress").click();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).dblclick({ delay: 60 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page).toHaveURL(/level=plates&mode=all/);

  // Leaving a game this way keeps it, as the logo does.
  await button(page, "Start").click();
  // Without a time limit, no clock presses.
  await expect(header).not.toContainText(":");
  await page.getByRole("textbox").fill("B");
  await page.keyboard.press("Enter");
  await expect(header).toContainText("1/");
  await page.goBack();
  await button(page, "Continue").click();
  await expect(header).toContainText("1/");

  // Closing a game with its own button is the same one step, not a new one.
  await button(page, "Back to menu").click();
  await expect(button(page, "Start")).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/level=plates&mode=find/);
  await page.goBack();
  await expect(page).toHaveURL(/level=provinces&mode=find/);
  // The menu follows, not only the address.
  await expect(page.getByRole("combobox", { name: "What to play" })).toContainText("Provinces");
});

test("the daily challenge counts once a day and builds a streak", async ({ page }) => {
  await controlTime(page);
  await page.goto("/");
  await moveTimeTo(page, "2030-06-06T10:00:00Z");
  await page.reload();
  await page.getByRole("link", { name: /Daily/ }).click();
  // The home menu has a Start of its own.
  await expect(page.getByText("one try")).toBeVisible();
  await button(page, "Start").click();
  await skipRound(page);
  await expect(page.getByText("1 day in a row")).toBeVisible();

  await page.reload();
  await expect(button(page, "Share the result")).toBeVisible();
  await expect(button(page, "Start")).toHaveCount(0);

  await moveTimeTo(page, "2030-06-07T10:00:00Z");
  await page.reload();
  await expect(button(page, "Start")).toBeVisible();
  await expect(page.getByText("1 day in a row")).toBeVisible();
});

test("progress grows with a right answer", async ({ page }) => {
  await page.goto("/?level=provinces&mode=all");
  await button(page, "Start").click();
  await page.getByRole("textbox").fill("Varna");
  await page.keyboard.press("Enter");
  await button(page, "Give up").click();
  await expect(page.getByText("+5 XP")).toBeVisible();

  await button(page, "Menu").click();
  await page.getByTitle("Progress").click();
  await expect(page.getByText("5/100 XP")).toBeVisible();
  await expect(page.locator('path[data-id="BG-03"]').first()).toHaveAttribute(
    "data-state",
    "learning",
  );
});

/** Always picks the smaller of the two places, then moves on to the next question. */
async function pickSmaller(page: Page) {
  const cards = page.getByRole("group", { name: "Which has more people?" }).getByRole("button");
  // The last answer is still shown until one of them has no number.
  await expect(cards.filter({ hasText: "?" })).toHaveCount(1);
  const names = await cards.allTextContents();
  const [known = 0, next = 0] = names.map(
    (text) => country.provinces.find(({ nameEn }) => text.startsWith(nameEn))?.population,
  );
  await cards.nth(known < next ? 0 : 1).click();
  await moveTimeBy(page, 3_000);
}

test("the bigger place, through a reload, then the missed ones by number", async ({ page }) => {
  await controlTime(page);
  await page.goto("/?level=provinces&mode=compare");
  await button(page, "Start").click();
  for (let asked = 1; asked <= 10; asked++) {
    // One after another: each question comes only after the last.
    /* oxlint-disable no-await-in-loop */
    await pickSmaller(page);
    if (asked < 10) {
      await expect(page.locator("header")).toContainText(`${asked}/10`);
    }
    if (asked === 5) {
      await page.reload();
      await button(page, "Continue").click();
      await expect(page.locator("header")).toContainText("5/10");
    }
    /* oxlint-enable no-await-in-loop */
  }
  await expect(page.getByText("0 / 10").first()).toBeVisible();

  await button(page, /Practise the missed/).click();
  await expect(button(page, "Confirm")).toBeDisabled();
  await page.getByRole("slider").press("ArrowRight");
  await button(page, "Confirm").click();
  await moveTimeBy(page, 3_000);
  await expect(page.locator("header")).toContainText("1/10");
  await expect(button(page, "Confirm")).toBeDisabled();
});

test("the clock leaves the metro's dots alone", async ({ page }) => {
  await page.goto("/?level=metro&mode=name&map=drawn");
  await button(page, "Start").click();
  await expect(page.locator("header")).toContainText("0/");

  // Leaflet writes a dot's path again whenever it places it. Placed in the middle of a flight, a
  // dot lands off the lines.
  const placed = await page
    .locator(".map-metro svg")
    .first()
    .evaluate(async (svg) => {
      // The flight to the first station places them; the seconds after it don't.
      await new Promise((resolve) => {
        setTimeout(resolve, 2_000);
      });
      let count = 0;
      const observer = new MutationObserver((changes) => {
        count += changes.length;
      });
      observer.observe(svg, { subtree: true, attributeFilter: ["d"] });
      await new Promise((resolve) => {
        setTimeout(resolve, 1_000);
      });
      observer.disconnect();
      return count;
    });
  expect(placed).toBe(0);
});

test("missing satellite images are explained", async ({ page }) => {
  await page.route(/arcgisonline/, (route) => route.abort());
  await page.goto("/?level=cities&mode=name&pop=100000&view=near");
  await button(page, "Start").click();
  await expect(page.getByText("The satellite images aren't loading")).toBeVisible({
    timeout: 20_000,
  });
});

/** One grey pixel: the satellite's pictures, without asking their server for them. */
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAICAgAAAACwAAAAAAQABAAACAkQBADs=", "base64");

test("without satellite images the maps are drawn, and come back with them", async ({ page }) => {
  let down = true;
  await page.route(/arcgisonline/, (route) =>
    down ? route.abort() : route.fulfill({ body: PIXEL, contentType: "image/gif" }),
  );
  await page.goto("/?level=rivers&mode=find");
  const map = page.getByRole("img", { name: "Bulgaria" });
  await expect(map).toHaveAttribute("data-imagery", "");
  await expect(map).not.toHaveAttribute("data-imagery", { timeout: 10_000 });

  down = false;
  await expect(map).toHaveAttribute("data-imagery", "", { timeout: 15_000 });
});

test("a pin lands only in Bulgaria", async ({ page }) => {
  await page.goto("/?level=cities&mode=find&pop=100000&view=near");
  await button(page, "Start").click();
  const map = page.getByRole("img", { name: "Bulgaria" });
  await expect(button(page, "Drop a pin")).toBeVisible();

  await map.click({ position: { x: 5, y: 5 } });
  await expect(button(page, "Drop a pin")).toBeDisabled();

  await map.click();
  await expect(button(page, "Drop a pin")).toHaveCount(0);
  await expect(page.locator(".map-pin")).toHaveCount(1);

  // The towns are a hint: the dots appear, and the button is spent.
  await expect(page.locator(".map-city")).toHaveCount(0);
  await button(page, "Show towns").click();
  await expect(page.locator(".map-city").first()).toBeAttached();
  await expect(button(page, "Show towns")).toBeDisabled();
  await expect(page.locator(".map-pin")).toHaveCount(1);
});

test("a link with a mode its level doesn't have still starts a game", async ({ page }) => {
  await page.goto("/?level=cities&mode=route&pop=50000");
  await expect(page).toHaveURL(/mode=find/);
  await button(page, "Start").click();
  await expect(button(page, "Drop a pin")).toBeVisible();
});

test("a phone's keyboard stays open from one question to the next", async ({ browser }) => {
  const phone = await browser.newContext({ ...devices["Pixel 7"], locale: "en-GB" });
  const page = await phone.newPage();
  await controlTime(page);
  await page.goto("/?level=provinces&mode=name");
  await button(page, "Start").tap();

  const field = page.getByRole("textbox");
  await expect(field).toBeFocused();
  // A phone closes its keyboard the moment the field loses focus, even if it gets it back.
  await field.evaluate((input) => {
    input.addEventListener("blur", () => document.body.setAttribute("data-blurred", ""));
  });

  await button(page, "Skip").tap();
  await expect(button(page, "Skip")).toBeDisabled();
  await button(page, "Skip").tap({ force: true });
  await moveTimeBy(page, 3_000);
  await expect(button(page, "Skip")).toBeEnabled();

  for (const guess of ["first", "second", "third"]) {
    // One after another: each guess is a try at the same question.
    /* oxlint-disable no-await-in-loop */
    await field.fill(guess);
    await button(page, "Enter").tap();
    /* oxlint-enable no-await-in-loop */
  }
  await expect(button(page, "Skip")).toBeDisabled();
  await expect(field).toHaveValue("");

  // Typed while the answer is still shown: it waits for the next question.
  await page.keyboard.type("Varna");
  await page.keyboard.press("Enter");
  await expect(field).toHaveValue("Varna");
  await moveTimeBy(page, 3_000);
  await expect(button(page, "Skip")).toBeEnabled();
  await expect(field).toHaveValue("Varna");

  await expect(field).toBeFocused();
  await expect(page.locator("body")).not.toHaveAttribute("data-blurred");
  await phone.close();
});

test("a reload gives no time back", async ({ page }) => {
  await controlTime(page);
  await page.goto("/?level=provinces&mode=all&time=60");
  await button(page, "Start").click();
  await moveTimeBy(page, 3_000);
  // Answers count once the 3-2-1 is over and the clock runs.
  await expect(page.locator("header")).toContainText(/0:5\d/);
  await page.getByRole("textbox").fill("Varna");
  await page.keyboard.press("Enter");
  await expect(page.locator("header")).toContainText("1/28");

  await moveTimeBy(page, 30_000);
  await expect(page.locator("header")).toContainText(/0:2\d/);
  await page.reload();
  await button(page, "Continue").click();
  await expect(page.locator("header")).toContainText(/0:2\d/);
});

test("the theme follows the system until one is chosen, and the choice stays", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const ground = () =>
    page.evaluate(() => {
      const [red = 0] =
        getComputedStyle(document.documentElement).backgroundColor.match(/\d+/g) ?? [];
      return Number(red) > 128 ? "light" : "dark";
    });
  await expect.poll(ground).toBe("dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect.poll(ground).toBe("light");

  await button(page, "Dark theme").click();
  await expect.poll(ground).toBe("dark");
  await page.reload();
  await expect.poll(ground).toBe("dark");

  // Back at the system's own theme, the page follows the system again.
  await button(page, "Light theme").click();
  await expect.poll(ground).toBe("light");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(ground).toBe("dark");
});

test("the language changes on the spot and is remembered", async ({ page }) => {
  await page.goto("/");
  await button(page, "Български").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "bg");

  await page.reload();
  await expect(button(page, "Старт")).toBeVisible();

  await button(page, "English").click();
  await expect(button(page, "Start")).toBeVisible();
});

test("on a phone, a sheet keeps what was typed when the phone turns", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 860 });
  await page.goto("/");
  await button(page, "With friends").click();
  const sheet = page.getByRole("dialog", { name: "With friends" });
  await expect(sheet).toHaveAttribute("data-place", "bottom");
  await sheet.getByLabel("Your name").fill("Stork");

  await page.setViewportSize({ width: 860, height: 412 });
  await expect(sheet).toHaveAttribute("data-place", "side");
  await expect(sheet.getByLabel("Your name")).toHaveValue("Stork");
  await button(page, "Close").click();
  await expect(sheet).toHaveCount(0);
});
