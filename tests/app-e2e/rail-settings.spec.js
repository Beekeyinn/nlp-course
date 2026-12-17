// Rail Settings card in a real browser: timing, Tab and Escape, clipping, short screen, targets, axe, forced colours, toggles.
// Expected names and announcements come from js/curriculum.js and js/importance.js, never typed.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { topicById } from "../../js/curriculum.js";
import { isImportantTopic } from "../../js/importance.js";
import { axeViolations, openSubject, seedStorage, watchProblems } from "./helpers.js";

const SUBJECT = "u4-2-3"; // unit 4 holds important topics
const SHORT_UNIT = "/#/u9"; // many units: the rail overflows at 400px high
const TOL = 1; // px slack for sub-pixel layout
const MIN_TAP = 44; // project tap target (--tap: 2.75rem)
const IMPORTANT_TEXT = `Contents and unit pages now show important topics only (${Object.keys(topicById).filter(isImportantTopic).length} topics)`;
const ALL_TEXT = "Contents and unit pages now show all topics";

const settings = (page) => page.locator(".rail-wrap").getByRole("button", { name: "Settings", exact: true });
const card = (page) => page.locator(".rail-wrap .rail-card");
const group = (page) => page.locator(".rail-wrap").getByRole("group", { name: "Settings", exact: true });
const tool = (page, name) => card(page).getByRole("button", { name, exact: true });
const topbar = (page, name) => page.locator(".topbar").getByRole("button", { name, exact: true });
const live = (page) => page.locator('div[role="status"].sr-only');
const railNav = (page, important) => page.getByRole("navigation", { name: important ? "Units, important only" : "Units", exact: true });
const box = (loc) => loc.boundingBox();
const center = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 });

// Pin the card with a click unless it is already open.
async function openCard(page) {
  if ((await card(page).count()) === 0) await settings(page).click();
  await expect(card(page)).toBeVisible();
}

// Name of the focused element and whether it sits inside the rail.
const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return {
      name: el.getAttribute("aria-label") ?? el.textContent.trim().slice(0, 30),
      tag: el.tagName,
      inRail: !!el.closest(".rail-wrap"),
      isSettings: el.classList.contains("rail-settings-btn"),
    };
  });

// Tab from the Contents button until Settings has focus (bounded).
async function tabToSettings(page) {
  await page.getByRole("button", { name: "Contents", exact: true }).focus();
  for (let i = 0; i < 60; i++) {
    if ((await focused(page)).isSettings) return;
    await page.keyboard.press("Tab");
  }
  throw new Error("Settings never received focus");
}

// Snapshot of what a toggle changes: the document attribute, storage and the announced text.
const snap = (page, key) =>
  page.evaluate(
    (k) => ({
      attr: { theme: document.documentElement.dataset.theme ?? null, motion: document.documentElement.dataset.motion ?? null }[k],
      stored: localStorage.getItem({ theme: "nlp.theme", motion: "nlp.motion" }[k]),
      status: document.querySelector('div[role="status"].sr-only')?.textContent ?? "",
    }),
    key,
  );

