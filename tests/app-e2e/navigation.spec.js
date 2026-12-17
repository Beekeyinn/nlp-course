// Navigation and shell behaviour that only a real browser shows: deep links, history, 404,
// skip link, the mobile drawer, subject tabs, the unit reference line, reduced motion.
import { expect, test } from "@playwright/test";
import { openSubject, selectTab } from "./helpers.js";

const ID = "u2-3-2";
const activeTab = (page) => page.locator('main [role="tab"][aria-selected="true"]');
const bars = (page) => page.evaluate(() => document.querySelector(".topbar").offsetHeight + (document.querySelector(".subject-tabs")?.offsetHeight ?? 0));

// Section top sits just under the pinned bars: not hidden behind them, and inside the upper part of the viewport.
async function expectAtTop(page, id) {
  await expect
    .poll(async () => {
      const top = await page.evaluate((s) => document.getElementById(s)?.getBoundingClientRect().top ?? null, id); // null while loading
      const barHeight = await bars(page);
      return top !== null && top >= barHeight - 1 && top <= barHeight + 120;
    })
    .toBe(true);
}

test.describe("deep links and history", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("deep link to a section opens its tab, scrolls there and marks the tab", async ({ page }) => {
    await openSubject(page, ID, "check");
    await expectAtTop(page, "check");
    await expect(activeTab(page)).toHaveText("Understand");
    await expect(page.locator("#check")).toBeVisible();
  });

  test("back and forward restore the section and the subject", async ({ page }) => {
    await openSubject(page, ID, "check");
    await expectAtTop(page, "check");

    await page.goto(`/#/${ID}/theory`);
    await expectAtTop(page, "theory");
    await expect(activeTab(page)).toHaveText("Learn");

    await page.goBack();
    await expectAtTop(page, "check");
    await expect(activeTab(page)).toHaveText("Understand");

    await page.goForward();
    await expectAtTop(page, "theory");
    await expect(activeTab(page)).toHaveText("Learn");

    // Across subjects.
    await page.goto("/#/u1-1-1");
    await expect(page.locator(".subject-page #theory-h")).toBeVisible({ timeout: 30_000 });
    const first = await page.locator("main h1").textContent();
    await page.goBack();
    await expect(page.locator("main h1")).not.toHaveText(first ?? "");
    await page.goForward();
    await expect(page.locator("main h1")).toHaveText(first ?? "");
  });

  test("clicking a tab selects it, puts its first section in the URL, and the tab survives a reload", async ({ page }) => {
    await openSubject(page, ID);
    const exam = page.getByRole("tab", { name: "Exam" });
    await exam.click();
    await expect(activeTab(page)).toHaveText("Exam");
    await expect(exam).toBeFocused(); // focus stays on the tab, it does not jump into the section
    await expect(page.locator("#exam")).toBeVisible();
    await expect.poll(() => page.url()).toContain(`#/${ID}/exam`);
    await page.reload();
    await expectAtTop(page, "exam");
    await expect(activeTab(page)).toHaveText("Exam");
  });

  test("an unknown id shows the not-found page with a way home", async ({ page }) => {
    await page.goto("/#/nope");
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(/not found/i);
    await page.getByRole("link", { name: /overview/i }).click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText(/not found/i);
  });

  test("an unknown section falls back to the top of the subject page", async ({ page }) => {
    await page.goto(`/#/${ID}/nope`);
    await expect(page.locator(".subject-page #theory-h")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("alert")).toHaveCount(0);
    await expect(page.getByRole("tab").first()).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);
    await expect(activeTab(page)).toHaveText("Learn");
  });

  test("a subject missing from the migrated list shows the not-found page with a way onward", async ({ page }) => {
    // Every subject is migrated: serve the migrated list without u8-1-1 so the fallback path runs.
    await page.route("**/js/units/migrated.js*", async (route) => {
      const res = await route.fetch();
      await route.fulfill({ response: res, body: (await res.text()).replace(/"u8-1-1",\s*/, "") });
    });
    await page.goto("/#/u8-1-1");
    await expect(page.locator("main h1")).toHaveText("Page not found");
    await expect(page.locator("main a[href=\"#/\"]")).toBeVisible();
    await expect(page.locator("main a[href*=\"legacy\"]")).toHaveCount(0);
  });
});

