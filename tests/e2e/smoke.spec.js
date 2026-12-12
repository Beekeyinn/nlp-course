// Smoke per built module: no console/page errors, no NaN/undefined text, KaTeX renders; attention golden values present.
import { expect, test } from "@playwright/test";
import { listModules } from "../lib/modules.js";
import { openModule } from "../lib/e2e.js";

// Bugs anywhere visible: prose may mention NaN or Infinity, but never these.
const ALWAYS_BAD = /\bundefined\b|\[object Object\]/;
// Bugs only inside computed-value elements (prose may teach "softmax over -inf gives NaN").
const COMPUTED_BAD = /\bNaN\b|\bInfinity\b|\bundefined\b|\[object Object\]/;
const COMPUTED_SELECTOR = "[data-output], [data-golden], [data-shape], [data-output] .katex, .grid td"; // heatmaps render as table.grid

// format.js renders NaN as "—", Infinity as "∞", and span.nan for missing values. Opt-out: data-allow-na (self or ancestor).
const NA_OPT_OUT = "[data-allow-na]";

// [data-golden] key -> numbers its text must contain (U+2212 minus is normalised to "-")
const ATTENTION_GOLDEN = [
  ["q1-weights", ["0.6698", "0.3302"]],
  ["q1-output-exact", ["2.3395", "2.6605"]],
  ["q1-output-hand", ["2.3396", "2.6604"]],
  ["q2-pe", ["0.9093", "-0.4161", "0.0200", "0.9998"]],
  ["q3-concat", ["3", "9"]],
];

const GOLDEN_TOL = 1e-4;

// Every number in text, including negatives and exponents ("1e-5"); U+2212 minus already normalised.
const extractNumbers = (text) => (text.match(/-?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) ?? []).map(Number);

// Numeric match: some extracted number lies within GOLDEN_TOL of the expected value ("3.5" does not satisfy 3).
const hasNumber = (nums, expected) => nums.some((x) => Math.abs(x - Number(expected)) <= GOLDEN_TOL);

for (const m of listModules()) {
  const run = m.built ? test : test.skip;
  run(m.built ? `${m.id}: smoke` : `${m.id}: SKIPPED, ${m.skip}`, async ({ page }) => {
    const problems = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(`console error: ${msg.text()}`);
    });
    page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));

    await openModule(page, m.id);
    expect.soft(problems, `${m.id}: ${problems.length} console/page error(s)`).toEqual([]);

    const badLines = (await page.locator("main").innerText()).split("\n").filter((l) => ALWAYS_BAD.test(l));
    expect.soft(badLines, `${m.id}: ${badLines.length} visible line(s) match undefined/[object Object]`).toEqual([]);

    const computed = await page
      .locator("main")
      .locator(COMPUTED_SELECTOR)
      .evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).map((e) => e.innerText));
    const badComputed = computed.filter((t) => COMPUTED_BAD.test(t));
    expect.soft(badComputed, `${m.id}: ${badComputed.length} visible computed value(s) show NaN/Infinity/undefined`).toEqual([]);

    // Missing markers in outputs/goldens, incl. closed panels. Strip KaTeX MathML (TeX source holds \text{—}).
    const naBad = await page.locator(`#module-${m.id} [data-output], #module-${m.id} [data-golden]`).evaluateAll((els, optOut) => {
      const shown = (el) => {
        const c = el.cloneNode(true);
        c.querySelectorAll("annotation, .katex-mathml").forEach((n) => n.remove());
        return c.textContent.replace(/\s+/g, " ").trim();
      };
      const where = (el) => el.closest("[data-visual]")?.dataset.visual ?? el.closest("[data-section]")?.dataset.section ?? "root";
      const out = [];
      for (const el of els) {
        if (el.closest(optOut)) continue;
        const t = shown(el);
        const nan = el.matches(".nan") || el.querySelector(".nan");
        if (/[—∞]/.test(t) || nan) out.push(`${el.tagName.toLowerCase()} in ${where(el)}: "${t.slice(0, 120)}"${nan ? " (.nan)" : ""}`);
      }
      return out;
    }, NA_OPT_OUT);
    expect.soft(naBad, `${m.id}: ${naBad.length} output/golden value(s) show a missing marker (—, ∞ or .nan)`).toEqual([]);

    const katexErr = await page.locator(`#module-${m.id} .katex-error`).count();
    expect.soft(katexErr, `${m.id}: ${katexErr} .katex-error node(s)`).toBe(0);
    const katexOk = await page.locator(`#module-${m.id} .katex`).count();
    expect.soft(katexOk, `${m.id}: no KaTeX rendered`).toBeGreaterThan(0);

    if (m.id === "attention") {
      for (const [key, needles] of ATTENTION_GOLDEN) {
        const loc = page.locator(`#module-attention [data-golden="${key}"]`);
        const n = await loc.count();
        expect.soft(n, `attention: [data-golden="${key}"] missing`).toBeGreaterThan(0);
        if (n === 0) continue;
        const text = (await loc.first().textContent()).replace(/−/g, "-");
        const nums = extractNumbers(text);
        for (const needle of needles) {
          expect.soft(hasNumber(nums, needle), `attention: [data-golden="${key}"] text "${text.trim()}" lacks ${needle}`).toBe(true);
        }
      }
    }
  });
}
