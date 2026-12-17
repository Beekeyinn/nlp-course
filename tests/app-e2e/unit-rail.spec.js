// Slim unit rail in a real browser: size, tap targets, no sideways scroll, navigation, Expand, Show all, WCAG 1.4.12 spacing, axe. Important only on and off.
// Expected names and counts come from js/curriculum.js and js/importance.js, never typed.
import { expect, test } from "@playwright/test";
import { units } from "../../js/curriculum.js";
import { isImportantTopic } from "../../js/importance.js";
import { axeViolations, openSubject, seedStorage, watchProblems } from "./helpers.js";

const SUBJECT = "u4-2-3"; // unit 4 holds important topics, so it stays in the Important only rail
const CURRENT_UNIT = "u4";
// The rail exists only above the 48rem (768px) breakpoint; 768 itself is narrow, so the rail viewports start at 800.
const VIEWPORTS = [
  { width: 1280, height: 800 },
  { width: 1024, height: 768 },
  { width: 800, height: 600 },
];
const MIN_TAP = 44; // WCAG 2.2 target size (2.5.8, AA 24px is the floor; 44px is the project target)
const TOL = 1; // px slack for sub-pixel layout
const SHOW_ALL_NAME = "Show all units, turn off Important only";
const ALL_TEXT = "Contents and unit pages now show all topics";
// WCAG 1.4.12 text spacing bookmarklet values (letter, word, line spacing; paragraph spacing).
const SPACING_CSS = "*{letter-spacing:.12em!important;word-spacing:.16em!important;line-height:1.5!important}p{margin-bottom:2em}";

const noSideways = (page) => page.evaluate(() => document.scrollingElement.scrollWidth <= window.innerWidth);
const railNav = (page, important) => page.getByRole("navigation", { name: important ? "Units, important only" : "Units", exact: true });
const railLink = (page, u) => page.getByRole("link", { name: `Unit ${u.no}, ${u.title}`, exact: true });
const contentsButton = (page) => page.getByRole("button", { name: "Contents", exact: true });
const expandButton = (page) => page.getByRole("button", { name: "Expand contents", exact: true });
const showAllButton = (page) => page.getByRole("button", { name: SHOW_ALL_NAME, exact: true });
const liveStatus = (page) => page.locator('div[role="status"].sr-only');
const expectedUnits = (important) => units.filter((u) => !important || u.id === CURRENT_UNIT || u.topicIds.some(isImportantTopic));
const expectedNames = (important) => expectedUnits(important).map((u) => `Unit ${u.no}, ${u.title}`);

async function checkRail(page, important) {
  const problems = watchProblems(page);
  await openSubject(page, SUBJECT);
  const nav = railNav(page, important);
  await expect(nav).toBeVisible();
  // The full sidebar stays in the DOM but is hidden while the rail shows.
  const sidebar = page.locator("aside.sidebar");
  await expect(sidebar).toBeAttached();
  await expect(sidebar).toBeHidden();
  await expect(expandButton(page)).toHaveAttribute("aria-expanded", "false");

  // Links: names, count, tap size, inside the viewport, visible text starts with "Unit N".
  const links = nav.getByRole("link");
  await expect(links).toHaveCount(expectedNames(important).length);
  expect(await links.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))).toEqual(expectedNames(important));
  const view = page.viewportSize();
  for (const a of await links.all()) {
    const box = await a.boundingBox();
    expect(box.height, "tap height").toBeGreaterThanOrEqual(MIN_TAP);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(view.width);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(view.height);
    const name = await a.getAttribute("aria-label");
    const head = name.split(",")[0].replace(/\s+/g, "");
    const visible = (await a.innerText()).replace(/\s+/g, "");
    expect(visible.startsWith(head), `visible "${visible}" starts with "${head}"`).toBe(true);
  }

  // Width: 3.5rem of the root font size (56px at the default 16px). Main starts right of the rail.
  const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize));
  const railBox = await nav.boundingBox();
  expect(Math.abs(railBox.width - 3.5 * rem)).toBeLessThan(1);
  const mainBox = await page.locator("main").boundingBox();
  expect(mainBox.x).toBeGreaterThanOrEqual(railBox.x + railBox.width - 0.5);
  expect(await noSideways(page), "no horizontal scroll").toBe(true);

  // Show all: only with Important only on. A real tap target inside the rail's width, named for its action.
  const showAll = showAllButton(page);
  if (important) {
    await expect(showAll).toBeVisible();
    await expect(showAll).toContainText("Show all");
    const b = await showAll.boundingBox();
    expect(b.height, "Show all tap height").toBeGreaterThanOrEqual(MIN_TAP);
    expect(b.x).toBeGreaterThanOrEqual(railBox.x);
    expect(b.x + b.width, "Show all right edge inside rail").toBeLessThanOrEqual(railBox.x + railBox.width);
  } else {
    await expect(showAll).toHaveCount(0);
    await expect(page.locator(".rail-mode")).toHaveCount(0);
  }

  expect(await axeViolations(page), "axe").toEqual([]);
  expect(problems, "console / page errors").toEqual([]);
}

