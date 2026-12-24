import { expect, test } from "@playwright/test";
import { button, controlTime, moveTimeBy, moveTimeTo, skipRound } from "./helpers";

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

test("missing satellite images are explained", async ({ page }) => {
  await page.route(/arcgisonline/, (route) => route.abort());
  await page.goto("/?level=cities&mode=name&pop=100000&view=near");
  await button(page, "Start").click();
  await expect(page.getByText("The satellite images aren't loading")).toBeVisible({
    timeout: 20_000,
  });
});

test("a link with a mode its level doesn't have still starts a game", async ({ page }) => {
  await page.goto("/?level=cities&mode=route&pop=50000");
  await expect(page).toHaveURL(/mode=find/);
  await button(page, "Start").click();
  await expect(button(page, "Drop a pin")).toBeVisible();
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
