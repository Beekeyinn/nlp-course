// Prev/Next in real browser: keyboard, widths, axe, Important only, forced colours, motion, target size, inert.
// Links found by role + name; nav by aria-label only.
import { expect, test } from "@playwright/test";
import { axeViolations, openSubject, seedStorage, watchProblems } from "./helpers.js";

const NAV = 'nav[aria-label="Previous and next page"]';
const nav = (page) => page.getByRole("navigation", { name: "Previous and next page" });
// Accessible names are exactly "Previous: X" / "Next: X" (explicit aria-label in PageNav.jsx).
const prevLink = (page) => nav(page).getByRole("link", { name: /^Previous: / });
const nextLink = (page) => nav(page).getByRole("link", { name: /^Next: / });

// Put focus on the last focusable element in main that comes before the nav, so the next Tab lands on the nav.
async function focusBeforeNav(page) {
  await page.evaluate((navSel) => {
    const navEl = document.querySelector(navSel);
    const focusables = [...document.querySelectorAll("main a[href], main button, main input, main select, main textarea, main [tabindex]")]
      .filter((el) => el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]") && !el.closest(navSel));
    const before = focusables.filter((el) => navEl.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING);
    (before.at(-1) ?? document.querySelector("main h1"))?.focus();
  }, NAV);
}

// Press Tab until the target locator is the focused element. Bounded so a missing stop fails fast.
async function tabTo(page, locator, max = 6) {
  const target = await locator.elementHandle();
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach the target within ${max} presses`);
}

test.describe("keyboard and focus", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("Tab to Next, Enter opens it with focus on the h1, then Tab back to Previous", async ({ page }) => {
    const problems = watchProblems(page);
    await openSubject(page, "u1-1-1");
    await focusBeforeNav(page);
    await tabTo(page, prevLink(page));
    await tabTo(page, nextLink(page), 2);
    await page.keyboard.press("Enter");
    await expect(page.locator("main h1")).toBeFocused();
    await expect(page.locator("main h1")).toContainText("The NLP pipeline");

    await focusBeforeNav(page);
    await tabTo(page, prevLink(page));
    await page.keyboard.press("Enter");
    await expect(page.locator("main h1")).toBeFocused();
    await expect(page.locator("main h1")).toContainText("What NLP is");
    expect(problems).toEqual([]);
  });
});

test.describe("narrow width", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("no horizontal overflow at 320px on the focus page", async ({ page }) => {
    await page.goto("/#/focus-qkv");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    await expect(nav(page)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("Next stacks under Previous at the same x and is text-aligned to start", async ({ page }) => {
    await openSubject(page, "u1-1-1");
    const prev = await prevLink(page).boundingBox();
    const next = await nextLink(page).boundingBox();
    expect(prev).not.toBeNull();
    expect(next).not.toBeNull();
    expect(next.y).toBeGreaterThan(prev.y);
    expect(next.x).toBeCloseTo(prev.x, 0);
    expect(await nextLink(page).evaluate((el) => getComputedStyle(el).textAlign)).toBe("start");
  });
});

test.describe("wide width", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("the nav is no wider than its --w-content cap", async ({ page }) => {
    await openSubject(page, "u1-1-1");
    const box = await nav(page).boundingBox();
    const cap = await nav(page).evaluate((el) => parseFloat(getComputedStyle(el).maxWidth));
    expect(box).not.toBeNull();
    expect(Number.isFinite(cap)).toBe(true);
    expect(box.width).toBeLessThanOrEqual(cap + 0.5);
  });
});

for (const theme of ["light", "dark"]) {
  test(`axe finds no WCAG 2.2 AA violations in ${theme} theme`, async ({ page, context }) => {
    await seedStorage(context, { "nlp.theme": theme });
    await openSubject(page, "u1-2-1");
    await expect(nav(page)).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });
}

test("Important only skips hidden pages and keeps their hrefs", async ({ page, context }) => {
  await seedStorage(context, { "nlp.important": "important" });
  await openSubject(page, "u4-2-1");
  await expect(prevLink(page)).toHaveAttribute("href", "#/u4");
  await expect(nextLink(page)).toHaveAttribute("href", "#/u4-2-2");
});

test.describe("forced colours", () => {
  test.use({ forcedColors: "active" });

  test("both links render visible", async ({ page }) => {
    await openSubject(page, "u1-1-1");
    await expect(nav(page)).toBeVisible();
    await expect(prevLink(page)).toBeVisible();
    await expect(nextLink(page)).toBeVisible();
  });

  test("the link border is LinkText, not the author colour", async ({ page }) => {
    await openSubject(page, "u1-1-1");
    const forced = await nextLink(page).evaluate((el) => getComputedStyle(el).borderTopColor);
    // Probes with forced-color-adjust: none keep their authored value, so they give the two reference colours.
    const probes = await page.evaluate(() => {
      const probe = (css) => {
        const el = document.createElement("a");
        el.href = "#";
        el.setAttribute("style", `forced-color-adjust: none; border: 1px solid; ${css}`);
        document.body.append(el);
        const c = getComputedStyle(el).borderTopColor;
        el.remove();
        return c;
      };
      return { author: probe("border-color: var(--ink-muted);"), linkText: probe("border-color: LinkText;") };
    });
    expect(forced).toBe(probes.linkText);
    expect(forced).not.toBe(probes.author);
  });
});

test.describe("reduced motion", () => {
  test.use({ reducedMotion: "reduce" });
  test("both links render visible", async ({ page }) => {
    await openSubject(page, "u1-1-1");
    await expect(nav(page)).toBeVisible();
    await expect(prevLink(page)).toBeVisible();
    await expect(nextLink(page)).toBeVisible();
  });
});

test("each link is at least 44 CSS px tall", async ({ page }) => {
  await openSubject(page, "u1-1-1");
  for (const [name, link] of [["Previous", prevLink(page)], ["Next", nextLink(page)]]) {
    const box = await link.boundingBox();
    expect(box, name).not.toBeNull();
    expect(box.height, name).toBeGreaterThanOrEqual(44);
  }
});

test("the nav is not inside an inert region", async ({ page }) => {
  await openSubject(page, "u1-1-1");
  const inert = await nav(page).evaluate((el) => el.closest("[inert]") !== null);
  expect(inert).toBe(false);
});