for (const vp of VIEWPORTS) {
  test.describe(`unit rail at ${vp.width}x${vp.height}`, () => {
    test.use({ viewport: vp });
    test.beforeEach(async ({ context }) => {
      await seedStorage(context, { "nlp.rail": "rail" });
    });

    test("rail: size, tap targets, no sideways scroll, axe clean", async ({ page }) => {
      await checkRail(page, false);
    });

    test("rail with Important only on: same checks, filtered names, Show all button", async ({ context, page }) => {
      await seedStorage(context, { "nlp.important": "important" });
      await checkRail(page, true);
    });

    test("choosing Unit 4 navigates and the rail stays", async ({ page }) => {
      await openSubject(page, SUBJECT);
      await railLink(page, units.find((u) => u.id === CURRENT_UNIT)).click();
      await expect(page).toHaveURL(/#\/u4$/);
      await expect(railNav(page, false)).toBeVisible();
      await expect(railLink(page, units.find((u) => u.id === CURRENT_UNIT))).toHaveAttribute("aria-current", "page");
    });

    test("Expand returns the full sidebar, drops the rail, and focuses Contents", async ({ page }) => {
      await openSubject(page, SUBJECT);
      await expandButton(page).click();
      await expect(contentsButton(page)).toBeFocused();
      await expect(page.getByRole("navigation", { name: "Contents", exact: true })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Units", exact: true })).toHaveCount(0);
      await expect(contentsButton(page)).toHaveAttribute("aria-expanded", "true");
    });
  });
}

// Show all: a real click in the browser. Focus must land on Expand (Show all unmounts), status announces, mode off.
test.describe("unit rail Show all button", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail", "nlp.important": "important" });
  });

  test("click: focus on Expand contents, status text appears, nav name returns to Units", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await showAllButton(page).click();
    await expect(expandButton(page)).toBeFocused();
    await expect(liveStatus(page)).toHaveText(ALL_TEXT);
    await expect(showAllButton(page)).toHaveCount(0);
    await expect(railNav(page, false)).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("nlp.important"))).toBe("full");
  });
});

