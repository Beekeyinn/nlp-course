// Navigation per module: sections bar resolves, deep link keeps the mounted module and typed values, tab-stop budget.
import { expect, test } from "@playwright/test";
import { pages } from "../../js/curriculum.js";
import { listModules } from "../lib/modules.js";
import { openModule, waitForPage } from "../lib/e2e.js";

// Runaway guard, not control cap. 2026-12-12 counts 65 (mock-exam) to 400 (attention); ceiling 1.5x max.
const TAB_STOP_CEILING = 600;

const BAR = "nav.pagenav[data-pagenav]"; // js/ui/pagenav.js: <nav class="pagenav" data-pagenav>
const BAR_LIST = `${BAR} .pn-list a`; // one link per section, in section order

// Natively focusable elements (tabindex not set). Disabled and hidden ones are filtered in-page.
const NATIVE_FOCUSABLE =
  "a[href], area[href], button, input:not([type=hidden]), select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable]";

// Next valid value for a number input: one step up or down, within min/max, different from the current value.
// Returns a string for input.fill(), or null when no such value exists.
function pickValue({ value, min, max, step }) {
  const st = Number.parseFloat(step) > 0 ? Number.parseFloat(step) : 1; // step="any" -> 1
  const dec = (String(st).split(".")[1] ?? "").length;
  const cur = Number(value) || 0;
  const lo = min === "" ? -Infinity : Number(min);
  const hi = max === "" ? Infinity : Number(max);
  for (const k of [1, -1, 2, -2]) {
    const c = Number((cur + k * st).toFixed(dec));
    if (Number.isFinite(c) && c >= lo && c <= hi && c !== cur) return String(c);
  }
  return null;
}

