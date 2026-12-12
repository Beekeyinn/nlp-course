// Pedagogy lint per built module: word budgets, template order, data-flow, "In words:" lines, visuals, sources.
import { expect, test } from "@playwright/test";
import { listModules } from "../lib/modules.js";
import { openModule } from "../lib/e2e.js";

const PROSE_BUDGET = 350;
const INTUITION_MAX = 80;
const ORDER = ["idea", "lab", "dataflow", "stepper", "theory", "exam", "trainer", "pitfalls", "cyu", "python", "research"];
const REQUIRED = ["idea", "lab", "stepper", "theory", "exam", "trainer", "pitfalls", "cyu", "python", "research"];
const COLLAPSED = ["python", "research"];
// ids whose architecture or pipeline needs a data-flow animation (brief's DATA-FLOW list)
const DATAFLOW_IDS = ["attention", "lstm", "embeddings", "tfidf-ngrams", "preprocessing", "evaluation", "foundation-rag"];

for (const m of listModules()) {
  const run = m.built ? test : test.skip;
  run(m.built ? `${m.id}: pedagogy lint` : `${m.id}: SKIPPED, ${m.skip}`, async ({ page }) => {
    test.setTimeout(180_000); // every data-flow box is opened and closed
    const id = m.id;
    const root = `#module-${id}`;
    await openModule(page, id);

    // (a) word budgets: closed <details>, KaTeX, captions, labels excluded
    const words = await page.evaluate((rootSel) => {
      const EXCL = ".katex, figcaption, [data-caption], label";
      const count = (el) => {
        const c = el.cloneNode(true);
        c.querySelectorAll(EXCL).forEach((n) => n.remove());
        return (c.textContent.match(/\S+/g) || []).length;
      };
      const r = document.querySelector(rootSel);
      const prose = [...r.querySelectorAll("[data-prose]")].filter((el) => !el.closest("details:not([open])"));
      return {
        prose: prose.reduce((sum, el) => sum + count(el), 0),
        intuition: [...r.querySelectorAll("[data-intuition]")].map(count),
      };
    }, root);
    expect.soft(words.prose, `${id}: visible prose is ${words.prose} words, budget ${PROSE_BUDGET}`).toBeLessThanOrEqual(PROSE_BUDGET);
    words.intuition.forEach((n, i) =>
      expect.soft(n, `${id}: intuition box ${i + 1} is ${n} words, max ${INTUITION_MAX}`).toBeLessThanOrEqual(INTUITION_MAX),
    );

    // (b) template order, required sections, collapsed python/research
    const secs = await page.evaluate((rootSel) => {
      return [...document.querySelector(rootSel).querySelectorAll("[data-section]")].map((el) => {
        const d = el.closest("details");
        return { id: el.dataset.section, closed: Boolean(d) && !d.open };
      });
    }, root);
    const seen = secs.map((s) => s.id);
    const known = seen.filter((s) => ORDER.includes(s));
    const idx = known.map((s) => ORDER.indexOf(s));
    const inOrder = idx.every((v, i) => i === 0 || v > idx[i - 1]);
    expect.soft(seen.length === known.length && inOrder, `${id}: sections out of contract order or unknown: ${seen.join(" > ")}`).toBe(true);
    const required = [...REQUIRED, ...(DATAFLOW_IDS.includes(id) ? ["dataflow"] : [])];
    const missing = required.filter((s) => !seen.includes(s));
    expect.soft(missing, `${id}: ${missing.length} required section(s) missing: ${missing.join(", ")}`).toEqual([]);
    for (const s of secs.filter((x) => COLLAPSED.includes(x.id))) {
      expect.soft(s.closed, `${id}: section ${s.id} must start collapsed (closed <details>)`).toBe(true);
    }

    // (b2) data-flow, all modules: boxes, labels, caption per root; then open every box (panel closed between).
    const df = page.locator(`${root} [data-dataflow]`);
    const dfCount = await df.count();
    if (DATAFLOW_IDS.includes(id)) expect.soft(dfCount, `${id}: ${dfCount} [data-dataflow] root(s), need >=1`).toBeGreaterThan(0);
    for (let i = 0; i < dfCount; i++) {
      const d = df.nth(i);
      const boxes = d.locator("button[data-df-box]");
      const nBoxes = await boxes.count();
      const shapes = await d.locator("[data-shape]").count();
      const caps = await d.locator("[data-df-caption]").count();
      expect.soft(nBoxes, `${id}: dataflow ${i + 1} has ${nBoxes} button[data-df-box], need >=1`).toBeGreaterThan(0);
      expect.soft(shapes, `${id}: dataflow ${i + 1} has ${shapes} [data-shape] labels, need >=1`).toBeGreaterThan(0);
      expect.soft(caps, `${id}: dataflow ${i + 1} has ${caps} [data-df-caption], need >=1`).toBeGreaterThan(0);

      for (let j = 0; j < nBoxes; j++) {
        const box = boxes.nth(j);
        const where = `${id}: dataflow ${i + 1} box ${j + 1} "${((await box.textContent()) ?? "").trim()}"`;
        // Some flows sit in collapsed <details>; open them so the box is clickable (same as dynamic.spec.js).
        await box.evaluate((el) => {
          for (let d = el.closest("details:not([open])"); d; d = el.closest("details:not([open])")) d.open = true;
        });
        await box.click();
        const panel = d.locator(".df-panel:not([hidden])");
        const opened = await panel.waitFor({ state: "visible", timeout: 3_000 }).then(() => true, () => false);
        if (!opened) {
          expect.soft(false, `${where}: click did not open a .df-panel`).toBe(true);
          continue;
        }
        const info = await panel.evaluate((p) => {
          const shown = (el) => {
            const c = el.cloneNode(true);
            c.querySelectorAll("annotation, .katex-mathml").forEach((n) => n.remove());
            return c.textContent.replace(/\s+/g, " ").trim();
          };
          const f = p.querySelector(".formula");
          const next = f?.nextElementSibling;
          return {
            hasFormula: Boolean(f),
            inWords: next && next.classList.contains("in-words") ? next.textContent.trim() : null,
            text: shown(p),
          };
        });
        expect.soft(info.hasFormula, `${where}: panel has no .formula`).toBe(true);
        expect
          .soft(info.inWords !== null && !/^In words:\s*—?\s*$/.test(info.inWords), `${where}: "In words" missing or only "In words: —" (got "${info.inWords}")`)
          .toBe(true);
        expect.soft(/\bNaN\b|\bundefined\b/.test(info.text), `${where}: panel text has NaN/undefined: "${info.text.slice(0, 160)}"`).toBe(false);
        await panel.locator(".df-pn-head button").click(); // Close
        await expect.soft(panel, `${where}: panel did not close`).toBeHidden();
      }
    }

    // (c) every .formula is followed by a .in-words sibling starting "In words:"
    const formulas = await page.evaluate((rootSel) => {
      return [...document.querySelector(rootSel).querySelectorAll(".formula")].map((el) => {
        const n = el.nextElementSibling;
        return Boolean(n) && n.classList.contains("in-words") && /^In words:/.test(n.textContent.trim());
      });
    }, root);
    const badFormulas = formulas.filter((ok) => !ok).length;
    expect.soft(badFormulas, `${id}: ${badFormulas} of ${formulas.length} .formula block(s) lack a following "In words:" line`).toBe(0);

    // (d) at least 3 visuals that have content: an svg, canvas, table, or at least one [data-output]
    const visuals = await page
      .locator(`${root} [data-visual]`)
      .evaluateAll((els) => els.filter((el) => el.querySelector("svg, canvas, table, [data-output]")).length);
    const totalVisuals = await page.locator(`${root} [data-visual]`).count();
    expect
      .soft(visuals, `${id}: ${visuals} of ${totalVisuals} [data-visual] element(s) have content (svg/canvas/table/[data-output]), need >=3`)
      .toBeGreaterThanOrEqual(3);

    // (e) source citation in the theory section, non-empty
    const sources = await page.locator(`${root} [data-section="theory"] [data-source]`).allTextContents();
    expect.soft(sources.length, `${id}: ${sources.length} [data-source] in theory section, need >=1`).toBeGreaterThan(0);
    const emptySources = sources.filter((t) => !t.trim()).length;
    expect.soft(emptySources, `${id}: ${emptySources} empty [data-source] in theory section`).toBe(0);
  });
}