// WCAG 1.4.12: text spacing raised on every element. The Show all text and unit link text must stay inside the rail.
test.describe("unit rail under WCAG 1.4.12 text spacing", () => {
  test.use({ viewport: { width: 1280, height: 800 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail", "nlp.important": "important" });
  });

  test("Show all and unit link text do not overflow or leave the rail box", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await page.addStyleTag({ content: SPACING_CSS });
    const measured = await page.evaluate(() => {
      const nav = document.querySelector(".unit-rail");
      const n = nav.getBoundingClientRect();
      const targets = [nav.querySelector(".rail-mode"), ...nav.querySelectorAll(".rail-unit")];
      return targets.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        const rects = [...range.getClientRects()];
        return {
          name: el.getAttribute("aria-label") ?? el.textContent.trim(),
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          textLeft: Math.min(...rects.map((r) => r.left)),
          textRight: Math.max(...rects.map((r) => r.right)),
          railLeft: n.left,
          railRight: n.right,
          rects: rects.length,
        };
      });
    });
    expect(measured.length, "Show all plus unit links measured").toBeGreaterThan(1);
    for (const m of measured) {
      const info = JSON.stringify(m);
      expect(m.rects, `text rects ${info}`).toBeGreaterThan(0);
      expect(m.scrollWidth <= m.clientWidth + TOL, `scrollWidth > clientWidth ${info}`).toBe(true);
      expect(m.textLeft >= m.railLeft - TOL, `text left edge outside rail ${info}`).toBe(true);
      expect(m.textRight <= m.railRight + TOL, `text right edge outside rail ${info}`).toBe(true);
    }
  });
});