for (const m of listModules()) {
  const run = m.built ? test : test.skip;

  // (1) Sections bar: at least one link per [data-section], every link target id exists in the module.
  run(m.built ? `${m.id}: sections bar links resolve` : `${m.id}: SKIPPED, ${m.skip}`, async ({ page }) => {
    await openModule(page, m.id);
    const root = `#module-${m.id}`;
    const sections = await page.locator(`${root} [data-section]`).count();
    // pagenav.js builds the bar only with 2+ sections, so a smaller module has no bar by design.
    test.skip(sections < 2, `${m.id}: ${sections} section(s), no sections bar is built below 2`);

    await expect
      .poll(() => page.locator(BAR_LIST).count(), { message: `${m.id}: sections bar link count` })
      .toBeGreaterThanOrEqual(sections);

    // Every bar link (section, sub-part and quick links) must point at an anchor that exists inside the module root.
    const { linkCount, unresolved } = await page.evaluate(
      ({ rootSel, barSel, id }) => {
        const root = document.querySelector(rootSel);
        const links = [...document.querySelectorAll(`${barSel} a[href^="#/"]`)];
        const bad = [];
        for (const a of links) {
          const href = a.getAttribute("href"); // "#/<id>/<anchor>"
          const anchor = decodeURIComponent(href.split("/").slice(2).join("/"));
          const found = anchor && [`${id}-${anchor}`, anchor].some((c) => root.querySelector(`#${CSS.escape(c)}`));
          if (!found) bad.push(href);
        }
        return { linkCount: links.length, unresolved: bad };
      },
      { rootSel: root, barSel: BAR, id: m.id },
    );
    expect(linkCount, `${m.id}: bar has ${linkCount} link(s)`).toBeGreaterThanOrEqual(sections);
    expect(unresolved, `${m.id}: ${unresolved.length} bar link(s) point at a missing target id`).toEqual([]);
  });

  // (2) Deep link keeps state: same #module-<id> element, typed value still there after a hash jump within the module.
  run(m.built ? `${m.id}: deep link keeps mounted module and typed value` : `${m.id}: SKIPPED, ${m.skip}`, async ({ page }) => {
    await openModule(page, m.id);
    const root = `#module-${m.id}`;

    // First enabled, visible number input in the module.
    const inputs = page.locator(`${root} input[type=number]:not(:disabled)`);
    let input = null;
    const nInputs = await inputs.count();
    for (let i = 0; i < nInputs && !input; i++) {
      if (await inputs.nth(i).isVisible()) input = inputs.nth(i);
    }
    test.skip(!input, `${m.id}: no enabled, visible input[type=number]`);

    const spec = await input.evaluate((el) => ({ value: el.value, min: el.min, max: el.max, step: el.step }));
    const value = pickValue(spec);
    test.skip(value === null, `${m.id}: no in-range value different from the current one (${spec.value})`);

    // Target: the section after the one holding the input; the first section when the input sits in the last one.
    const { count, idx } = await input.evaluate((el, rootSel) => {
      const secs = [...document.querySelector(rootSel).querySelectorAll("[data-section]")];
      return { count: secs.length, idx: secs.findIndex((s) => s.contains(el)) };
    }, root);
    test.skip(count < 2, `${m.id}: ${count} section(s), no sections bar to jump with`);
    const target = idx + 1 < count ? idx + 1 : 0;

    const href = await page.locator(BAR_LIST).nth(target).getAttribute("href"); // "#/<id>/<anchor>"
    const anchor = href.split("/").slice(2).join("/");
    expect(anchor, `${m.id}: bar link ${target + 1} has no anchor (${href})`).toBeTruthy();

    // Tag the mounted root with a token: the same element must survive the jump (no remount).
    const token = `e2e-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    await page.evaluate(
      ([sel, t]) => {
        document.querySelector(sel).__e2eToken = t;
      },
      [root, token],
    );

    await input.fill(value);
    await expect(input, `${m.id}: input did not take ${value}`).toHaveValue(value);

    await page.evaluate((h) => {
      location.hash = h;
    }, `#/${m.id}/${anchor}`);

    await expect
      .poll(() => page.evaluate(() => location.hash), { message: `${m.id}: hash did not update` })
      .toBe(`#/${m.id}/${anchor}`);
    await expect
      .poll(() => page.evaluate(([sel, t]) => document.querySelector(sel)?.__e2eToken === t, [root, token]), {
        message: `${m.id}: #module-${m.id} was remounted by the deep link`,
      })
      .toBe(true);
    await expect(page.locator(root)).toHaveCount(1);
    await expect(input, `${m.id}: typed value lost after deep link`).toHaveValue(value);
  });

  // (3) Tab-stop budget: keyboard-focusable elements in the module root stay under TAB_STOP_CEILING.
  run(m.built ? `${m.id}: tab-stop budget` : `${m.id}: SKIPPED, ${m.skip}`, async ({ page }) => {
    await openModule(page, m.id);
    const root = `#module-${m.id}`;

    const count = await page.evaluate(
      ({ rootSel, native }) => {
        const root = document.querySelector(rootSel);
        let n = 0;
        for (const el of root.querySelectorAll(`${native}, [tabindex]`)) {
          // tabindex >= 0 makes an element tabbable; tabindex < 0 removes it; no valid tabindex falls back to native focusability.
          const t = el.hasAttribute("tabindex") ? Number.parseInt(el.getAttribute("tabindex"), 10) : NaN;
          const focusable = Number.isInteger(t) ? t >= 0 : el.matches(native);
          if (!focusable) continue;
          if (el.matches(":disabled")) continue; // includes controls in a disabled fieldset
          if (el.getClientRects().length === 0) continue; // display:none ancestor or not rendered
          if (getComputedStyle(el).visibility === "hidden") continue;
          // Inside a closed <details>, only its own <summary> is reachable.
          const closedDetails = el.closest("details:not([open])");
          if (closedDetails && !(el.tagName === "SUMMARY" && el.parentElement === closedDetails)) continue;
          n++;
        }
        return n;
      },
      { rootSel: root, native: NATIVE_FOCUSABLE },
    );

    test.info().annotations.push({ type: "tab-stops", description: `${m.id}: ${count} keyboard tab stop(s), ceiling ${TAB_STOP_CEILING}` });
    expect(count, `${m.id}: ${count} tab stops in #module-${m.id}, ceiling ${TAB_STOP_CEILING}`).toBeLessThan(TAB_STOP_CEILING);
  });
}