test.describe("keyboard", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the skip link is the first tab stop and moves focus to main", async ({ page }) => {
    await page.goto("/#/u1-1-1");
    await expect(page.locator("main h1")).toHaveCount(1);
    await page.keyboard.press("Tab");
    const skip = page.locator(".skip-link");
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page.locator("main")).toBeFocused();
  });
});

test.describe("mobile drawer", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("opens, traps Tab, hides the background, and Escape returns focus to the opener", async ({ page }) => {
    await page.goto("/#/u1-1-1");
    await expect(page.locator("main h1")).toHaveCount(1);
    const opener = page.getByRole("button", { name: "Contents" });
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await opener.click();
    const dialog = page.getByRole("dialog", { name: "Contents" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("aria-modal", "true");

    // Focus moved in; the background is inert.
    await expect.poll(() => dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    for (const sel of ["main", ".topbar", ".site-footer"]) {
      expect(await page.locator(sel).evaluate((el) => el.inert), `${sel} inert`).toBe(true);
    }

    // Tab and Shift+Tab never leave the drawer.
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((d) => d.contains(document.activeElement)), `Tab ${i}`).toBe(true);
    }
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press("Shift+Tab");
      expect(await dialog.evaluate((d) => d.contains(document.activeElement)), `Shift+Tab ${i}`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(opener).toBeFocused();
    for (const sel of ["main", ".topbar", ".site-footer"]) {
      expect(await page.locator(sel).evaluate((el) => el.inert), `${sel} live again`).toBe(false);
    }
  });

  test("choosing a page closes the drawer and lands on that page's heading", async ({ page }) => {
    await page.goto("/#/u1-1-1");
    await expect(page.locator("main h1")).toHaveCount(1);
    await page.getByRole("button", { name: "Contents" }).click();
    const dialog = page.getByRole("dialog", { name: "Contents" });
    await dialog.getByRole("link", { name: "Unit overview" }).first().click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL(/#\/u\d$/);
    await expect(page.locator("main h1")).toBeFocused();
  });
});

test.describe("subject tabs", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("arrow keys and Home/End move focus only, Enter selects; only the selected tab is in the tab order", async ({ page }) => {
    await openSubject(page, ID);
    const learn = page.getByRole("tab", { name: "Learn" });
    const understand = page.getByRole("tab", { name: "Understand" });
    const exam = page.getByRole("tab", { name: "Exam" });
    await learn.focus();

    await page.keyboard.press("ArrowRight");
    await expect(understand).toBeFocused();
    await expect(activeTab(page)).toHaveText("Learn"); // focus alone does not select
    await expect(page.locator("#theory")).toBeVisible();
    await expect(page.locator("#check")).toHaveCount(0); // Understand is not visited yet
    await expect(understand).toHaveAttribute("tabindex", "0");
    await expect(learn).toHaveAttribute("tabindex", "-1");

    await page.keyboard.press("End");
    await expect(exam).toBeFocused();
    await expect(activeTab(page)).toHaveText("Learn");
    await page.keyboard.press("Home");
    await expect(learn).toBeFocused();
    await expect(learn).toHaveAttribute("tabindex", "0");

    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(activeTab(page)).toHaveText("Understand");
    await expect(understand).toBeFocused(); // selecting keeps focus on the tab
    await expect(page.locator("#check")).toBeVisible();
    await expect(page.locator("#theory")).toBeHidden();
  });

  test("section numbers follow the tab order: Learn 1-2, Understand 3-5, Exam 6-7", async ({ page }) => {
    await openSubject(page, ID);
    const shown = () => page.locator(".subject-panel:not([hidden]) .sec-no").allTextContents();
    await expect.poll(shown).toEqual(["1", "2"]);
    await selectTab(page, 1);
    await expect.poll(shown).toEqual(["3", "4", "5"]);
    await selectTab(page, 2);
    await expect.poll(shown).toEqual(["6", "7"]);
  });

  test("only the selected tab's sections show; a never-visited tab is not in the page yet", async ({ page }) => {
    await openSubject(page, ID);
    await expect(page.locator("#theory")).toBeVisible();
    await expect(page.locator("#check")).toHaveCount(0);
    await expect(page.locator(".jump-bar, .jump-tab")).toHaveCount(0);

    await page.getByRole("tab", { name: "Understand" }).click();
    await expect(page.locator("#check")).toBeVisible();
    await expect(page.locator("#theory")).toBeHidden(); // visited, so it stays in the page, hidden
  });

  test("answers given in Check survive a trip to Learn and back", async ({ page }) => {
    await openSubject(page, ID, "check");
    const group = page.getByRole("group", { name: "Question 1 of 5" });
    await group.getByRole("radio").nth(1).click();
    await group.getByRole("button", { name: "Check answer" }).click();
    await expect(page.locator(".check-verdict").first()).toBeVisible();

    await page.getByRole("tab", { name: "Learn" }).click();
    await page.getByRole("tab", { name: "Understand" }).click();
    await expect(page.locator(".check-verdict").first()).toBeVisible();
    await expect(page.getByRole("group", { name: "Question 1 of 5" }).getByRole("radio").nth(1)).toBeChecked();
  });
});

test.describe("unit overview", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the reference-file line follows the h1 directly", async ({ page }) => {
    await page.goto("/#/u1");
    const ref = page.locator("main h1 + .unit-ref");
    await expect(ref).toBeVisible({ timeout: 30_000 });
    await expect(ref).toContainText("Reference file");
    await expect(page.locator("main h1")).toHaveCount(1);
  });

  test("each topic heading is followed by its Reference line, at 320px too, with no sideways scroll", async ({ page }) => {
    await page.goto("/#/u4");
    const refs = page.locator("main .topic-ref");
    await expect(refs).toHaveCount(4, { timeout: 30_000 });
    const chip = refs.first().getByRole("list", { name: "Reference files" }).getByRole("listitem").first();
    await expect(chip).toContainText("PDF");
    await expect(chip).toContainText("Transformer_Lecture_20_Slides.pdf");
    await expect(chip).toContainText("pp. 3-4");
    await expect(page.locator("main .topic-ref a, main .topic-ref [tabindex]")).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 700 });
    for (let i = 0; i < 4; i++) {
      const box = await refs.nth(i).evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth }));
      expect(box.sw).toBeLessThanOrEqual(box.cw);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test.describe("reduced motion", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  const stepOf = (page) => page.locator(".seeit-count").textContent();

  async function toSeeIt(page) {
    await openSubject(page, ID, "see");
    await expect(page.locator(".seeit-count")).toHaveText(/Step 1 of \d+/);
  }

  // Play stays off with the reason shown, and nothing advances.
  async function expectPlayOff(page) {
    const play = page.getByRole("button", { name: "Play steps" });
    await expect(play).toHaveAttribute("aria-disabled", "true");
    const note = page.locator(".seeit-note");
    await expect(note).toBeVisible();
    await expect(note).toContainText("reduced motion");
    const noteId = await note.getAttribute("id");
    await expect(play).toHaveAttribute("aria-describedby", noteId);
    await expect(page.getByRole("combobox", { name: "Speed" })).toBeDisabled();
    await play.click({ force: true }); // aria-disabled: Playwright would wait forever
    await expect(page.getByRole("button", { name: "Play steps" })).toBeVisible();
    await page.waitForTimeout(2400); // longer than the Normal step time
    expect(await stepOf(page)).toMatch(/Step 1 of/);
  }

  test("OS preference turns Play off with a visible reason", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    await toSeeIt(page);
    await expectPlayOff(page);
    await context.close();
  });

  test("the site Motion switch turns Play off, and stops a running Play", async ({ page }) => {
    await toSeeIt(page);
    const play = page.getByRole("button", { name: "Play steps" });
    await expect(play).not.toHaveAttribute("aria-disabled", "true");
    await expect(page.locator(".seeit-note")).toHaveCount(0);

    await page.getByRole("combobox", { name: "Speed" }).selectOption({ label: "Fast" });
    await play.click();
    await expect(page.getByRole("button", { name: "Pause steps" })).toBeVisible();
    await expect.poll(() => stepOf(page)).toMatch(/Step 2 of/);

    const toggle = page.getByRole("button", { name: /Reduce motion/ });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    await expect(page.getByRole("button", { name: "Play steps" })).toBeVisible(); // playback stopped
    const held = await stepOf(page);
    await page.waitForTimeout(1600);
    expect(await stepOf(page)).toBe(held);
    await expect(page.getByRole("button", { name: "Play steps" })).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator(".seeit-note")).toBeVisible();
  });
});
