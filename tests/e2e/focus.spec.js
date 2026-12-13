// Exam focus pages (js/curriculum.js: unitId "focus"): errors, NaN/undefined, slide and sample-exam wording, raw TeX.
// Not covered by subjects.spec.js (subject and Check kinds only) or the module specs (registry modules only).
import { expect, test } from "@playwright/test";
import { pages } from "../../js/curriculum.js";
import { openModule } from "../lib/e2e.js";
import { expandReveals, rawTexLines, refHits, refLines, visibleText } from "../lib/patterns.js";

// Same convention as smoke.spec.js: prose may teach "gives NaN" or "is undefined". [object Object] fails anywhere;
// NaN and undefined fail only inside computed-value elements.
const ANY_BAD = /\[object Object\]/;
const COMPUTED = "[data-output], [data-golden], [data-shape], [data-output] .katex, .grid td";
const COMPUTED_BAD = /\bNaN\b|\bundefined\b/;

const FOCUS = pages.filter((p) => p.unitId === "focus");

function collectProblems(page) {
  const problems = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`console error: ${msg.text()}`);
  });
  page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
  return problems;
}

for (const f of FOCUS) {
  test(`${f.id} ${f.title}: no errors, no NaN/undefined in computed values, no slide or sample-exam reference, no raw TeX`, async ({ page }) => {
    test.setTimeout(120_000);
    const problems = collectProblems(page);
    await openModule(page, f.id);
    await expect(page.locator(".state-box.is-error"), `${f.id}: error state shown`).toHaveCount(0);
    await expandReveals(page, `#module-${f.id}`);

    const text = await visibleText(page);
    const bad = text.split("\n").filter((line) => ANY_BAD.test(line));
    expect(bad, `${f.id}: ${bad.length} line(s) in main show [object Object]`).toEqual([]);
    const computed = await page
      .locator("main")
      .locator(COMPUTED)
      .evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).map((e) => e.innerText));
    const badComputed = computed.filter((t) => COMPUTED_BAD.test(t));
    expect(badComputed, `${f.id}: ${badComputed.length} visible computed value(s) show NaN or undefined`).toEqual([]);

    const hits = refHits(text);
    expect(hits, `${f.id}: reference in visible text: ${hits.join(", ")} | lines: ${refLines(text).join(" / ")}`).toEqual([]);

    const raw = rawTexLines(await visibleText(page, "main", { math: true }));
    expect(raw, `${f.id}: ${raw.length} line(s) show raw TeX: ${raw.join(" / ")}`).toEqual([]);

    expect(problems, `${f.id}: console/page errors`).toEqual([]);
  });
}
