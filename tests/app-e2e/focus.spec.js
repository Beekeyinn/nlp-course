// Exam focus pages in a real browser: overview, groups, every topic page and the papers, at 320, 375 and 1280 (dark) and 1280 (light).
// One h1, clean console, zero axe violations, no sideways overflow, no leaked values. Plus the paper flow: start, pause, finish, mark, retake.
import { expect, test } from "@playwright/test";
import { pages, unitById } from "../../js/curriculum.js";
import { axeViolations, seedStorage, watchProblems } from "./helpers.js";

const VARIANTS = [
  { name: "320 dark", width: 320, height: 700, theme: "dark" },
  { name: "375 dark", width: 375, height: 800, theme: "dark" },
  { name: "1280 dark", width: 1280, height: 800, theme: "dark" },
  { name: "1280 light", width: 1280, height: 800, theme: "light" },
];

// Every focus route: the section, its group pages and papers list (topics), and each topic and paper page.
const IDS = [...new Set(["focus", "focus-mock", ...unitById.focus.topicIds.filter((t) => t !== "focus-start"), ...pages.filter((p) => p.unitId === "focus").map((p) => p.id)])];

// Settled page: one h1, the lazy chunk's Loading status gone, some body drawn (a section heading, or the papers list: its page has no h2).
async function openFocus(page, id) {
  await page.goto(`/#/${id}`);
  await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator('main [role="status"]:has-text("Loading")')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator("main h2, main .fo-papers").first()).toBeVisible({ timeout: 30_000 });
  await page.waitForLoadState("networkidle").catch(() => {});
}

const leaks = (page) =>
  page.evaluate(() => {
    const bad = /\[object \w+\]|^\s*(NaN|undefined|null)\s*$|[=:([]\s*(NaN|undefined)\s*($|[,)\]%])|\d\s*NaN\b|\bNaN\s*\d/;
    const out = [];
    const walk = document.createTreeWalker(document.querySelector("main"), NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) if (bad.test(n.nodeValue)) out.push(n.nodeValue.trim().slice(0, 80));
    return out;
  });

const overflow = (page) => page.evaluate(() => ({ sw: document.scrollingElement.scrollWidth, iw: window.innerWidth }));

test.describe.configure({ mode: "parallel" });

for (const v of VARIANTS) {
  test.describe(`focus ${v.name}`, () => {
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

    for (const id of IDS) {
      test(id, async () => {
        test.setTimeout(90_000);
        await page.goto("about:blank");
        const problems = watchProblems(page);
        await openFocus(page, id);

        await expect(page.locator("html")).toHaveAttribute("data-theme", v.theme);
        await expect(page.locator("h1")).toHaveCount(1);
        for (const el of await page.locator('[role="alert"]').all()) expect((await el.textContent())?.trim(), "empty role=alert").not.toBe("");
        await expect(page.locator(".math-error")).toHaveCount(0);
        expect(await leaks(page), "NaN / undefined / [object] in text").toEqual([]);
        const o = await overflow(page);
        expect(o.sw, "page scrolls sideways").toBeLessThanOrEqual(o.iw);
        expect(await axeViolations(page), "axe").toEqual([]);

        // Every reveal open: the answers, the live values, the scheme and the mistakes must pass the same checks.
        await page.evaluate(() => document.querySelectorAll("main details").forEach((d) => (d.open = true)));
        expect(await leaks(page), "NaN / undefined / [object] in opened text").toEqual([]);
        const o2 = await overflow(page);
        expect(o2.sw, "page scrolls sideways with reveals open").toBeLessThanOrEqual(o2.iw);
        expect(await axeViolations(page), "axe with reveals open").toEqual([]);
        expect(problems, "console / page errors").toEqual([]);
      });
    }
  });
}

test.describe("focus: navigation and paper flow", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the sidebar has an Exam focus link that opens the overview", async ({ page }) => {
    await page.goto("/#/u1-1-1");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    await page.getByRole("navigation", { name: "Contents" }).getByRole("link", { name: "Exam focus" }).click();
    await expect(page.locator("main h1")).toHaveText("Exam focus: what to prepare");
    await expect(page.locator("main h1")).toBeFocused();
  });

  test("the Exam focus link is current on every focus page", async ({ page }) => {
    for (const id of ["focus", "focus-qkv", "focus-fg-u4", "focus-papers", "focus-paper-1", "focus-mock"]) {
      await openFocus(page, id);
      await expect(page.getByRole("navigation", { name: "Contents" }).getByRole("link", { name: "Exam focus" }), id).toHaveAttribute("aria-current", "page");
    }
    await page.goto("/#/u1-1-1");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    await expect(page.getByRole("navigation", { name: "Contents" }).getByRole("link", { name: "Exam focus" })).not.toHaveAttribute("aria-current");
  });

  test("a skill tick survives a reload", async ({ page }) => {
    await openFocus(page, "focus");
    // The checklist sits in a closed disclosure: open the first one, as a student would.
    await page.locator("details.fo-skillbox > summary").first().click();
    await page.getByRole("checkbox").first().check();
    await page.reload();
    await openFocus(page, "focus");
    await page.locator("details.fo-skillbox > summary").first().click();
    await expect(page.getByRole("checkbox").first()).toBeChecked();
  });

  test("a topic page opens, a model answer stays closed until asked, and a numeric part checks", async ({ page }) => {
    await openFocus(page, "focus-qkv");
    const key = page.locator("details.exam-key", { hasText: "Show the model answer to part (a)" }).first();
    await expect(key).not.toHaveAttribute("open", "");
    await key.locator("summary").click();
    await expect(key).toHaveAttribute("open", "");
    await expect(page.locator(".checker").first()).toBeVisible();
  });

  test("paper: start, pause locks answers, finish asks, review marks, retake clears", async ({ page }) => {
    test.setTimeout(90_000);
    const problems = watchProblems(page);
    await openFocus(page, "focus-paper-1");
    await expect(page.getByText("Model answer")).toHaveCount(0); // nothing readable before the start
    await page.getByRole("button", { name: "Start the paper" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Paper in progress" })).toBeFocused();
    const box = page.getByRole("textbox", { name: /Your answer to question 1, part \(a\)/ });
    await box.fill("My answer");
    await page.getByRole("button", { name: "Pause timer" }).click();
    await expect(box).toBeDisabled();
    await page.getByRole("button", { name: "Resume timer" }).click();
    await expect(box).toBeEnabled();
    expect(await axeViolations(page), "axe in the exam phase").toEqual([]);

    await page.getByRole("button", { name: "Finish and review" }).click();
    const dialog = page.getByRole("dialog", { name: "Finish the paper?" });
    await expect(dialog.getByRole("button", { name: "Keep writing" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: "Finish and review" }).click();
    await dialog.getByRole("button", { name: "Finish and review" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Review and mark yourself" })).toBeFocused();
    expect(await axeViolations(page), "axe in the review phase").toEqual([]);

    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Review and mark yourself" })).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: "Retake this paper" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Retake paper" }).click();
    await expect(page.getByRole("button", { name: "Start the paper" })).toBeVisible();
    expect(problems, "console / page errors").toEqual([]);
  });
});
