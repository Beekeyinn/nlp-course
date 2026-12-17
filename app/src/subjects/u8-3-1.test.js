// 8.3.1 binding, content, compute, typed-literal guard (R38), data-driven inputs.
import { render } from "@testing-library/react";
import katex from "katex";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-3-1.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { Check } from "../sections/Check.jsx";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-3-1.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n, t } = values;
const near = (a, b) => expect(a).toBeCloseTo(b, 12);

// Rendered length as option-length.test.js counts it: TeX names stay words, other commands are one glyph.
const FN = /^(tanh|sinh|cosh|sin|cos|tan|exp|log|ln|max|min|argmax|argmin|softmax|lim|det|arg|Pr|text|mathrm|mathbf|operatorname)$/;
const texLen = (tex) =>
  tex
    .replace(/\\[,;:!]/g, "")
    .replace(/\\(text|mathrm|mathbf|operatorname)\s*\{([^{}]*)\}/g, "$2")
    .replace(/\\([A-Za-z]+)/g, (_, w) => (FN.test(w) ? w : "x"))
    .replace(/[_^{}\\]/g, "").length;
const visibleLength = (s) => splitMath(s).reduce((k, p) => k + (p.math ? texLen(p.text) : p.text.length), 0);

// closed forms by hand, not read back from core
const OVERALL = (900 * 0.95 + 100 * 0.5) / 1000; // 0.905
const ALT = { mean: (0.96 + 0.6) / 2, large: 0.96, gap: 0.96 - 0.6, right: (800 * 0.96 + 200 * 0.6) / 1000 };

