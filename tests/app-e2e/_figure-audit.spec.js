// THROWAWAY figure-overflow audit. Read-only: measures figure roots and writes JSON and screenshots under test-results/figure-audit. Not part of the suite; delete by hand.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { pages, units } from "../../js/curriculum.js";
import { seedStorage } from "./helpers.js";

const OUT = "test-results/figure-audit";
const VIEWPORTS = [
  { width: 1280, height: 720 },
  { width: 1366, height: 768 },
  { width: 1440, height: 900 },
];
const STATES = ["open", "rail"];
const SELECTORS = ["svg", "canvas", "table", ".matrix", ".flow", ".stage-flow", ".network", ".timeline", ".mathpanel", ".math-panel", ".figure", ".flow-scroll", ".matrix-scroll", ".timeline-scroll", "[class*='concept']", "[class*='map']"];

const subjectTargets = pages
  .filter((p) => p.kind === "subject" && units.find((u) => u.id === p.unitId)?.built)
  .map((p) => ({ id: p.id, title: p.title, kind: "subject" }));
const skippedUnbuilt = pages.filter((p) => p.kind === "subject").length - subjectTargets.length;
const unitTargets = units.filter((u) => ["u1", "u2", "u3", "u4", "u5"].includes(u.id)).map((u) => ({ id: u.id, title: u.title, kind: "unit" }));
const TARGETS = [...unitTargets, ...subjectTargets];

// Runs in the page. pick (optional): scroll that root into view and return; otherwise return measurements.
function audit({ selectors, pick }) {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const OVF = ["auto", "scroll", "hidden", "clip"];
  const SCROLL = ["auto", "scroll"];
  const vw = window.innerWidth;
  const main = document.querySelector("main");
  const contentRight = main.getBoundingClientRect().right - parseFloat(getComputedStyle(main).paddingRight);
  const shell = document.querySelector(".shell");
  const desc = (e) => e.tagName.toLowerCase() + (e.id ? `#${e.id}` : "") + (e.getAttribute("class") || "").trim().split(/\s+/).filter(Boolean).map((c) => `.${c}`).join("");
  const isBox = (e) => e.localName === "svg" || e.namespaceURI !== SVG_NS;
  const ox = (e) => getComputedStyle(e).overflowX;

  // Own overflow of a box container: inner scroll (auto/scroll) or clipped (hidden/clip). An svg root clips its children.
  const containerIssue = (e) => {
    if (!isBox(e) || !OVF.includes(ox(e))) return null;
    if (e.localName === "svg") {
      const r = e.getBoundingClientRect();
      let far = r.right;
      let farEl = null;
      for (const d of e.querySelectorAll("*")) {
        if (d.closest("defs, clipPath, mask, title, desc, pattern, marker, symbol, .sr-only")) continue; // not rendered
        if (getComputedStyle(d).visibility === "hidden" || getComputedStyle(d).display === "none") continue;
        const dr = d.getBoundingClientRect();
        if (dr.width > 0 && dr.right > far) { far = dr.right; farEl = d; }
      }
      const amount = far - r.right;
      return amount > 1 ? { kind: "clipped", amount, at: `${desc(e)} via ${farEl ? desc(farEl) : "?"}` } : null;
    }
    const amount = e.scrollWidth - e.clientWidth;
    if (amount <= 1) return null;
    return { kind: SCROLL.includes(ox(e)) ? "inner scroll" : "clipped", amount, at: desc(e) };
  };
  // Is d hidden inside a clipping or scrolling box between d and root (root included)?
  const hiddenBy = (d, root) => {
    for (let a = d.parentElement; a; a = a.parentElement) {
      if (isBox(a) && OVF.includes(ox(a))) return true;
      if (a === root) break;
    }
    return false;
  };
  const measure = (root) => {
    const r = root.getBoundingClientRect();
    const issues = [];
    let far = r.right;
    const own = containerIssue(root);
    if (own) issues.push(own);
    for (const d of root.querySelectorAll("*")) {
      const dr = d.getBoundingClientRect();
      if (dr.width < 1) continue;
      const ci = containerIssue(d);
      if (ci) issues.push(ci);
      if (!hiddenBy(d, root)) far = Math.max(far, dr.right);
    }
    for (let a = root.parentElement; a && a !== document.body; a = a.parentElement) {
      if (!isBox(a) || !OVF.includes(ox(a))) continue;
      const ar = a.getBoundingClientRect();
      const visRight = ar.left + a.clientLeft + a.clientWidth;
      if (far > visRight + 1) issues.push({ kind: SCROLL.includes(ox(a)) ? "inner scroll" : "clipped", amount: far - visRight, at: `ancestor ${desc(a)}` });
    }
    const outVw = far - vw;
    if (outVw > 1) issues.push({ kind: "page overflow", amount: outVw, at: "viewport" });
    return { r, far, issues };
  };

  const found = [...main.querySelectorAll(selectors.join(","))].filter((e) => {
    const r = e.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    if (e.localName === "svg" && e.getAttribute("aria-hidden") === "true" && r.width < 24) return false; // decorative icon
    return true;
  });
  const roots = found.filter((e) => !found.some((o) => o !== e && o.contains(e)));

  if (pick !== undefined) {
    const e = roots[pick];
    if (!e) return { ok: false };
    e.scrollIntoView({ block: "center", inline: "nearest" });
    return { ok: true };
  }

  return {
    vw,
    contentRight: Math.round(contentRight),
    pageSideways: Math.round(document.scrollingElement.scrollWidth - vw),
    shell: { sidebar: shell?.dataset.sidebar ?? null, rail: shell?.dataset.rail ?? null },
    roots: roots.map((root, index) => {
      const m = measure(root);
      const sec = root.closest("section");
      return {
        index,
        tag: desc(root),
        sel: selectors.find((s) => root.matches(s)),
        left: Math.round(m.r.left),
        right: Math.round(m.r.right),
        far: Math.round(m.far),
        pastContent: Math.round(m.far - contentRight),
        heading: (sec?.querySelector("h2,h3")?.textContent || "").trim().slice(0, 60),
        sectionId: sec?.id || "",
        issues: m.issues.map((i) => ({ kind: i.kind, amount: Math.round(i.amount), at: i.at })),
      };
    }),
  };
}

