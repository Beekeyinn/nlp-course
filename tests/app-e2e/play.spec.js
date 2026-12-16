// See-it Play on u2-3-2 in a real browser: timers, focus and the live region behave as a user meets them.
import { expect, test } from "@playwright/test";
import { openSubject } from "./helpers.js";

test.use({ viewport: { width: 1280, height: 900 } });

const play = (page) => page.getByRole("button", { name: "Play steps" });
const pause = (page) => page.getByRole("button", { name: "Pause steps" });
const count = (page) => page.locator(".seeit-count");
const stepNo = async (page) => Number((await count(page).textContent()).match(/Step (\d+) of/)[1]);
const stepTotal = async (page) => Number((await count(page).textContent()).match(/of (\d+)/)[1]);

async function toSeeIt(page) {
  await openSubject(page, "u2-3-2", "see");
  await expect(count(page)).toHaveText(/Step 1 of \d+/);
  await page.locator(".seeit").scrollIntoViewIfNeeded(); // Play pauses itself when the figure leaves view
  await page.getByRole("combobox", { name: "Speed" }).selectOption({ label: "Fast" }); // 1 s a step
}

test("never autoplays on load", async ({ page }) => {
  await toSeeIt(page);
  await page.waitForTimeout(2500);
  expect(await stepNo(page)).toBe(1);
  await expect(play(page)).toBeVisible();
});

test("Play advances by itself, Pause holds", async ({ page }) => {
  await toSeeIt(page);
  await play(page).click();
  await expect(pause(page)).toBeVisible();
  await expect.poll(() => stepNo(page), { timeout: 4_000 }).toBeGreaterThanOrEqual(2);
  await pause(page).click();
  await expect(play(page)).toBeVisible();
  const held = await stepNo(page);
  await page.waitForTimeout(2200);
  expect(await stepNo(page)).toBe(held);
});

test("Next while playing pauses and moves one step", async ({ page }) => {
  await toSeeIt(page);
  await play(page).click();
  await expect(pause(page)).toBeVisible();
  const before = await stepNo(page);
  await page.locator(".seeit").getByRole("button", { name: "Next", exact: true }).click();
  await expect(play(page)).toBeVisible(); // button label flips back: playing stopped
  const after = await stepNo(page);
  expect(after).toBeGreaterThan(before);
  await page.waitForTimeout(2200);
  expect(await stepNo(page)).toBe(after);
});

test("stops on the last step and announces Finished once", async ({ page }) => {
  await toSeeIt(page);
  const total = await stepTotal(page);
  // Count every time "Finished" is added anywhere in the figure.
  await page.locator(".seeit").evaluate((fig) => {
    window.__finished = 0;
    new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) if ((n.textContent ?? "").includes("Finished")) window.__finished++;
      }
    }).observe(fig, { childList: true, subtree: true });
  });
  await play(page).click();
  await expect(count(page)).toHaveText(`Step ${total} of ${total}`, { timeout: total * 1_500 + 5_000 });
  await expect(play(page)).toBeVisible(); // stopped, not Pause
  await expect(page.locator(".seeit-caption")).toContainText("Finished", { timeout: 4_000 });
  await page.waitForTimeout(2200);
  expect(await stepNo(page)).toBe(total);
  expect(await page.evaluate(() => window.__finished), "Finished added once").toBe(1);
  expect(await page.locator('.seeit [aria-live]:has-text("Finished")').count(), "one live region carries it").toBe(1);

  // Play at the end starts over and clears the announcement.
  await play(page).click();
  await expect.poll(() => stepNo(page)).toBeLessThan(total);
  await expect(page.locator(".seeit-caption")).not.toContainText("Finished");
});

test("keyboard: Space starts, Enter pauses, arrows step", async ({ page }) => {
  await toSeeIt(page);
  await play(page).focus();
  await page.keyboard.press("Space");
  await expect(pause(page)).toBeVisible();
  await expect(pause(page)).toBeFocused(); // focus stays on the control
  await expect.poll(() => stepNo(page), { timeout: 4_000 }).toBeGreaterThanOrEqual(2);
  await page.keyboard.press("Enter");
  await expect(play(page)).toBeVisible();
  const held = await stepNo(page);
  await page.waitForTimeout(1800);
  expect(await stepNo(page)).toBe(held);

  // Arrow keys on the focused button step the figure.
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => stepNo(page)).toBe(held - 1);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => stepNo(page)).toBe(held);

  // Enter on Next, Back work too.
  await page.locator(".seeit").getByRole("button", { name: "Back", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => stepNo(page)).toBe(held - 1);
});
