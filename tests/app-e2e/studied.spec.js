// Studied marks, sidebar keyboard model, reduced-motion note and Home overview in a real browser (R81 to R84).
import { expect, test } from "@playwright/test";
import { axeViolations, openSubject, seedStorage, watchProblems } from "./helpers.js";

const ID = "u4-2-3"; // Multi-head attention: migrated and on the Important list
const OLD_PROGRESS = { "nlp.progress": JSON.stringify({ "u4-2-4": true, "u1-1-1": true, "u9-1-1": true }), "nlp.progress.v": "2", "nlp.last": "u4-2-4" };
const NOTE = "Reduced: every figure shows each step at once. Use Back and Next to move through it.";

const nav = (page) => page.getByRole("navigation", { name: "Contents" });
const count = (page) => page.locator(".nav-progress");
const overflow = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth);

// Tab until focus is inside the tree; returns how many tab presses it took (bounded).
async function tabIntoTree(page) {
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => Boolean(document.activeElement?.closest('nav[aria-label="Contents"]')))) return i + 1;
  }
  throw new Error("never reached the tree");
}

test.describe("studied checkbox", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("marks, shows feedback, persists across reload, and marks the sidebar", async ({ page }) => {
    const problems = watchProblems(page);
    await openSubject(page, ID);
    const box = page.getByRole("checkbox", { name: "Mark this subject as studied" });
    await box.scrollIntoViewIfNeeded();
    await expect(box).not.toBeChecked();
    await expect(count(page)).toHaveText("0 of 94 subjects studied");

    await box.check();
    await expect(page.locator(".studied-note")).toHaveText("Marked as studied");
    await expect(page.locator(".studied-note")).toHaveAttribute("aria-live", "polite");
    const link = nav(page).getByRole("link", { name: /Multi-head attention/ });
    await expect(link).toHaveAccessibleName(/, studied$/);
    await expect(link.locator(".nav-done")).toBeVisible();
    await expect(count(page)).toHaveText("1 of 94 subjects studied");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("nlp.progress")))).toEqual({ [ID]: true });
    expect(await page.evaluate(() => localStorage.getItem("nlp.progress.v"))).toBe("2");

    await page.reload();
    await expect(page.getByRole("checkbox", { name: "Mark this subject as studied" })).toBeChecked({ timeout: 30_000 });
    await expect(count(page)).toHaveText("1 of 94 subjects studied");

    await page.getByRole("checkbox", { name: "Mark this subject as studied" }).uncheck();
    await expect(page.locator(".studied-note")).toHaveText("Unmarked");
    await expect(link).not.toHaveAccessibleName(/studied/);
    await expect(count(page)).toHaveText("0 of 94 subjects studied");
    expect(await axeViolations(page), "axe").toEqual([]);
    expect(problems).toEqual([]);
  });

  test("the keyboard marks it: focus the box and press Space", async ({ page }) => {
    await openSubject(page, ID);
    const box = page.getByRole("checkbox", { name: "Mark this subject as studied" });
    await box.focus();
    await page.keyboard.press("Space");
    await expect(box).toBeChecked();
    await expect(box).toBeFocused();
  });

  test("the old site's marks carry over: checked box, sidebar mark, counts, Continue link", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await seedStorage(context, OLD_PROGRESS);
    const page = await context.newPage();
    await openSubject(page, "u4-2-4");
    await expect(page.getByRole("checkbox", { name: "Mark this subject as studied" })).toBeChecked();
    await expect(count(page)).toHaveText("3 of 94 subjects studied");
    await expect(nav(page).getByRole("link", { name: /^4\.2\.4 .+, studied$/ })).toBeVisible();
    await context.close();
  });

  test("another tab's change shows up live (storage event)", async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    await openSubject(a, ID);
    await openSubject(b, ID);
    await expect(count(b)).toHaveText("0 of 94 subjects studied");
    await a.getByRole("checkbox", { name: "Mark this subject as studied" }).check();
    await expect(count(b)).toHaveText("1 of 94 subjects studied");
    await expect(b.getByRole("checkbox", { name: "Mark this subject as studied" })).toBeChecked();
    await expect(nav(b).getByRole("link", { name: /Multi-head attention/ })).toHaveAccessibleName(/, studied$/);
  });
});

test.describe("sidebar keyboard model", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("one tab stop, arrows, Home and End, Left and Right", async ({ page }) => {
    await openSubject(page, ID);
    await page.locator("body").click({ position: { x: 1, y: 1 } }).catch(() => {});
    await page.evaluate(() => document.activeElement?.blur());
    await tabIntoTree(page);
    const current = nav(page).getByRole("link", { name: /Multi-head attention/ });
    await expect(current).toBeFocused();
    // One stop: the next Tab leaves the tree.
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => Boolean(document.activeElement?.closest('nav[aria-label="Contents"]')))).toBe(false);
    await page.keyboard.press("Shift+Tab");
    await expect(current).toBeFocused();

    await page.keyboard.press("ArrowLeft"); // to the topic
    expect(await page.evaluate(() => document.activeElement.getAttribute("aria-expanded"))).toBe("true");
    await page.keyboard.press("ArrowLeft"); // collapse it
    expect(await page.evaluate(() => document.activeElement.getAttribute("aria-expanded"))).toBe("false");
    await expect(current).toHaveCount(0);
    await page.keyboard.press("ArrowRight"); // open again
    await expect(nav(page).getByRole("link", { name: /Multi-head attention/ })).toBeVisible();
    await page.keyboard.press("ArrowRight"); // into the first subject
    expect(await page.evaluate(() => document.activeElement.tagName)).toBe("A");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("End");
    expect(await page.evaluate(() => document.activeElement.textContent)).toBe("Exam focus"); // the closing link
    await page.keyboard.press("Home");
    expect(await page.evaluate(() => document.activeElement.textContent)).toMatch(/Foundations of NLP/);
    expect(await page.evaluate(() => document.querySelectorAll('nav[aria-label="Contents"] [data-nav-key][tabindex="0"]').length)).toBe(1);
  });

  test("Enter on a link goes there, Space on a group toggles it", async ({ page }) => {
    await openSubject(page, ID);
    await page.evaluate(() => document.activeElement?.blur());
    await tabIntoTree(page);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#\/u4-2-4$/);
    await expect(page.locator(".subject-page h1")).toBeFocused(); // hand-over done: no later focus steal
    const first = nav(page).getByRole("button").first(); // the page change moved focus to the h1: go back to the tree
    await first.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Home");
    await expect(first).toBeFocused();
    const was = await first.getAttribute("aria-expanded");
    await page.keyboard.press("Space");
    await expect(first).toHaveAttribute("aria-expanded", was === "true" ? "false" : "true");
  });
});

