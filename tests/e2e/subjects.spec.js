// Subject and Check pages of every built unit (manifest: js/curriculum.js). Errors, parts, beats, slide-reference lint, check questions, scroll sync.
import { expect, test } from "@playwright/test";
import { checkPages, subjectPages } from "../lib/modules.js";
import { openModule } from "../lib/e2e.js";
import { expandReveals, rawTexLines, refHits, refLines, visibleText } from "../lib/patterns.js";

// Bugs anywhere in a subject page's visible text.
const BAD_TEXT = /\bNaN\b|\bundefined\b|\[object Object\]/;

function collectProblems(page) {
  const problems = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console error: ${msg.text()}`);
  });
  page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
  return problems;
}

// A page that failed to mount shows a .state-box.is-error (or a figure error inside a pane): fail on either.
async function openPage(page, id) {
  await openModule(page, id);
  await expect(page.locator(".state-box.is-error"), `${id}: error state shown`).toHaveCount(0);
}

const SUBJECTS = subjectPages();
const CHECKS = checkPages();

test.describe("subject pages", () => {
  for (const s of SUBJECTS) {
    test(`${s.id} ${s.title}: no errors, parts in manifest order, no pitfalls part, no empty beat`, async ({ page }) => {
      const problems = collectProblems(page);
      await openPage(page, s.id);
      expect(problems, `${s.id}: console/page errors`).toEqual([]);

      const h1 = ((await page.locator("main h1").first().textContent()) ?? "").trim();
      expect(h1, `${s.id}: h1 is empty`).not.toBe("");

      const bad = (await page.locator("main").innerText()).split("\n").filter((line) => BAD_TEXT.test(line));
      expect(bad, `${s.id}: ${bad.length} line(s) in main show NaN, undefined or [object Object]`).toEqual([]);

      const parts = await page.locator(`#module-${s.id} [data-section]`).evaluateAll((els) => els.map((e) => e.dataset.section));
      expect(parts, `${s.id}: parts in order`).toEqual(s.parts);
      expect(parts, `${s.id}: Theory is required`).toEqual(expect.arrayContaining(["theory"]));
      expect(parts, `${s.id}: no pitfalls part (pitfalls render as callouts in beats)`).not.toContain("pitfalls");

      const pitfallHeadings = await page.locator(`#module-${s.id} [data-section] > h2`).evaluateAll((hs) =>
        hs.map((h) => h.textContent.trim()).filter((t) => /pitfall/i.test(t)),
      );
      expect(pitfallHeadings, `${s.id}: "Pitfalls" part heading`).toEqual([]);

      const emptyBeats = await page.locator(`#module-${s.id} .beat-text`).evaluateAll((els) => els.filter((e) => !e.textContent.trim()).length);
      expect(emptyBeats, `${s.id}: ${emptyBeats} empty .beat-text`).toBe(0);
      const bareWithText = await page.locator(`#module-${s.id} li[data-bare] .beat-text`).count();
      expect(bareWithText, `${s.id}: beat marked data-bare still renders .beat-text`).toBe(0);

      const panes = await page.locator(`#module-${s.id} [data-section]`).evaluateAll((els) =>
        els.map((e) => ({ part: e.dataset.section, pane: Boolean(e.querySelector(".pane")), beats: e.querySelectorAll("[data-beat]").length })),
      );
      for (const p of panes.filter((x) => x.pane)) {
        expect(p.beats, `${s.id}: ${p.part} has a figure pane but no [data-beat]`).toBeGreaterThan(0);
      }
    });

    // Student-facing text must not cite the slides, lectures, class materials or the sample exam. Hidden beats and reveals are opened first.
    test(`${s.id} ${s.title}: visible text has no slide, lecture, class-material or sample-exam reference`, async ({ page }) => {
      await openPage(page, s.id);
      await expandReveals(page, `#module-${s.id}`);
      const text = await visibleText(page);
      const hits = refHits(text);
      expect(hits, `${s.id}: reference in visible text: ${hits.join(", ")} | lines: ${refLines(text).join(" / ")}`).toEqual([]);
    });

    // Raw TeX ($...$ shown as text instead of KaTeX). Hidden beats, details and reveals are opened first.
    test(`${s.id} ${s.title}: no raw TeX in visible text`, async ({ page }) => {
      await openPage(page, s.id);
      await expandReveals(page, `#module-${s.id}`);
      const raw = rawTexLines(await visibleText(page, "main", { math: true }));
      expect(raw, `${s.id}: ${raw.length} line(s) show raw TeX: ${raw.join(" / ")}`).toEqual([]);
    });
  }
});

