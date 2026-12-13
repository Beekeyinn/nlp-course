// Shared Playwright helper: open a module route and wait for mount or failure.
import { expect } from "@playwright/test";

// Auto-retrying expects, not waitForFunction (rAF polling is unreliable in headless workers).
/** Waits until the page (module or unit page) with this id has mounted, or its slot has stopped being busy. */
export async function waitForPage(page, id) {
  await expect(page.locator(`#module-${id}`)).toHaveCount(1, { timeout: 20_000 }); // big modules mount slow under parallel load
  await expect(page.locator(".module-slot")).not.toHaveAttribute("aria-busy", { timeout: 20_000 });
}

export async function openModule(page, id) {
  await page.goto(`/#/${id}`);
  await waitForPage(page, id);
}
