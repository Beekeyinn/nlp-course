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

// Wait until a subject page has settled: h1 shown, no loading status, sections rendered.
export async function openSubject(page, id, section) {
  await page.goto(`/#/${id}${section ? `/${section}` : ""}`);
  await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator(".subject-page #theory-h")).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('main [role="status"]:has-text("Loading")')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
}

export async function axeViolations(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  return violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
}
