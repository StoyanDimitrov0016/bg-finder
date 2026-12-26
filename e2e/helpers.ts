import { type Page, expect } from "@playwright/test";

export function button(page: Page, name: string | RegExp) {
  return page.getByRole("button", { name, exact: typeof name === "string" });
}

/** Picks from one of the menu's lists, such as the mode. */
export async function choose(page: Page, list: string, option: string) {
  await page.getByRole("combobox", { name: list }).click();
  await page.getByRole("option", { name: option }).click();
}

/**
 * Lets a test move the game's time: the game reads only `Date.now`, which runs this far ahead.
 * (Playwright's own fake clock also holds back the panels' animations.) Call before `goto`.
 */
export async function controlTime(page: Page) {
  await page.addInitScript(() => {
    const now = Date.now.bind(Date);
    Date.now = () => now() + Number(localStorage.getItem("e2e:ahead"));
  });
}

export async function moveTimeBy(page: Page, ms: number) {
  await page.evaluate((by) => {
    localStorage.setItem("e2e:ahead", String(Number(localStorage.getItem("e2e:ahead")) + by));
  }, ms);
}

export async function moveTimeTo(page: Page, date: string) {
  const now = await page.evaluate(() => Date.now());
  await moveTimeBy(page, Date.parse(date) - now);
}

/** Skips every question of a round of ten, without the wait while each answer is shown. */
export async function skipRound(page: Page) {
  for (let asked = 1; asked <= 10; asked++) {
    // One after another: each question comes only after the last.
    /* oxlint-disable no-await-in-loop */
    await button(page, "Skip").click();
    await moveTimeBy(page, 3_000);
    if (asked < 10) {
      await expect(page.locator("header")).toContainText(`${asked}/10`);
      await expect(button(page, "Skip")).toBeEnabled();
    }
    /* oxlint-enable no-await-in-loop */
  }
}