test.describe("rail settings card at 1280x800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("hover opens after about 120ms; moving onto the card keeps it open; leaving closes", async ({ page }) => {
    const problems = watchProblems(page);
    await openSubject(page, SUBJECT);
    await expect(card(page)).toHaveCount(0);
    await page.evaluate(() => {
      window.__seen = {};
      new MutationObserver(() => {
        const has = !!document.querySelector(".rail-wrap .rail-card");
        if (has && window.__seen.open === undefined) window.__seen.open = performance.now();
        if (!has && window.__seen.open !== undefined && window.__seen.gone === undefined) window.__seen.gone = performance.now();
      }).observe(document.body, { childList: true, subtree: true });
    });
    await page.mouse.move(600, 400);
    const btn = await box(settings(page));
    await page.evaluate(() => (window.__t0 = performance.now()));
    await page.mouse.move(center(btn).x, center(btn).y);
    await expect(card(page)).toBeVisible();
    const opened = await page.evaluate(() => window.__seen.open - window.__t0);
    console.log(`[rail-settings 1280x800] hover open after ${opened.toFixed(0)}ms (spec 120ms)`);
    expect(opened).toBeGreaterThanOrEqual(100);
    expect(opened).toBeLessThan(400);

    const reduce = await box(tool(page, "Reduce motion"));
    await page.mouse.move(center(reduce).x, center(reduce).y, { steps: 8 });
    await page.waitForTimeout(400); // well past the 250ms close delay
    await expect(card(page)).toBeVisible();

    await page.evaluate(() => (window.__t1 = performance.now()));
    await page.mouse.move(600, 400, { steps: 4 });
    await expect(card(page)).toHaveCount(0);
    const closed = await page.evaluate(() => window.__seen.gone - window.__t1);
    console.log(`[rail-settings 1280x800] leave close after ${closed.toFixed(0)}ms (spec 250ms)`);
    expect(closed).toBeGreaterThanOrEqual(200);
    expect(closed).toBeLessThan(700);
    expect(problems).toEqual([]);
  });

  test("keyboard: Tab to Settings does not open the card; Enter opens it; Tab through three toggles and out; no trap", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await tabToSettings(page);
    await expect(card(page)).toHaveCount(0); // focus alone never opens the card
    await expect(settings(page)).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await expect(card(page)).toBeVisible();
    await expect(settings(page)).toHaveAttribute("aria-expanded", "true");
    const seen = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Tab");
      seen.push(await focused(page));
    }
    expect(seen.map((f) => f.name)).toEqual(["Reduce motion", "Switch to light theme", "Important only"]);
    expect(seen.every((f) => f.inRail && f.tag === "BUTTON")).toBe(true);
    await page.keyboard.press("Tab");
    const out = await focused(page);
    expect(out.inRail, `focus after the card: ${JSON.stringify(out)}`).toBe(false);
    await expect(card(page)).toHaveCount(0);
    // No trap: focus keeps moving through the page, and the closed card never reopens on the way.
    const stops = new Set();
    for (let i = 0; i < 15; i++) {
      await page.keyboard.press("Tab");
      stops.add((await focused(page)).name);
      expect(await card(page).count()).toBe(0);
    }
    expect(stops.size, "distinct focus stops in 15 Tabs").toBeGreaterThanOrEqual(5);
  });

  test("keyboard: Shift+Tab reverses the order: three toggles, Settings (card still open), then the last unit link", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await tabToSettings(page);
    await page.keyboard.press("Enter"); // open first: the card has to be open to Tab into it
    for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
    const back = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press("Shift+Tab");
      back.push(await focused(page));
    }
    expect(back.map((f) => f.name)).toEqual(["Switch to light theme", "Reduce motion", "Settings"]);
    expect(back[2].isSettings).toBe(true);
    await expect(card(page)).toBeVisible(); // Shift+Tab from the first tool lands on Settings with the card still open
    await page.keyboard.press("Shift+Tab");
    const above = await page.evaluate(() => {
      const el = document.activeElement;
      return { tag: el.tagName, inUnitRail: !!el.closest(".unit-rail") };
    });
    expect(above).toEqual({ tag: "A", inUnitRail: true });
    await expect(card(page)).toHaveCount(0);
  });

  test("Escape from a card button closes the card, returns focus to Settings, and it stays shut", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await tabToSettings(page);
    await page.keyboard.press("Enter"); // open (and pin) first
    await page.keyboard.press("Tab");
    expect((await focused(page)).name).toBe("Reduce motion");
    await page.keyboard.press("Escape");
    await expect(card(page)).toHaveCount(0);
    expect((await focused(page)).isSettings).toBe(true);
    await expect(settings(page)).toHaveAttribute("aria-expanded", "false");
    await page.waitForTimeout(400);
    await expect(card(page)).toHaveCount(0);
  });

  test("click pins open and a second click closes; an outside press closes a pinned card", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await settings(page).click();
    await expect(card(page)).toBeVisible();
    await settings(page).click();
    await expect(card(page)).toHaveCount(0);
    await settings(page).click();
    await expect(card(page)).toBeVisible();
    await page.locator("main h1").click();
    await expect(card(page)).toHaveCount(0);
  });

  test("the card is fully inside the viewport, beside the rail, and not clipped", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await openCard(page);
    const vp = page.viewportSize();
    const c = await box(card(page));
    const rw = await box(page.locator(".rail-wrap"));
    console.log(`[rail-settings 1280x800] card ${JSON.stringify(c)} rail ${JSON.stringify(rw)}`);
    expect(c.x).toBeGreaterThanOrEqual(-TOL);
    expect(c.y).toBeGreaterThanOrEqual(-TOL);
    expect(c.x + c.width).toBeLessThanOrEqual(vp.width + TOL);
    expect(c.y + c.height).toBeLessThanOrEqual(vp.height + TOL);
    expect(c.x).toBeGreaterThanOrEqual(rw.x + rw.width - TOL); // starts at the rail's right edge
    const hit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return !!el?.closest(".rail-card");
    }, center(c));
    expect(hit, "element at the card centre is inside the card (not covered or clipped)").toBe(true);
    // Every tool is hit-testable: its own centre is the button or a child of it.
    for (const name of ["Reduce motion", "Switch to light theme", "Important only"]) {
      const b = center(await box(tool(page, name)));
      const ok = await page.evaluate(({ x, y, n }) => {
        const el = document.elementFromPoint(x, y);
        return el?.closest("button")?.getAttribute("aria-label") === n;
      }, { ...b, n: name });
      expect(ok, `hit test on ${name}`).toBe(true);
    }
  });

  test("tap targets: Settings and each toggle are at least 44px square", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await openCard(page);
    const sizes = {};
    for (const [label, loc] of [
      ["Settings", settings(page)],
      ["Reduce motion", tool(page, "Reduce motion")],
      ["Switch to light theme", tool(page, "Switch to light theme")],
      ["Important only", tool(page, "Important only")],
    ]) {
      const b = await box(loc);
      sizes[label] = `${b.width.toFixed(1)}x${b.height.toFixed(1)}`;
      expect(b.width, `${label} width`).toBeGreaterThanOrEqual(MIN_TAP - TOL);
      expect(b.height, `${label} height`).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    }
    console.log(`[rail-settings 1280x800] tap sizes ${JSON.stringify(sizes)}`);
  });

  test("the three toggles act like the top bar: theme and motion match, Important only sets the mode and renames the rail", async ({ page }) => {
    const problems = watchProblems(page);
    await openSubject(page, SUBJECT);

    // Theme: top bar first as the reference, then the rail, each from dark back to dark.
    await topbar(page, "Switch to light theme").click();
    const topTheme = await snap(page, "theme");
    await topbar(page, "Switch to dark theme").click();
    await openCard(page);
    await tool(page, "Switch to light theme").click();
    expect(await snap(page, "theme")).toEqual(topTheme);
    expect(topTheme).toEqual({ attr: "light", stored: "light", status: "Light theme on" });
    await tool(page, "Switch to dark theme").click();
    expect(await snap(page, "theme")).toEqual({ attr: "dark", stored: "dark", status: "Dark theme on" });

    // Motion: the same pair. Restored to full after each run.
    await topbar(page, "Reduce motion").click();
    const topMotion = await snap(page, "motion");
    await topbar(page, "Reduce motion").click();
    await openCard(page);
    await tool(page, "Reduce motion").click();
    expect(await snap(page, "motion")).toEqual(topMotion);
    expect(topMotion).toEqual({ attr: "reduced", stored: "reduced", status: "Motion reduced" });
    await tool(page, "Reduce motion").click();
    expect(await snap(page, "motion")).toEqual({ attr: null, stored: "full", status: "Motion on" });
    expect(await tool(page, "Reduce motion").getAttribute("aria-pressed")).toBe("false");

    // Important only: no top bar twin (the sidebar switch is hidden in rail mode); same setter text.
    await openCard(page);
    await tool(page, "Important only").click();
    await expect(tool(page, "Important only")).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("nlp.important"))).toBe("important");
    await expect(live(page)).toHaveText(IMPORTANT_TEXT);
    await expect(railNav(page, true)).toBeVisible();
    await expect(page.locator(".unit-rail .rail-mode")).toHaveAccessibleName("Show all units, turn off Important only");
    await tool(page, "Important only").click();
    expect(await page.evaluate(() => localStorage.getItem("nlp.important"))).toBe("full");
    await expect(live(page)).toHaveText(ALL_TEXT);
    await expect(railNav(page, false)).toBeVisible();
    expect(problems).toEqual([]);
  });
});

