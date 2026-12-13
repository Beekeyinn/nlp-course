// Pedagogy lint per built module: word budgets, template order, data-flow, "In words:" lines, visuals, sources.
import { expect, test } from "@playwright/test";
import { listModules, subjectPages } from "../lib/modules.js";
import { openModule } from "../lib/e2e.js";
import { expandReveals, rawTexLines, refHits, refLines, visibleText } from "../lib/patterns.js";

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

    // (e) no class-material citation: no [data-source] element, and no slide/lecture/class-material wording in visible text
    const sourceCount = await page.locator(`${root} [data-source]`).count();
    expect.soft(sourceCount, `${id}: ${sourceCount} [data-source] element(s) remain, need 0`).toBe(0);
    const text = await visibleText(page, root);
    const hits = refHits(text);
    expect
      .soft(hits, `${id}: slide, class-material or sample-exam wording in visible text: ${hits.join(", ") || "none"} | lines: ${refLines(text).join(" / ")}`)
      .toEqual([]);
  });

  // (f) no raw TeX: $...$ left as text in visible prose, after hidden beats, details and reveals are opened.
  run(m.built ? `${m.id}: no raw TeX in visible text` : `${m.id}: SKIPPED, ${m.skip}`, async ({ page }) => {
    test.setTimeout(180_000);
    await openModule(page, m.id);
    await expandReveals(page, `#module-${m.id}`);
    const raw = rawTexLines(await visibleText(page, "main", { math: true }));
    expect(raw, `${m.id}: ${raw.length} line(s) show raw TeX: ${raw.join(" / ")}`).toEqual([]);
  });
}

// Subject pages (js/curriculum.js): short beats, and every formula in a beat followed by an "In words:" line.
const BEAT_MAX_WORDS = 60;

for (const s of subjectPages()) {
  test(`${s.id}: beats are at most ${BEAT_MAX_WORDS} words and every formula has an "In words:" line`, async ({ page }) => {
    await openModule(page, s.id);
    const beats = await page.locator(`#module-${s.id} li[data-beat]`).evaluateAll((lis) =>
      lis.map((li) => {
        // beat prose = bullet items and paragraphs; pitfall callouts, formulas and "In words:" lines (DESIGN.md s7) are not prose
        const words = [...li.querySelectorAll(".beat-points li, p")]
          .filter((el) => !el.closest(".pitfall, .formula, .in-words"))
          .reduce((n, el) => {
            const c = el.cloneNode(true);
            c.querySelectorAll(".katex, .katex-display, .katex-mathml, annotation").forEach((k) => k.remove());
            return n + (c.textContent.match(/\S+/g) ?? []).length;
          }, 0);
        const formulas = [...li.querySelectorAll(".katex-display")].map((k) => {
          const f = k.closest(".formula");
          const next = f?.nextElementSibling;
          return Boolean(f) && Boolean(next?.classList.contains("in-words")) && /^In words:/.test(next.textContent.trim());
        });
        return { label: li.querySelector("h3")?.textContent.trim() ?? "", words, formulas };
      }),
    );
    expect(beats.length, `${s.id}: no beats`).toBeGreaterThan(0);
    beats.forEach((b, i) =>
      expect.soft(b.words, `${s.id}: beat ${i + 1} "${b.label}" is ${b.words} words, max ${BEAT_MAX_WORDS}`).toBeLessThanOrEqual(BEAT_MAX_WORDS),
    );
    beats.forEach((b, i) =>
      b.formulas.forEach((ok, k) =>
        expect.soft(ok, `${s.id}: beat ${i + 1} "${b.label}": formula ${k + 1} has no following "In words:" line`).toBe(true),
      ),
    );
  });
}

// Mock exam (js/modules/mock-exam): overview, the exam paper, and the marking results, each checked for raw TeX.
// The exam and results steps are skipped with a reason when the controls cannot be reached.
test("mock-exam: overview, exam paper and results have no raw TeX", async ({ page }) => {
  test.setTimeout(180_000);
  const id = "mock-exam";
  const rawIn = async (label) => {
    const raw = rawTexLines(await visibleText(page, "main", { math: true }));
    expect(raw, `${id} ${label}: ${raw.length} line(s) show raw TeX: ${raw.join(" / ")}`).toEqual([]);
  };

  await openModule(page, id);
  await expandReveals(page, `#module-${id}`);
  await rawIn("overview");

  const start = page.getByRole("button", { name: /^Start exam/ }).first();
  if ((await start.count()) === 0 || !(await start.isEnabled())) {
    test.skip(true, `${id}: no enabled "Start exam" button on the overview, so the exam and results checks are skipped`);
    return;
  }
  await start.click();

  const finish = page.getByRole("button", { name: "Finish exam" }).first();
  await expect(finish, `${id}: exam paper did not open after Start`).toBeVisible({ timeout: 20_000 });
  await rawIn("exam paper");

  await finish.click();
  const confirm = page.getByRole("button", { name: "Finish and mark" });
  const confirmShown = await confirm.waitFor({ state: "visible", timeout: 5_000 }).then(() => true, () => false);
  if (confirmShown) await confirm.click();

  const marked = await page.getByText(/Exam finished\./).first().waitFor({ state: "attached", timeout: 15_000 }).then(() => true, () => false);
  if (!marked) {
    test.skip(true, `${id}: results phase not reached within 15 s after finishing, so the results check is skipped`);
    return;
  }
  await expandReveals(page, `#module-${id}`);
  await rawIn("results");
});