// Unit pages (Unit > Topic > Subject): redirects, the footer path, deep links, the reduced-motion switch and the contents rail.
const UNIT_ONE = pages.filter((p) => p.unitId === "u1").map((p) => p.id); // manifest order: subjects, then each topic's Check

test.describe("unit pages: navigation", () => {
  test("#/preprocessing and #/preprocessing/exam redirect to #/u1-1-1", async ({ page }) => {
    for (const address of ["/#/preprocessing", "/#/preprocessing/exam"]) {
      await page.goto(address);
      await waitForPage(page, "u1-1-1");
      await expect.poll(() => page.evaluate(() => location.hash), { message: `${address} did not redirect` }).toBe("#/u1-1-1");
    }
  });

  test("Next walks Unit 1 in manifest order, naming the topic and unit boundaries; Previous walks back", async ({ page }) => {
    test.setTimeout(180_000);
    await openModule(page, UNIT_ONE[0]);
    const next = page.locator('nav.foot-links a[rel="next"]');
    const prev = page.locator('nav.foot-links a[rel="prev"]');
    for (let i = 0; i < UNIT_ONE.length - 1; i++) {
      const to = UNIT_ONE[i + 1];
      await expect(next, `${UNIT_ONE[i]}: Next link`).toHaveAttribute("href", `#/${to}`);
      if (to === "u1-2-1") await expect(next, "Next across the unit 1 topic boundary").toContainText("Starts topic 1.2");
      await next.click();
      await expect.poll(() => page.evaluate(() => location.hash)).toBe(`#/${to}`);
      await waitForPage(page, to);
    }
    // Last page of Unit 1: the footer names the unit boundary, and Previous goes back one page.
    await expect(next, "Next across the unit boundary").toContainText("Starts unit 2");
    await expect(prev).toHaveAttribute("href", `#/${UNIT_ONE.at(-2)}`);
    await prev.click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe(`#/${UNIT_ONE.at(-2)}`);
    await waitForPage(page, UNIT_ONE.at(-2));
  });

  test("#/u1-2-2/step scrolls the step part into view", async ({ page }) => {
    await page.goto("/#/u1-2-2/step");
    await waitForPage(page, "u1-2-2");
    const heading = page.locator('#module-u1-2-2 [data-section="step"] h2');
    const vh = page.viewportSize().height;
    await expect
      .poll(async () => {
        const b = await heading.boundingBox();
        return b !== null && b.y >= 0 && b.y < vh;
      }, { message: "step heading is not inside the viewport" })
      .toBe(true);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });

  test("Reduced motion switch: aria-pressed and data-motion on <html>", async ({ page }) => {
    await openModule(page, "u1-1-1");
    const btn = page.locator("#motion-btn");
    const html = page.locator("html");
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await btn.click();
    await expect(btn).toHaveAttribute("aria-pressed", "true");
    await expect(html).toHaveAttribute("data-motion", "reduced");
    await btn.click();
    await expect(btn).toHaveAttribute("aria-pressed", "false");
    await expect(html).not.toHaveAttribute("data-motion");
  });
});

test.describe("unit pages: contents rail at 1024x800", () => {
  test.use({ viewport: { width: 1024, height: 800 } });

  test("rail toggle has aria-expanded and opens or collapses the contents", async ({ page }) => {
    // At 1024px the rail button opens the contents as a modal overlay (js/app.js openNav) and does not
    // change the remembered rail state, so <html data-rail="collapsed"> stays while the overlay is open.
    await openModule(page, "u1-1-1");
    const rail = page.locator("#rail-btn");
    const sidebar = page.locator("#sidebar");
    const html = page.locator("html");
    await expect(rail).toHaveAttribute("aria-expanded", "false");
    await expect(html).toHaveAttribute("data-rail", "collapsed");
    await rail.click();
    await expect(rail).toHaveAttribute("aria-expanded", "true");
    await expect(sidebar).toHaveAttribute("data-open", "");
    await expect(html).toHaveAttribute("data-rail", "collapsed");
    await rail.click();
    await expect(rail).toHaveAttribute("aria-expanded", "false");
    await expect(sidebar).not.toHaveAttribute("data-open");
    await expect(html).toHaveAttribute("data-rail", "collapsed");
  });
});