test.describe("drawer", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("Tab visits Close, the tree once, then the Important only switch; arrows work; Escape returns focus to Contents", async ({ page }) => {
    await page.goto(`/#/${ID}`);
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    const opener = page.getByRole("button", { name: "Contents" });
    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Contents" });
    const close = page.getByRole("button", { name: "Close contents" });
    const important = dialog.getByRole("button", { name: "Important only" });
    await expect(close).toBeFocused();
    await page.keyboard.press("Tab"); // the tree: second stop (DOM order: Close, tree, switch)
    await expect(dialog.getByRole("link", { name: /Multi-head attention/ })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Tab"); // the switch: third and last stop
    await expect(important).toBeFocused();
    await page.keyboard.press("Tab"); // last stop: wraps to Close
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab"); // wraps back to the last stop: the switch
    await expect(important).toBeFocused();
    await page.keyboard.press("Shift+Tab"); // back to the tree
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(opener).toBeFocused();
  });
});

test.describe("reduced-motion note", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the switch shows the note beside it, only while reduced", async ({ page }) => {
    await page.goto("/#/");
    await expect(page.locator("main h1")).toHaveCount(1);
    const toggle = page.getByRole("button", { name: "Reduce motion" });
    await expect(page.getByText(NOTE)).toHaveCount(0);
    await toggle.click();
    await expect(page.getByText(NOTE)).toBeVisible();
    await expect(toggle).toHaveAccessibleDescription(NOTE);
    await toggle.click();
    await expect(page.getByText(NOTE)).toHaveCount(0);
  });

  test("the OS setting makes the switch read on, locked, with the note", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto("/#/");
    await expect(page.locator("main h1")).toHaveCount(1);
    const toggle = page.getByRole("button", { name: "Reduce motion" });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(toggle).toHaveAttribute("aria-disabled", "true");
    await expect(toggle).toHaveText("Reduce motion: on");
    await expect(page.getByText(NOTE)).toBeVisible();
    await toggle.click({ force: true }); // aria-disabled: Playwright would wait forever
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(await axeViolations(page), "axe").toEqual([]);
    await context.close();
  });
});

const VARIANTS = [
  { name: "320 dark", width: 320, height: 700, theme: "dark" },
  { name: "375 dark", width: 375, height: 800, theme: "dark" },
  { name: "1280 dark", width: 1280, height: 800, theme: "dark" },
  { name: "1280 light", width: 1280, height: 800, theme: "light" },
  { name: "320 light", width: 320, height: 700, theme: "light" },
];

for (const v of VARIANTS) {
  test.describe(`home ${v.name}`, () => {
    test.use({ viewport: { width: v.width, height: v.height } });

    for (const [label, extra] of [
      ["fresh", {}],
      ["with marks, last page and reduced note", { ...OLD_PROGRESS, "nlp.motion": "reduced" }],
    ]) {
      test(label, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width: v.width, height: v.height } });
        await seedStorage(context, { "nlp.theme": v.theme, ...extra });
        const page = await context.newPage();
        const problems = watchProblems(page);
        await page.goto("/#/");
        await expect(page.getByRole("heading", { level: 1, name: "AIAC 536 NLP Study" })).toBeVisible();
        await expect(page.locator("html")).toHaveAttribute("data-theme", v.theme);
        await expect(page.locator("h1")).toHaveCount(1);
        await expect(page.locator(".home-card")).toHaveCount(9);
        await expect(page.getByText("Built", { exact: true })).toHaveCount(9); // every unit is migrated
        if (extra["nlp.progress"]) {
          await expect(page.locator("main").getByText("3 of 94 subjects studied")).toBeVisible();
          await expect(page.getByRole("link", { name: /Continue where you left off: 4\.2\.4/ })).toBeVisible();
          await expect(page.getByText(NOTE)).toBeVisible();
        }
        expect(await overflow(page), "page scrolls sideways").toBe(true);
        expect(await axeViolations(page), "axe").toEqual([]);
        expect(problems, "console / page errors").toEqual([]);
        await context.close();
      });
    }
  });
}

test("home links lead on: a unit card, the Exam focus entry and Continue", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await seedStorage(context, OLD_PROGRESS);
  const page = await context.newPage();
  await page.goto("/#/");
  await page.getByRole("link", { name: /Continue where you left off/ }).click();
  await expect(page).toHaveURL(/#\/u4-2-4$/);
  await page.goto("/#/");
  await page.getByRole("link", { name: /^Unit 9:/ }).click();
  await expect(page).toHaveURL(/#\/u9$/);
  await expect(page.locator("main h1")).toHaveCount(1);
  await page.goto("/#/");
  await expect(page.getByRole("link", { name: /Exam focus/ }).first()).toHaveAttribute("href", "#/focus");
  await context.close();
});