describe("binding: the worked test set", () => {
  it("the drop is 0.14 and 0.1522 of the clean score, 15.2 percent", () => {
    near(values.drop.absolute, 0.14);
    near(values.drop.relative, 0.14 / 0.92);
    expect(n.drop.absolute).toBe("0.14");
    expect(f.drop.relative).toBe("0.1522");
    expect(t.relative).toBe("15.2 percent");
  });

  it("the slices give 855 and 50 correct, 45 and 50 wrong, overall 0.905", () => {
    expect(values.correct).toEqual([855, 50]);
    expect(values.errors).toEqual([45, 50]);
    expect(values.errTotal).toBe(95);
    expect(values.cases).toBe(1000);
    near(values.overall, OVERALL);
    expect(n.overall).toBe("0.905");
  });

  it("the rare slice is 10 percent of the cases and 52.6 percent of the errors", () => {
    near(values.caseShare, 0.1);
    near(values.errShare, 50 / 95);
    near(values.errShareCommon, 45 / 95);
    near(values.errShare + values.errShareCommon, 1);
    expect(t.caseShare).toBe("10 percent");
    expect(t.errShare).toBe("52.6 percent");
    expect(f.errShare).toBe("0.5263");
    expect(f.errShareCommon).toBe("0.4737");
    expect(t.rareWrong).toBe("50 percent");
  });

  it("the typo edits are named from the data: great to graet, love to lvoe", () => {
    expect(t.edit).toEqual(["great to graet", "love to lvoe"]);
  });

  it("every number in the bound values is finite", () => {
    for (const x of rawLeaves(values)) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("binding: the slider grid", () => {
  const { grid, size, acc } = values.slider;

  it("is 6 sizes by 11 accuracies, every error count is whole, and it starts on the worked slices", () => {
    expect(grid).toHaveLength(6);
    for (const row of grid) expect(row).toHaveLength(11);
    for (const c of grid.flat()) {
      expect(Number.isInteger(c.errRare), `${c.size} at ${c.acc}`).toBe(true);
      expect(Number.isInteger(c.errTotal), `${c.size} at ${c.acc}`).toBe(true);
    }
    expect(size.startAt).toBe(1);
    expect(acc.startAt).toBe(5);
    near(grid[size.startAt][acc.startAt].overall, OVERALL);
    expect(grid[size.startAt][acc.startAt].errRare).toBe(50);
  });

  it("every cell equals the closed form: common cases at 0.95 plus rare cases at its accuracy", () => {
    for (const row of grid) {
      for (const c of row) {
        near(c.overall, ((1000 - c.size) * 0.95 + c.size * c.acc) / 1000);
        near(c.errRare, c.size * (1 - c.acc));
        near(c.errTotal, (1000 - c.size) * 0.05 + c.size * (1 - c.acc));
        near(c.errShare, c.errRare / c.errTotal);
        near(c.caseShare, c.size / 1000);
        near(c.gap, c.overall - c.acc);
      }
    }
  });

  it("the corners: no rare cases gives the common accuracy, a rare half at 0 gives 0.475", () => {
    near(grid[0][0].overall, 0.95);
    near(grid[0][10].overall, 0.95);
    near(grid[5][0].overall, 0.475);
    expect(grid[0][5].t.errShare).toBe("0 percent");
  });

  it("a position with no errors at all throws, so a share is never 0 over 0", () => {
    const d = structuredClone(subject);
    d.data.slices[0].accuracy = 1;
    expect(() => bind(d)).toThrow(/no errors/);
  });

  it("a worked slice that is not a slider step throws", () => {
    const d = structuredClone(subject);
    d.data.slices = [{ name: "common", cases: 925, accuracy: 0.95 }, { name: "rare", cases: 75, accuracy: 0.5 }];
    expect(() => bind(d)).toThrow(/slider step/);
  });
});

describe("compute question (Check index 2)", () => {
  const cq = subject.check[2];

  it("is the one compute question, with its answer at index 3", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(3);
  });

  it("input is the alternative slices, not the worked ones", () => {
    expect(compute.input).toEqual({ common: "800 cases at 0.96", rare: "200 cases at 0.6" });
    expect(Object.values(compute.input).join(" ")).not.toContain("900");
  });

  it("options are the plain mean, the large slice, the gap and the weighted overall, in key order", () => {
    expect(compute.optionKeys).toEqual(["mean", "large", "gap", "right"]);
    near(compute.options[0], ALT.mean);
    near(compute.options[1], ALT.large);
    near(compute.options[2], ALT.gap);
    near(compute.options[3], ALT.right);
  });

  it("every option prints distinct, the key is 0.8880, and its why prints it", () => {
    const shown = compute.options.map((x) => (Number.isInteger(x) ? String(x) : x.toFixed(4)));
    expect(shown).toEqual(["0.7800", "0.9600", "0.3600", "0.8880"]);
    expect(new Set(shown).size).toBe(4);
    const why = fill(cq.why[3], { ...values, input: compute.input });
    expect(why).toContain("0.8880");
    expect(why).toContain("800 × 0.96 = 768");
    expect(why).toContain("200 × 0.6 = 120");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "8.3.1")).toEqual([]);
  });

  it("the real Check strip reads 'common slice = 800 cases at 0.96' and 'rare slice = 200 cases at 0.6'", () => {
    const { container } = render(createElement(Check, { questions: subject.check, values, compute }));
    const spans = [...container.querySelectorAll(".check-input span")].map((x) => x.textContent);
    expect(spans).toEqual(["common slice = 800 cases at 0.96", "rare slice = 200 cases at 0.6"]);
  });

  it("a changed data.alt moves every option", () => {
    const d = structuredClone(subject);
    d.data.alt.slices = [{ name: "common", cases: 600, accuracy: 0.9 }, { name: "rare", cases: 400, accuracy: 0.5 }];
    const b = bind(d);
    near(b.compute.options[0], 0.7);
    near(b.compute.options[1], 0.9);
    near(b.compute.options[2], 0.4);
    near(b.compute.options[3], 0.74);
    expect(b.compute.input.common).toBe("600 cases at 0.9");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions with answers 1, 2, 3, 0, 2 and no all-of-the-above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 3, 0, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each question's Correct entry sits at its answer index; every other entry says Not correct", () => {
    subject.check.forEach((q, i) => {
      expect(q.why, `check ${i}`).toHaveLength(4);
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} why ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} why ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("no keyed option is guessable by length: at most 1.25 times the mean of the others and 10 percent over the longest", () => {
    const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
    let checked = 0;
    subject.check.forEach((q, i) => {
      if (q.compute === true) return;
      checked += 1;
      const lens = q.options.map((o) => visibleLength(fill(o, values)));
      const others = lens.filter((_, j) => j !== q.answer);
      expect(lens[q.answer] / mean(others), `Q${i + 1} ratio`).toBeLessThanOrEqual(1.25);
      expect(lens[q.answer] / Math.max(...others), `Q${i + 1} lead`).toBeLessThanOrEqual(1.1);
    });
    expect(checked).toBe(4);
  });

  it("the Check does not repeat 8.3.2: no fairness, parity or model-card wording", () => {
    expect(JSON.stringify(subject.check)).not.toMatch(/fair|parity|model card|four-fifths|base rate/i);
  });

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const x of texts(subject).filter((s) => s.key !== "formula")) {
      const out = fill(x.s, valsForPath(x.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, x.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the Intuition text is at most 80 words and prints the worked numbers", () => {
    const filled = fill(subject.intuition.text, values);
    expect(filled.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
    expect(filled).toContain("900 cases score 0.95 and 100 score 0.5, giving 0.905");
    expect(filled).toContain("a slice that gets 50 percent of its cases wrong");
    expect(filled).toContain("10 percent of the cases but 52.6 percent of the errors");
  });

  it("workItOut is a calc with seven steps; seeIt has seven captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(7);
    expect(subject.seeIt.steps).toHaveLength(7);
    for (const st of subject.seeIt.steps) expect(st.caption.trim().endsWith(".")).toBe(true);
  });

  it("the digit rule: no calc string types a number longer than one character", () => {
    for (const s of subject.workItOut.steps) {
      const typed = s.calc.replace(/\{\{[^}]*\}\}/g, "#");
      expect(typed.match(/\d{2,}|\d\.\d/g) ?? [], s.label).toEqual([]);
    }
  });

  it("the worked steps print the right numbers", () => {
    const calc = (i) => fill(subject.workItOut.steps[i].calc, values);
    expect(calc(2)).toBe("drop = 0.92 - 0.78 = 0.14");
    expect(calc(3)).toBe("relative drop = 0.14 / 0.92 = 0.1522, or 15.2 percent");
    expect(calc(4)).toBe("common: 900 × 0.95 = 855\nrare: 100 × 0.5 = 50");
    expect(calc(5)).toBe("(855 + 50) / 1000 = 0.905");
    expect(calc(6)).toContain("errors: 900 - 855 = 45 and 100 - 50 = 50");
    expect(calc(6)).toContain("50 / 95 = 0.5263 of the errors");
  });

  it("the See-it captions fill to the worked story", () => {
    const cap = (i) => fill(subject.seeIt.steps[i].caption, values);
    expect(cap(0)).toBe("Run the model on the clean test set: accuracy 0.92.");
    expect(cap(1)).toContain("great to graet");
    expect(cap(3)).toBe("Subtract: the drop is 0.92 - 0.78 = 0.14, which is 15.2 percent of the clean score.");
    expect(cap(5)).toContain("(855 + 50) / 1000 = 0.905");
    expect(cap(6)).toBe("Keep the 95 failing cases as a regression suite: 50 of them come from the rare slice.");
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const x of texts(subject)) {
      const vals = valsForPath(x.path, subject, bound);
      if (x.key === "formula") {
        expect(() => render(fill(x.s, vals), true), x.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(x.s, vals))) {
        if (p.math) expect(() => render(p.text, false), `${x.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("the formula and its symbols speak without a backslash", () => {
    const item = subject.theory.find((x) => x.formula !== undefined);
    expect(speakTex(item.formula)).not.toMatch(/\\/);
    for (const s of item.symbols) expect(speakTex(s.sym.slice(1, -1))).not.toMatch(/\\/);
  });

  it("no source wording on any visible string or bound value", () => {
    expect(JSON.stringify(subject)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(subject)).not.toMatch(EXAM_REF);
    expect(JSON.stringify(bound)).not.toMatch(SLIDE_REF);
    expect(JSON.stringify(bound)).not.toMatch(EXAM_REF);
  });

  it("no raw TeX outside $...$ in any prose string", () => {
    for (const x of texts(subject)) {
      if (x.key === "formula") continue;
      const plain = x.s.replace(/\{\{[^}]*\}\}/g, "#").replace(/\$[^$]*\$/g, " ");
      expect(plain, x.path).not.toMatch(/[\\^_]/);
      expect(plain, x.path).not.toMatch(/\$/);
    }
  });

  it("has no exam and no trainer: the curriculum gives this subject theory only", () => {
    expect(subject.exam).toBeUndefined();
    expect(subject.trainer).toBeUndefined();
  });
});

describe("theory: formula, symbols, table, Remember, reactOnly order", () => {
  const labels = subject.theory.map((x) => x.label);

  it("six old items, then two reactOnly items in order: table, Remember", () => {
    expect(subject.theory).toHaveLength(8);
    expect(subject.theory.slice(0, 6).every((x) => !x.reactOnly)).toBe(true);
    expect(subject.theory.slice(6).every((x) => x.reactOnly === true)).toBe(true);
    expect(labels.slice(6)).toEqual(["Behavioural tests compared", "Remember"]);
  });

  it("two formulas (the drop, the overall accuracy; the second also names the slice index), each with its In words line and symbols; every symbol is in the formula, at most 20 words each, lines under 60 characters", () => {
    const formulas = subject.theory.filter((x) => x.formula !== undefined);
    expect(formulas.map((x) => x.label)).toEqual(["Measure the drop", "Error analysis and slices"]);
    expect(formulas.map((x) => x.symbols.length)).toEqual([4, 4]);
    for (const item of formulas) {
      expect(item.inWords).toMatch(/\S/);
      for (const s of item.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(item.formula.includes(s.sym.slice(1, -1).replace(/\\\\/g, "\\")), s.sym).toBe(true);
        expect(s.means.trim().split(/\s+/).length).toBeLessThanOrEqual(20);
      }
      for (const line of item.formula.split("\\qquad")) expect(line.trim().length).toBeLessThan(60);
    }
  });

  it("the overall-accuracy formula weights each slice by its cases: (855 + 50) / 1000 = 0.905", () => {
    const item = subject.theory.find((x) => x.label === "Error analysis and slices");
    expect(item.formula).toContain("\\sum_k n_k\\,a_k");
    expect(item.formula).toContain("\\sum_k n_k");
    expect((900 * 0.95 + 100 * 0.5) / 1000).toBeCloseTo(0.905, 12);
  });

  it("the table: one owner, five columns, three rows, no digits in the cells", () => {
    const owners = subject.theory.filter((x) => x.table !== undefined);
    expect(owners.map((x) => x.label)).toEqual(["Behavioural tests compared"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(5);
    expect(rows.map((r) => r[0])).toEqual(["Minimum functionality", "Invariance", "Directional expectation"]);
    for (const r of rows) {
      expect(r).toHaveLength(cols.length);
      expect(r.join(" ")).not.toMatch(/\d|\{\{/);
    }
  });

  it("Remember is last, six points, 60 words or fewer, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points.length).toBeGreaterThanOrEqual(4);
    expect(last.points.length).toBeLessThanOrEqual(6);
    expect(last.points.join(" ").split(/\s+/).length).toBeLessThanOrEqual(60);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((x) => x.label === "Remember")).toHaveLength(1);
  });

  it("the old items keep their order, labels and pitfalls (the old page overrides items 2 and 4 by index)", () => {
    expect(labels.slice(0, 6)).toEqual([
      "Robust means steady under harmless change",
      "How models break",
      "Measure the drop",
      "Behavioural tests",
      "Error analysis and slices",
      "Debug the data first",
    ]);
    expect(subject.theory[2].pitfalls).toHaveLength(1);
    expect(subject.theory[4].pitfalls).toHaveLength(1);
    expect(subject.theory[2].points).toHaveLength(4);
    expect(subject.theory[4].points).toHaveLength(4);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const oldText = subject.theory
    .filter((x) => !x.reactOnly)
    .flatMap((x) => [x.inWords ?? "", ...(x.points ?? []), ...(x.pitfalls ?? []).flatMap((p) => [p.lead, p.text])])
    .join("\n");
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
  const D = subject.data;
  const LITERALS = [
    ["0.92", D.drop.clean, 0.92],
    ["0.78", D.drop.perturbed, 0.78],
    ["0.14", values.drop.absolute, 0.14],
    ["15.2", Math.round(values.drop.relative * 1000) / 10, 15.2],
    ["900", D.slices[0].cases, 900],
    ["0.95", D.slices[0].accuracy, 0.95],
    ["100", D.slices[1].cases, 100],
    ["0.50", D.slices[1].accuracy, 0.5],
    ["855", values.correct[0], 855],
    ["50", values.correct[1], 50],
    ["1000", values.cases, 1000],
    ["0.905", values.overall, 0.905],
  ];

  it("every typed number equals its data field or computed value", () => {
    for (const [lit, bound2, closed] of LITERALS) {
      expect(Math.abs(bound2 - Number(lit)), lit).toBeLessThan(1e-9);
      expect(Math.abs(closed - Number(lit)), lit).toBeLessThan(1e-9);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("no other number appears in the old prose", () => {
    const known = new Set(LITERALS.map((r) => r[0]));
    expect(found.filter((x) => !known.has(x))).toEqual([]);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed worked drop moves the drop and its words", () => {
    const d = structuredClone(subject);
    d.data.drop = { clean: 0.9, perturbed: 0.6 };
    const b = bind(d);
    near(b.values.drop.absolute, 0.3);
    expect(b.values.t.relative).toBe("33.3 percent");
  });

  it("a rare slice at 0.6 is 40 percent wrong, not 60", () => {
    const d = structuredClone(subject);
    d.data.slices[1].accuracy = 0.6;
    const b = bind(d);
    expect(b.values.t.rareWrong).toBe("40 percent");
    expect(b.values.errors[1]).toBe(40);
  });

  it("a typo example that is not one edited word throws", () => {
    const d = structuredClone(subject);
    d.data.typo[0].typo = d.data.typo[0].clean;
    expect(() => bind(d)).toThrow(/not one edited word/);
  });
});

describe("registry wiring", () => {
  it("u8-3-1 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u8-3-1");
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("the last step also prints the common slice's share of the errors", () => {
    expect(filled(subject.workItOut.steps[6].calc)).toContain("common slice: 45 / 95 = 0.4737 of the errors");
  });
});
