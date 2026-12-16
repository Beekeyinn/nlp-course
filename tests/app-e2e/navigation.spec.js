// Navigation and shell behaviour that only a real browser shows: deep links, history, 404,
// skip link, the mobile drawer, scroll-spy, the unit reference line, reduced motion.
import { expect, test } from "@playwright/test";
import { openSubject } from "./helpers.js";

const ID = "u2-3-2";
const activeTab = (page) => page.locator('.jump-tab[aria-current="true"]');
const bars = (page) => page.evaluate(() => document.querySelector(".topbar").offsetHeight + (document.querySelector(".jump-bar")?.offsetHeight ?? 0));

// Section top sits just under the pinned bars: inside the upper part of the viewport.
async function expectAtTop(page, id) {
  await expect
    .poll(async () => {
      const top = await page.evaluate((s) => document.getElementById(s)?.getBoundingClientRect().top ?? null, id); // null while loading
      return top !== null && top >= 0 && top <= (await bars(page)) + 120;
    })
    .toBe(true);
}

test.describe("deep links and history", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("deep link to a section scrolls there and marks its tab", async ({ page }) => {
    await openSubject(page, ID, "check");
    await expectAtTop(page, "check");
    await expect(activeTab(page)).toHaveText("Check");
    await expect(page.locator("#check")).toBeVisible();
  });

  test("back and forward restore the section and the subject", async ({ page }) => {
    await openSubject(page, ID, "check");
    await expectAtTop(page, "check");

    await page.goto(`/#/${ID}/theory`);
    await expectAtTop(page, "theory");
    await expect(activeTab(page)).toHaveText("Theory");

    await page.goBack();
    await expectAtTop(page, "check");
    await expect(activeTab(page)).toHaveText("Check");

    await page.goForward();
    await expectAtTop(page, "theory");
    await expect(activeTab(page)).toHaveText("Theory");

    // Across subjects.
    await page.goto("/#/u1-1-1");
    await expect(page.locator(".subject-page #theory-h")).toBeVisible({ timeout: 30_000 });
    const first = await page.locator("main h1").textContent();
    await page.goBack();
    await expect(page.locator("main h1")).not.toHaveText(first ?? "");
    await page.goForward();
    await expect(page.locator("main h1")).toHaveText(first ?? "");
  });

  test("clicking a jump tab moves to the section and keeps it on reload", async ({ page }) => {
    await openSubject(page, ID);
    await page.locator(".jump-tab", { hasText: "Exam" }).click();
    await expectAtTop(page, "exam");
    await expect(activeTab(page)).toHaveText("Exam");
    expect(page.url()).toContain(`#/${ID}/exam`);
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
    await expect(page.locator(".jump-tab").first()).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(50);
    await expect(activeTab(page)).toHaveText("Theory");
  });

  test("a valid page not yet on the new site shows a fallback with a way onward", async ({ page }) => {
    // u9-1-1 exists in the curriculum but has no migrated bind.
    await page.goto("/#/u9-1-1");
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(page.locator("main a[href*=\"legacy\"]")).toBeVisible();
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

test.describe("scroll-spy", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("the active tab follows the reading position down and back up", async ({ page }) => {
    await openSubject(page, ID);
    await expect(activeTab(page)).toHaveText("Theory");
    await page.mouse.move(640, 500);
    const seen = new Set();
    for (let i = 0; i < 80; i++) {
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(40);
      seen.add(await activeTab(page).textContent());
      if (await page.evaluate(() => window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2)) break;
    }
    await expect.poll(() => activeTab(page).textContent()).toBe("Practise");
    expect(seen.size, "passed through several sections").toBeGreaterThan(3);
    for (let i = 0; i < 120; i++) {
      await page.mouse.wheel(0, -800);
      if ((await page.evaluate(() => window.scrollY)) === 0) break;
    }
    await expect.poll(() => activeTab(page).textContent()).toBe("Theory");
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