// 768px is the narrow breakpoint: no rail, and Contents opens the drawer instead.
test.describe("no unit rail at 768x600 (narrow)", () => {
  test.use({ viewport: { width: 768, height: 600 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("no Units nav and no Expand control; Contents opens the drawer", async ({ page }) => {
    await openSubject(page, SUBJECT);
    await expect(page.getByRole("navigation", { name: "Units", exact: true })).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Units, important only", exact: true })).toHaveCount(0);
    await expect(expandButton(page)).toHaveCount(0);
    await contentsButton(page).click();
    await expect(page.getByRole("dialog", { name: "Contents" })).toBeVisible();
    await expect(contentsButton(page)).toHaveAttribute("aria-expanded", "true");
  });
});

// Short screen: the rail scrolls inside itself so the current unit stays visible; Expand stays on screen and clear of it; the page does not scroll.
test.describe("unit rail on a short screen", () => {
  test.use({ viewport: { width: 1280, height: 500 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("current unit link inside the rail, Expand visible and not overlapping it, window.scrollY stays 0", async ({ page }) => {
    await page.goto("/#/u9");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    const nav = railNav(page, false);
    await expect(nav).toBeVisible();
    const link = page.locator(".unit-rail [aria-current]");
    const navBox = await nav.boundingBox();
    const linkBox = await link.boundingBox();
    const expBox = await expandButton(page).boundingBox();
    const overflows = await nav.evaluate((el) => el.scrollHeight > el.clientHeight);
    const scrollTop = await nav.evaluate((el) => el.scrollTop);
    const pageY = await page.evaluate(() => window.scrollY);

    expect(overflows, "premise: rail overflows at 500px high").toBe(true);
    expect(scrollTop).toBeGreaterThan(0);
    const inside = linkBox.y >= navBox.y - TOL && linkBox.y + linkBox.height <= navBox.y + navBox.height + TOL;
    expect(inside, `current link ${JSON.stringify(linkBox)} inside rail ${JSON.stringify(navBox)}`).toBe(true);
    // Expand is sticky at the rail's top: it must sit inside the rail box, not just the viewport.
    const expandInRail = expBox.y >= navBox.y - TOL && expBox.y + expBox.height <= navBox.y + navBox.height + TOL;
    expect(expandInRail, `Expand ${JSON.stringify(expBox)} inside rail ${JSON.stringify(navBox)}`).toBe(true);
    // Hit-test the centre: the topmost element there must be Expand itself, not a link scrolled beneath it.
    const hit = await page.evaluate(({ x, y }) => {
      const el = document.elementFromPoint(x, y);
      return el?.closest("button")?.getAttribute("aria-label") ?? el?.tagName ?? null;
    }, { x: expBox.x + expBox.width / 2, y: expBox.y + expBox.height / 2 });
    expect(hit, "element at Expand centre").toBe("Expand contents");
    const clear = linkBox.y >= expBox.y + expBox.height - TOL;
    expect(clear, `current link top ${linkBox.y} under Expand bottom ${expBox.y + expBox.height}`).toBe(true);
    expect(pageY, "window.scrollY").toBe(0);
  });

  test("Shift+Tab up the rail: every link clears Expand and stays inside the rail box", async ({ page }) => {
    await page.goto("/#/u9");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    const nav = railNav(page, false);
    await expect(nav).toBeVisible();
    const links = nav.getByRole("link");
    const count = await links.count();
    await links.nth(count - 1).focus();

    const stops = [];
    // Bounded: all links, then Expand, then the walk leaves the rail.
    for (let i = 0; i < count + 2; i++) {
      const focused = await page.evaluate(() => {
        const a = document.activeElement;
        return { inRail: !!a?.closest(".unit-rail"), label: a?.getAttribute("aria-label") ?? null, isLink: a?.tagName === "A" };
      });
      if (!focused.inRail) break;
      const navBox = await nav.boundingBox();
      const expBox = await expandButton(page).boundingBox();
      if (focused.label === "Expand contents") {
        stops.push({ label: focused.label });
        break;
      }
      const box = await page.evaluate(() => {
        const r = document.activeElement.getBoundingClientRect();
        return { y: r.y, height: r.height };
      });
      stops.push({ label: focused.label, y: box.y, height: box.height, expandBottom: expBox.y + expBox.height, navY: navBox.y, navBottom: navBox.y + navBox.height });
      expect(focused.isLink, `focus stop ${i} is a rail link`).toBe(true);
      expect(box.y, `${focused.label} top ${box.y} under Expand bottom ${expBox.y + expBox.height}`).toBeGreaterThanOrEqual(expBox.y + expBox.height - TOL);
      expect(box.y, `${focused.label} top above rail top`).toBeGreaterThanOrEqual(navBox.y - TOL);
      expect(box.y + box.height, `${focused.label} bottom ${box.y + box.height} below rail bottom`).toBeLessThanOrEqual(navBox.y + navBox.height + TOL);
      await page.keyboard.press("Shift+Tab");
    }
    const linkStops = stops.filter((s) => s.label && s.label !== "Expand contents");
    expect(linkStops, `link stops ${JSON.stringify(stops)}`).toHaveLength(count);
    expect(stops.at(-1).label, "walk reaches Expand after the links").toBe("Expand contents");
  });

  test("Reduce motion on while the rail shows keeps the current link inside the rail box", async ({ page }) => {
    await page.goto("/#/u9");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    const nav = railNav(page, false);
    await expect(nav).toBeVisible();
    const link = page.locator(".unit-rail [aria-current]");
    const inside = async () => {
      const n = await nav.boundingBox();
      const l = await link.boundingBox();
      return l.y >= n.y - TOL && l.y + l.height <= n.y + n.height + TOL;
    };
    await expect.poll(inside, { message: "current link inside rail before toggle" }).toBe(true);
    const topbarBefore = await page.evaluate(() => document.querySelector(".topbar")?.offsetHeight ?? null);

    await page.getByRole("button", { name: /Reduce motion/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced");
    const topbarAfter = await page.evaluate(() => document.querySelector(".topbar")?.offsetHeight ?? null);
    expect(topbarAfter, `topbar height ${topbarBefore} -> ${topbarAfter}`).not.toBeNull();
    await expect.poll(inside, { message: "current link inside rail after toggle" }).toBe(true);
  });
});

// Icon-only Contents and Expand buttons: 44px targets, glyph follows state, the top bar never grows (61px wide, 117px at 320).
const BAR_WIDE = 61;
const BAR_320 = 117;
const boxOf = (loc) => loc.boundingBox();
const barHeight = (page) => page.evaluate(() => document.querySelector(".topbar").offsetHeight);
const glyph = (btn) => btn.locator("svg").getAttribute("data-state");

test.describe("sidebar icon buttons, wide", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("Contents is a 44px icon, bar stays within 61px, glyph and Expand follow the state", async ({ page }) => {
    await openSubject(page, SUBJECT);
    const btn = contentsButton(page);
    await expect(btn).toHaveText("");
    await expect(btn.locator("svg")).toHaveAttribute("aria-hidden", "true");
    const box = await boxOf(btn);
    expect(box.width).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    expect(box.height).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    expect(await barHeight(page)).toBeLessThanOrEqual(BAR_WIDE);
    expect(await glyph(btn)).toBe("open");
    await btn.click();
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    expect(await glyph(btn)).toBe("closed");
    const exp = expandButton(page);
    await expect(exp).toHaveText("");
    const eb = await boxOf(exp);
    expect(eb.width).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    expect(eb.height).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    expect(await glyph(exp)).toBe("closed");
    expect(await barHeight(page)).toBeLessThanOrEqual(BAR_WIDE);
  });
});

test.describe("sidebar icon buttons, 320px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("Contents is 44px, the bar stays within 117px, glyph follows the drawer", async ({ page }) => {
    await openSubject(page, SUBJECT);
    const btn = contentsButton(page);
    const box = await boxOf(btn);
    expect(box.width).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    expect(box.height).toBeGreaterThanOrEqual(MIN_TAP - TOL);
    expect(await barHeight(page)).toBeLessThanOrEqual(BAR_320);
    expect(await glyph(btn)).toBe("closed");
    await btn.click();
    await expect(page.getByRole("dialog", { name: "Contents" })).toBeVisible();
    expect(await glyph(btn)).toBe("open");
  });
});

// Top bar height and site-name wrapping across phone and tablet widths. Prints every measurement; no sideways scroll at any width.
const BAR_WIDTHS = [320, 360, 375, 412, 430, 480, 520, 1280];
const MID_WIDTHS = [360, 375, 412, 430, 480, 520];
const siteName = (page) =>
  page.evaluate(() => {
    const el = document.querySelector(".site-name");
    const box = el.getBoundingClientRect();
    const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
    const range = document.createRange();
    range.selectNodeContents(el);
    const tops = new Set([...range.getClientRects()].filter((r) => r.height > 0).map((r) => Math.round(r.top)));
    return { boxHeight: box.height, lineHeight, boxOverLine: box.height / lineHeight, textLines: tops.size };
  });

for (const width of BAR_WIDTHS) {
  test(`top bar at ${width}px: height, site-name lines, no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openSubject(page, SUBJECT);
    const bar = await barHeight(page);
    const name = await siteName(page);
    console.log(`[bar] width ${width}: bar ${bar}px, site-name box ${name.boxHeight.toFixed(1)}px / line-height ${name.lineHeight.toFixed(1)}px = ${name.boxOverLine.toFixed(2)}, text lines ${name.textLines}`);
    expect(await noSideways(page), "no horizontal scroll").toBe(true);
    if (width === 320) expect(bar, "bar at 320").toBeLessThanOrEqual(BAR_320);
    if (width === 1280) expect(bar, "bar at 1280").toBeLessThanOrEqual(BAR_WIDE);
    if (MID_WIDTHS.includes(width)) expect(name.textLines, `site-name lines at ${width}`).toBeLessThanOrEqual(2);
  });
}

// Keyboard focus in a scrolled rail on a short screen: Expand's ring stays inside the rail, and the next link clears Expand.
async function tabTo(page, name, limit = 60) {
  for (let i = 0; i < limit; i++) {
    await page.keyboard.press("Tab");
    if ((await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? null)) === name) return true;
  }
  return false;
}

test.describe("unit rail focus in a scrolled rail, 1280x400", () => {
  test.use({ viewport: { width: 1280, height: 400 } });
  test.beforeEach(async ({ context }) => {
    await seedStorage(context, { "nlp.rail": "rail" });
  });

  test("Expand focus ring top inside the rail box; Tab to a unit link clears Expand's bottom", async ({ page }) => {
    await page.goto("/#/u9");
    await expect(page.locator("main h1")).toHaveCount(1, { timeout: 30_000 });
    const nav = railNav(page, false);
    await expect(nav).toBeVisible();
    expect(await nav.evaluate((el) => el.scrollHeight > el.clientHeight), "premise: rail overflows").toBe(true);

    // Keyboard reaches Expand first; then the rail is scrolled with the wheel while Expand keeps focus.
    expect(await tabTo(page, "Expand contents"), "Tab reaches Expand").toBe(true);
    const expand = expandButton(page);
    await expect(expand).toBeFocused();
    const railCentre = await nav.boundingBox();
    await page.mouse.move(railCentre.x + railCentre.width / 2, railCentre.y + railCentre.height / 2);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => nav.evaluate((el) => el.scrollTop), { message: "rail scrolled by wheel" }).toBeGreaterThan(0);
    await expect(expand).toBeFocused();
    const navBox = await nav.boundingBox();
    const ring = await expand.evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      const w = parseFloat(cs.outlineWidth);
      const off = parseFloat(cs.outlineOffset);
      return { style: cs.outlineStyle, width: w, offset: off, ringTop: r.top - (w + off), boxTop: r.top, boxBottom: r.bottom };
    });
    const scrollAtExpand = await nav.evaluate((el) => el.scrollTop);
    console.log(`[rail] Expand focused, rail scrolled: scrollTop ${scrollAtExpand}, ring ${ring.width}px offset ${ring.offset}px, ring top ${ring.ringTop.toFixed(2)}, rail top ${navBox.y.toFixed(2)}`);
    expect(scrollAtExpand, "rail still scrolled when Expand has focus").toBeGreaterThan(0);
    expect(ring.style, "focus outline drawn").not.toBe("none");
    expect(ring.ringTop, `Expand ring top ${ring.ringTop} above rail top ${navBox.y}`).toBeGreaterThanOrEqual(navBox.y - TOL);

    // Next Tab: the first unit link, which sat under or above Expand before the browser scrolled it into view.
    const firstLink = nav.getByRole("link").first();
    const beforeTop = (await firstLink.boundingBox()).y;
    const expBottom = (await expand.boundingBox()).y + (await expand.boundingBox()).height;
    console.log(`[rail] first link top before Tab ${beforeTop.toFixed(2)}, Expand bottom ${expBottom.toFixed(2)}`);
    expect(beforeTop, "premise: first link not already below Expand").toBeLessThan(expBottom - TOL);
    await page.keyboard.press("Tab");
    const focusedInRail = await page.evaluate(() => !!document.activeElement?.closest(".unit-rail") && document.activeElement.tagName === "A");
    expect(focusedInRail, "Tab after Expand lands on a unit link").toBe(true);
    const linkBox = await page.evaluate(() => {
      const r = document.activeElement.getBoundingClientRect();
      return { y: r.y, bottom: r.bottom };
    });
    const expAfter = await expand.boundingBox();
    const navAfter = await nav.boundingBox();
    console.log(`[rail] focused link top ${linkBox.y.toFixed(2)}, Expand bottom ${(expAfter.y + expAfter.height).toFixed(2)}, rail bottom ${(navAfter.y + navAfter.height).toFixed(2)}`);
    expect(linkBox.y, `link top ${linkBox.y} under Expand bottom ${expAfter.y + expAfter.height}`).toBeGreaterThanOrEqual(expAfter.y + expAfter.height - TOL);
    expect(linkBox.bottom, "link bottom inside rail").toBeLessThanOrEqual(navAfter.y + navAfter.height + TOL);
  });
});