test.describe("check pages", () => {
  for (const c of CHECKS) {
    test(`${c.id}: at least 5 questions, and a choice answer gives feedback`, async ({ page }) => {
      const problems = collectProblems(page);
      await openPage(page, c.id);

      const count = await page.locator(`#module-${c.id} .chk-q`).count();
      expect(count, `${c.id}: questions rendered`).toBeGreaterThanOrEqual(5);

      const choice = page.locator(`#module-${c.id} .chk-q:has(form.choice)`).first();
      await expect(choice, `${c.id}: no multiple-choice question`).toHaveCount(1);
      await choice.locator(".opt label").first().click();
      await choice.getByRole("button", { name: "Check" }).click();
      await expect(choice.locator(".ck-result"), `${c.id}: no feedback after answering`).toHaveText(/^(Correct|Not yet)\./);

      expect(problems, `${c.id}: console/page errors`).toEqual([]);
    });

    test(`${c.id}: no raw TeX and no slide, lecture, class-material or sample-exam reference after expanding hidden parts`, async ({ page }) => {
      await openPage(page, c.id);
      await expandReveals(page, `#module-${c.id}`);
      const text = await visibleText(page);
      const hits = refHits(text);
      expect(hits, `${c.id}: reference in visible text: ${hits.join(", ")} | lines: ${refLines(text).join(" / ")}`).toEqual([]);
      const raw = rawTexLines(await visibleText(page, "main", { math: true }));
      expect(raw, `${c.id}: ${raw.length} line(s) show raw TeX: ${raw.join(" / ")}`).toEqual([]);
    });
  }
});

test.describe("scroll sync", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("u1-1-1: scrolling the theory text moves the active beat and keeps the pinned figure inside the viewport", async ({ page }) => {
    const id = "u1-1-1";
    await openPage(page, id);
    const theory = page.locator(`#module-${id} [data-section="theory"]`);
    await expect(theory, `${id}: figure not ready`).toHaveAttribute("data-live", "");

    const active = () =>
      page.evaluate((sel) => {
        const li = document.querySelector(`${sel} li[data-active]`);
        return li ? Number(li.dataset.beat) : -1;
      }, `#module-${id} [data-section="theory"]`);

    // Move the text so the first beat is on screen, then scroll with the wheel over the text column.
    await theory.evaluate((el) => el.scrollIntoView({ block: "start" }));
    const start = await active();
    expect(start, `${id}: no beat is active at the start`).toBeGreaterThanOrEqual(0);
    const box = await theory.locator(".part-text").boundingBox();
    expect(box, `${id}: theory text has no box`).not.toBeNull();
    await page.mouse.move(box.x + box.width / 2, 450);
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, 200);
    await expect.poll(active, { message: `${id}: active beat did not move on from ${start}`, timeout: 10_000 }).toBeGreaterThan(start);

    // While the part is pinned (part top above the viewport, part still covering the figure) the figure must sit inside the viewport.
    const rects = () =>
      page.evaluate((sel) => {
        const part = document.querySelector(sel);
        const p = part.getBoundingClientRect();
        const q = part.querySelector(".pane").getBoundingClientRect();
        return { partTop: p.top, partBottom: p.bottom, paneTop: q.top, paneBottom: q.bottom, vh: innerHeight };
      }, `#module-${id} [data-section="theory"]`);
    const nextFrame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    let pinned = 0;
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 250);
      await nextFrame();
      const r = await rects();
      if (r.partTop < 0 && r.partBottom > r.paneBottom) {
        pinned++;
        expect(r.paneTop, `${id}: pinned figure top above the viewport`).toBeGreaterThanOrEqual(0);
        expect(r.paneBottom, `${id}: pinned figure bottom below the viewport`).toBeLessThanOrEqual(r.vh);
      }
    }
    expect(pinned, `${id}: no scroll position with the figure pinned`).toBeGreaterThan(0);
  });
});

test.describe("rendered maths", () => {
  test("u5-3-3: the compute value 10^21 renders as a superscript exponent, not as raw text", async ({ page }) => {
    const id = "u5-3-3";
    await openPage(page, id);
    await expandReveals(page, `#module-${id}`);

    // Deepest element whose text holds the compute sentence (the point itself, not its ancestors).
    const found = await page.evaluate((rootSel) => {
      const els = [...document.querySelectorAll(`${rootSel} p, ${rootSel} li`)].filter(
        (el) => /floating-point operations/.test(el.textContent) && ![...el.children].some((c) => /floating-point operations/.test(c.textContent)),
      );
      return els.map((el) => {
        const sup = [...el.querySelectorAll(".katex .msupsub")].map((s) => s.textContent).join("|");
        const outside = el.cloneNode(true);
        outside.querySelectorAll(".katex").forEach((k) => k.remove());
        return { sup, rawExponent: /10\^\{?21/.test(outside.textContent), text: el.textContent.trim().slice(0, 160) };
      });
    }, `#module-${id}`);

    expect(found.length, `${id}: compute sentence not found`).toBeGreaterThan(0);
    const hit = found.find((f) => f.sup.includes("21")) ?? found[0];
    expect(hit.sup, `${id}: no KaTeX superscript containing 21 near "floating-point operations": ${hit.text}`).toContain("21");
    expect(hit.rawExponent, `${id}: "10^21" shown as raw text outside .katex: ${hit.text}`).toBe(false);
  });
});
