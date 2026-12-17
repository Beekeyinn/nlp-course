// Shared helpers for the app e2e specs. Assertions use roles and structure, not prose.
import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

export const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"];

// Collect console errors and uncaught page errors from now on.
export function watchProblems(page) {
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error") problems.push(`console.error: ${m.text()}`);
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  return problems;
}

// Seed localStorage before any page script runs (theme, motion).
export async function seedStorage(context, entries) {
  await context.addInitScript((kv) => {
    for (const [k, v] of Object.entries(kv)) {
      try {
        localStorage.setItem(k, v);
      } catch {
        /* blocked */
      }
    }
  }, entries);
}

// Wait until a subject page has settled: h1 shown, no loading status, and the section's panel is the visible one.
// Only the active tab is in the layout: a bare route opens Learn (its first section is Theory), a section route opens its tab.
export async function openSubject(page, id, section) {
  await page.goto(`/#/${id}${section ? `/${section}` : ""}`);
  await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator('main [role="status"]:has-text("Loading")')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator(`.subject-page #${section ?? "theory"}-h`)).toBeVisible({ timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
}

// Subject tabs in DOM order. Zero when the subject has one tab (no tablist is drawn).
export const tabCount = (page) => page.locator('main [role="tab"]').count();

// Click tab i and wait until its panel shows a section heading. Other panels stay hidden.
export async function selectTab(page, i) {
  await page.locator('main [role="tab"]').nth(i).click();
  await expect(page.locator('main .subject-panel:not([hidden]) h2').first()).toBeVisible({ timeout: 10_000 });
}

export async function axeViolations(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}
