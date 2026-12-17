// Every migrated subject, loaded in a real browser at three viewports (dark) and once in light:
// one h1, clean console, zero axe violations, no sideways overflow, no error or placeholder text.
import { expect, test } from "@playwright/test";
import { MIGRATED_SUBJECTS } from "../../js/units/migrated.js";
import { axeViolations, openSubject, seedStorage, selectTab, tabCount, watchProblems } from "./helpers.js";

const VARIANTS = [
  { name: "320 dark", width: 320, height: 700, theme: "dark" },
  { name: "375 dark", width: 375, height: 800, theme: "dark" },
  { name: "1280 dark", width: 1280, height: 800, theme: "dark" },
  { name: "1280 light", width: 1280, height: 800, theme: "light" },
];

test.describe.configure({ mode: "parallel" });

for (const v of VARIANTS) {
  test.describe(`sweep ${v.name}`, () => {
    // One context (and page) per worker and variant: each subject is a full reload on it.
    let context;
    let page;

    test.beforeAll(async ({ browser }) => {
      context = await browser.newContext({ viewport: { width: v.width, height: v.height } });
      await seedStorage(context, { "nlp.theme": v.theme });
      page = await context.newPage();
    });
    test.afterAll(async () => {
      await context?.close();
    });

    for (const id of MIGRATED_SUBJECTS) {
      test(id, async () => {
        test.setTimeout(90_000);
        await page.goto("about:blank");
        const problems = watchProblems(page);
        await openSubject(page, id);
        // One tab at a time: only the selected panel is in the layout, so every tab gets the checks (axe and overflow see only what is shown).
        const tabs = await tabCount(page);
        for (let t = 0; t < Math.max(1, tabs); t += 1) {
          if (tabs > 0) await selectTab(page, t);
          await expect(page.locator("html")).toHaveAttribute("data-theme", v.theme);
          await expect(page.locator("h1")).toHaveCount(1);
          await expect(page.locator("main h1")).not.toHaveText("");

          // No empty alert; no leftover maths error.
          for (const el of await page.locator('[role="alert"]').all()) {
            expect((await el.textContent())?.trim(), "empty role=alert").not.toBe("");
          }
          await expect(page.locator(".math-error")).toHaveCount(0);

          // Leaked values. "NaN" and "undefined" are also honest prose ("the cosine is undefined", "NaN values can appear"),
          // so they only count as a leak when they stand alone or sit where a value belongs: "= NaN", "(undefined)", "3NaN".
          const leaks = await page.evaluate(() => {
            const bad = /\[object \w+\]|^\s*(NaN|undefined|null)\s*$|[=:([]\s*(NaN|undefined)\s*($|[,)\]%])|\b(NaN|undefined)(px|%)|\d\s*NaN\b|\bNaN\s*\d/;
            const out = [];
            const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let n = walk.nextNode(); n; n = walk.nextNode()) {
              if (bad.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 80));
            }
            return out;
          });
          expect(leaks, "NaN / undefined / [object] in text").toEqual([]);

          const overflow = await page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));
          expect(overflow.sw, "page scrolls sideways").toBeLessThanOrEqual(overflow.iw);

          expect(await axeViolations(page), "axe").toEqual([]);
        }
        expect(problems, "console / page errors").toEqual([]);
      });
    }
  });
}