test.describe("rail settings card: axe", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  for (const theme of ["dark", "light"]) {
    for (const state of ["closed", "open"]) {
      test(`axe finds nothing: ${theme} theme, card ${state}`, async ({ page, context }) => {
        await seedStorage(context, { "nlp.theme": theme });
        await openSubject(page, SUBJECT);
        if (state === "open") await openCard(page);
        else await expect(card(page)).toHaveCount(0);
        expect(await axeViolations(page), "axe").toEqual([]);
      });
    }
  }
});

test.describe("rail settings card: forced colours and reduced motion", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("forced colours: the card keeps a visible border; reduced motion locks the motion toggle on", async ({ page }) => {
    const problems = watchProblems(page);
    await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
    await openSubject(page, SUBJECT);
    await openCard(page);
    const style = await page.evaluate(() => {
      const c = getComputedStyle(document.querySelector(".rail-wrap .rail-card"));
      const t = getComputedStyle(document.querySelector(".rail-wrap .rail-tool"));
      return {
        forced: matchMedia("(forced-colors: active)").matches,
        reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
        cardBorder: { width: c.borderTopWidth, style: c.borderTopStyle, color: c.borderTopColor },
        toolBorder: { width: t.borderTopWidth, style: t.borderTopStyle },
      };
    });
    console.log(`[rail-settings forced] ${JSON.stringify(style)}`);
    expect(style.forced).toBe(true);
    expect(style.reduce).toBe(true);
    expect(style.cardBorder.style).toBe("solid");
    expect(parseFloat(style.cardBorder.width)).toBeGreaterThanOrEqual(1);
    expect(style.toolBorder.style).toBe("solid");
    expect(parseFloat(style.toolBorder.width)).toBeGreaterThanOrEqual(2);
    await expect(tool(page, "Reduce motion")).toHaveAttribute("aria-disabled", "true");
    await expect(page.locator(".rail-wrap .rail-card")).toBeVisible();
    expect(problems).toEqual([]);
  });
});

