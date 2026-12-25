import { type Page, expect, test } from "@playwright/test";
import { button } from "./helpers";

/*
 * Rooms on the real Worker and Durable Objects, run locally. A visitor may open five rooms and
 * connect twenty times a minute, there too: keep these tests few.
 */

async function answer(page: Page, text: string) {
  await page.getByRole("textbox").fill(text);
  await page.keyboard.press("Enter");
}

test("two friends play a round, one of them through a reload", async ({ page, browser }) => {
  await page.goto("/?level=metro&mode=all&map=drawn&lines=M3");
  await button(page, "With friends").click();
  await page.getByLabel("Your name").fill("Ana");
  await button(page, "Create a room").click();
  await expect(page).toHaveURL(/\/room\/\w{5}$/);

  const other = await browser.newContext();
  const friend = await other.newPage();
  await friend.goto(page.url());
  // What a name can't have never gets into it.
  await friend.getByLabel("Your name").fill("Boris!");
  await expect(friend.getByLabel("Your name")).toHaveValue("Boris");
  await button(friend, "Join").click();
  await expect(friend.getByText("The host is choosing the game")).toBeVisible();

  await button(page, /Start for everyone/).click();
  await expect(friend.getByRole("textbox")).toBeVisible();
  // Answers count once the 3-2-1 is over.
  await expect(page.locator("header")).toContainText("0:01", { timeout: 10_000 });
  await answer(page, "Orlov Most");
  await expect(page.locator("header")).toContainText("1/");
  await answer(friend, "Teatralna");
  await expect(friend.locator("header")).toContainText("1/");

  await friend.reload();
  // The clock carries on from where the round is; answers count from its first tick.
  await expect(friend.locator("header")).toContainText(/1\/15\s*0:(0[1-9]|[1-9]\d)/);
  await answer(friend, "Hadzhi Dimitar");
  await expect(friend.locator("header")).toContainText("2/");

  // The logo leads home without leaving the room: the way back is still open.
  await friend.getByRole("link", { name: /BG Finder/ }).click();
  await expect(button(friend, "With friends")).toBeVisible();
  await friend.goBack();
  await expect(friend.locator("header")).toContainText("2/");

  await button(page, "Give up").first().click();
  await expect(page.getByText("Waiting for the others")).toBeVisible();
  await button(friend, "Give up").first().click();
  await expect(page.getByLabel("Leaderboard")).toBeVisible();
  await expect(friend.getByLabel("Leaderboard")).toBeVisible();
  await other.close();
});

test("a room that doesn't exist says so", async ({ page }) => {
  await page.goto("/room/ZZZZ9");
  await button(page, "Join").click();
  await expect(page.getByText("There is no such room")).toBeVisible();
});