async function open(page, t) {
  await page.goto(`/#/${t.id}`);
  await expect(page.locator("main h1").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('main [role="status"]:has-text("Loading")')).toHaveCount(0, { timeout: 30_000 });
  await page.waitForTimeout(500);
}

// Runs in the page: Theory formula scrollers (.formula-scroll) that overflow, plus the visible count.
function formulas() {
  const els = [...document.querySelectorAll("main .formula-scroll")].filter((e) => e.getBoundingClientRect().width > 0);
  const over = els
    .map((e) => ({ amount: Math.round(e.scrollWidth - e.clientWidth), at: (e.closest("section")?.querySelector("h2")?.textContent || "").trim().slice(0, 60) }))
    .filter((x) => x.amount > 1);
  return { count: els.length, over };
}

// Runs in the page: open every <details> (Practise answers). Returns the number of details in main.
function openAllDetails() {
  const all = [...document.querySelectorAll("main details")];
  for (const d of all) d.open = true;
  return all.length;
}

// Runs in the page: tab button labels in visible order (empty when the page has one tab or none).
function tabLabels() {
  return [...document.querySelectorAll('main [role="tab"]')].map((b) => b.textContent.trim());
}

async function settle(page, ms = 400) {
  await page.waitForTimeout(ms); // lazy figures mount within one frame or two; 400 ms covers the slow ones
  await expect(page.locator('main [role="status"]:has-text("Loading")')).toHaveCount(0, { timeout: 30_000 });
}

async function snap(page) {
  return { ...(await page.evaluate(audit, { selectors: SELECTORS })), formulas: await page.evaluate(formulas) };
}

// Each tab is activated in turn. Its panel stays mounted after the first visit, so the last state still holds it.
// Per tab: measure as shown ("tab"), then again with every details open ("details").
async function measureStates(page, t) {
  const labels = await page.evaluate(tabLabels);
  const passes = labels.length ? labels : ["page"];
  const tabs = page.locator('main [role="tab"]');
  const states = [];
  for (let i = 0; i < passes.length; i++) {
    if (labels.length) {
      await tabs.nth(i).click();
      await expect(page.locator('main [role="tabpanel"]:not([hidden]) h2').first()).toBeVisible({ timeout: 10_000 });
    }
    await settle(page);
    states.push({ tab: passes[i], phase: "tab", ...(await snap(page)) });
    await page.evaluate(openAllDetails);
    await settle(page, 250);
    states.push({ tab: passes[i], phase: "details", ...(await snap(page)) });
  }
  return states;
}

const SHOTS = process.env.AUDIT_SHOTS ? JSON.parse(process.env.AUDIT_SHOTS) : null;

if (!SHOTS) {
  test.describe.configure({ mode: "parallel" });
  for (const w of VIEWPORTS) {
    for (const state of STATES) {
      test(`audit ${w.width}x${w.height} rail=${state}`, async ({ page }) => {
        test.setTimeout(60 * 60_000);
        await seedStorage(page.context(), { "nlp.rail": state });
        await page.setViewportSize(w);
        const out = [];
        for (const t of TARGETS) {
          try {
            await open(page, t);
            const h1 = (await page.locator("main h1").first().textContent()).trim().slice(0, 60);
            out.push({ page: t.id, kind: t.kind, h1, states: await measureStates(page, t) });
          } catch (e) {
            out.push({ page: t.id, kind: t.kind, error: String(e.message).split("\n")[0].slice(0, 160) });
          }
        }
        mkdirSync(OUT, { recursive: true });
        writeFileSync(`${OUT}/${w.width}x${w.height}-${state}.json`, JSON.stringify({ skippedUnbuilt, results: out }, null, 1));
        expect(out.length).toBe(TARGETS.length);
      });
    }
  }
} else {
  test("screenshots of worst offenders at 1366x768", async ({ browser }) => {
    test.setTimeout(20 * 60_000);
    mkdirSync(OUT, { recursive: true });
    for (const s of SHOTS) {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await seedStorage(ctx, { "nlp.rail": s.state });
      const page = await ctx.newPage();
      await open(page, { id: s.page, title: s.title });
      await page.evaluate(audit, { selectors: SELECTORS, pick: s.index });
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${OUT}/${s.page}-${s.state}-${s.index}.png` });
      await ctx.close();
    }
  });
}