test.describe("rail settings card on a short screen", () => {
  test.use({ viewport: { width: 1280, height: 400 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("units scroll inside the rail; Settings footer stays on screen; current unit between Expand and footer; no sideways scroll; page does not scroll", async ({ page }) => {
    await page.goto(SHORT_UNIT);
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    const nav = page.locator(".unit-rail");
    await expect(nav).toBeVisible();
    const m = await page.evaluate(() => {
      const nav = document.querySelector(".unit-rail");
      return {
        overflows: nav.scrollHeight > nav.clientHeight,
        scrollTop: nav.scrollTop,
        scrollY: window.scrollY,
        innerH: window.innerHeight,
        innerW: window.innerWidth,
        docW: document.scrollingElement.scrollWidth,
      };
    });
    const navB = await box(nav);
    const expB = await box(page.locator(".rail-expand"));
    const curB = await box(page.locator(".unit-rail [aria-current]"));
    const footB = await box(page.locator(".rail-settings"));
    const setB = await box(settings(page));
    console.log(
      `[rail-settings 1280x400] nav=${navB.y.toFixed(0)}..${(navB.y + navB.height).toFixed(0)} expand=${expB.y.toFixed(0)}..${(expB.y + expB.height).toFixed(0)} current=${curB.y.toFixed(0)}..${(curB.y + curB.height).toFixed(0)} footer=${footB.y.toFixed(0)}..${(footB.y + footB.height).toFixed(0)} scrollTop=${m.scrollTop} scrollY=${m.scrollY} docW=${m.docW} innerW=${m.innerW} innerH=${m.innerH}`,
    );
    expect(m.overflows, "premise: unit list overflows at 400px high").toBe(true);
    expect(m.scrollTop).toBeGreaterThan(0);
    expect(footB.y + footB.height, "footer bottom inside viewport").toBeLessThanOrEqual(m.innerH + TOL);
    expect(footB.y, "footer top inside viewport").toBeGreaterThanOrEqual(0);
    expect(navB.y + navB.height, "unit list ends at or above the footer").toBeLessThanOrEqual(footB.y + TOL);
    expect(curB.y, "current unit below Expand").toBeGreaterThanOrEqual(expB.y + expB.height - TOL);
    expect(curB.y + curB.height, "current unit above the footer").toBeLessThanOrEqual(footB.y + TOL);
    expect(m.docW, "no sideways scroll").toBeLessThanOrEqual(m.innerW);
    expect(m.scrollY).toBe(0);

    await openCard(page);
    const after = await page.evaluate(() => ({ scrollY: window.scrollY, docW: document.scrollingElement.scrollWidth, innerW: window.innerWidth }));
    const c = await box(card(page));
    console.log(`[rail-settings 1280x400] card ${JSON.stringify(c)} scrollY=${after.scrollY}`);
    expect(after.scrollY, "window.scrollY after opening the card").toBe(0);
    expect(after.docW).toBeLessThanOrEqual(after.innerW);
    expect(c.y).toBeGreaterThanOrEqual(-TOL);
    expect(c.y + c.height).toBeLessThanOrEqual(400 + TOL);
    expect(setB.y).toBeGreaterThanOrEqual(0);
  });
});

test.describe("rail settings card: landmarks and overlap at 1280x800", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("one visible complementary landmark, named Collapsed sidebar; landmark axe rules pass", async ({ page }) => {
    await openSubject(page, SUBJECT);
    const comp = page.getByRole("complementary"); // getByRole skips display:none, so this is what a screen reader sees
    await expect(comp).toHaveCount(1);
    await expect(comp).toHaveAccessibleName("Collapsed sidebar");
    const { violations } = await new AxeBuilder({ page })
      .withRules([
        "landmark-complementary-is-top-level",
        "landmark-unique",
        "landmark-no-duplicate-banner",
        "landmark-no-duplicate-contentinfo",
        "landmark-one-main",
        "landmark-main-is-top-level",
      ])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([]);
  });

  test("with the card open on /#/u1-1-1 at scroll 0, no subject tab is covered by the card", async ({ page }) => {
    await openSubject(page, "u1-1-1");
    await openCard(page);
    const c = await box(card(page));
    const rows = await page.evaluate((rect) => {
      const right = rect.x + rect.width;
      const bottom = rect.y + rect.height;
      return [...document.querySelectorAll(".subject-tabs [role='tab']")].map((el) => {
        const r = el.getBoundingClientRect();
        const ix = Math.max(0, Math.min(r.right, right) - Math.max(r.left, rect.x));
        const iy = Math.max(0, Math.min(r.bottom, bottom) - Math.max(r.top, rect.y));
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return {
          name: el.textContent.trim(),
          tab: [r.left, r.top, r.width, r.height].map((n) => Math.round(n)),
          overlapPx: Math.round(ix * iy),
          centreCoveredByCard: !!hit?.closest(".rail-card"),
        };
      });
    }, c);
    console.log(`[rail-settings overlap 1280x800] card ${JSON.stringify(c)} tabs ${JSON.stringify(rows)}`);
    expect(rows.length, "premise: u1-1-1 shows subject tabs").toBeGreaterThan(0);
    expect(rows.filter((r) => r.centreCoveredByCard), "tabs covered by the card at scroll 0").toEqual([]);
  });
});
