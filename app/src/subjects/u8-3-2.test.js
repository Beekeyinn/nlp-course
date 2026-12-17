// 8.3.2 binding, content, compute, exam, trainer, typed-literal guard (R38), data-driven inputs.
import { render } from "@testing-library/react";
import katex from "katex";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { speakTex, splitMath } from "../../../js/shared/mathtext-core.js";
import { subject } from "../../../js/units/u8/text/u8-3-2.js";
import { validateCompute, validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { Check } from "../sections/Check.jsx";
import { rawLeaves, texts, valsForPath } from "../test/subjectContract.js";
import { expectRegistryWired } from "../test/wiring.js";
import { bind } from "./u8-3-2.js";

const bound = bind(subject);
const { values, compute } = bound;
const { f, n, t } = values;
const near = (a, b, d = 12) => expect(a).toBeCloseTo(b, d);
const words = (s) => s.replace(/\$[^$]*\$/g, " ").split(/\s+/).filter(Boolean).length;
const clone = () => structuredClone(subject);

// Rendered length as option-length.test.js counts it: TeX names stay words, other commands are one glyph.
const FN = /^(tanh|sinh|cosh|sin|cos|tan|exp|log|ln|max|min|argmax|argmin|softmax|lim|det|arg|Pr|text|mathrm|mathbf|operatorname)$/;
const texLen = (tex) =>
  tex
    .replace(/\\[,;:!]/g, "")
    .replace(/\\(text|mathrm|mathbf|operatorname)\s*\{([^{}]*)\}/g, "$2")
    .replace(/\\([A-Za-z]+)/g, (_, w) => (FN.test(w) ? w : "x"))
    .replace(/[_^{}\\]/g, "").length;
const visibleLength = (s) => splitMath(s).reduce((k, p) => k + (p.math ? texLen(p.text) : p.text.length), 0);

// closed forms by hand, never read back from core
const R = ({ tp, fp, fn, tn }) => ({
  n: tp + fp + fn + tn,
  sel: (tp + fp) / (tp + fp + fn + tn),
  tpr: tp / (tp + fn),
  fpr: fp / (fp + tn),
  ppv: tp / (tp + fp),
  base: (tp + fn) / (tp + fp + fn + tn),
});
const EX = { A: { tp: 30, fp: 10, fn: 20, tn: 40 }, B: { tp: 12, fp: 4, fn: 18, tn: 66 } };
const VA = { A: { tp: 40, fp: 20, fn: 10, tn: 30 }, B: { tp: 18, fp: 6, fn: 12, tn: 64 } };
const LN = { A: { tp: 24, fp: 6, fn: 6, tn: 64 }, B: { tp: 12, fp: 8, fn: 8, tn: 72 } };
const FPR_FORCED = (p) => (p / (1 - p)) * 0.8 * (0.2 / 0.8);

describe("binding: the worked tables", () => {
  it("selection 0.4 and 0.16, TPR 0.6 and 0.4, FPR 0.2 and 4/70, PPV 0.75 and 0.75, base rates 0.5 and 0.3", () => {
    const { exam } = values;
    const a = R(EX.A);
    const b = R(EX.B);
    for (const [got, want] of [[exam.rA, a], [exam.rB, b]]) {
      near(got.selection, want.sel);
      near(got.tpr, want.tpr);
      near(got.fpr, want.fpr);
      near(got.ppv, want.ppv);
      near(got.base, want.base);
    }
    expect([exam.rA.yes, exam.rA.pos, exam.rB.yes, exam.rB.pos]).toEqual([40, 50, 16, 30]);
    expect(n.exam.rB.fpr).toBe("0.0571");
    expect(f.exam.rB.fpr).toBe("0.0571");
  });

  it("gaps are A minus B: DP 0.24, EO 0.2, FPR 0.1429, equalised odds 0.2, PP 0, ratio 0.4", () => {
    const g = values.exam.gaps;
    near(g.demographicParity, 0.4 - 0.16);
    near(g.equalOpportunity, 0.6 - 0.4);
    near(g.fprGap, 0.2 - 4 / 70);
    near(g.equalisedOdds, 0.2);
    near(g.predictiveParity, 0);
    near(g.disparateImpact, 0.16 / 0.4);
    expect(n.exam.gaps.demographicParity).toBe("0.24");
    expect(f.exam.gaps.fprGap).toBe("0.1429");
    expect(n.exam.gaps.disparateImpact).toBe("0.4");
  });

  it("only predictive parity holds at 0.05: one of five pass, and the words say which", () => {
    expect(values.exam.passN).toBe(1);
    expect(t.exam.v).toEqual({ dp: "fails", eo: "fails", eodds: "fails", pp: "passes", ff: "fails" });
    expect(t.exam.passes).toBe("predictive parity");
    expect(t.exam.fails).toBe("demographic parity, equal opportunity, equalised odds and the four-fifths rule");
    expect(t.exam.A).toBe("TP 30, FP 10, FN 20, TN 40");
  });

  it("the second pair: DP 0.36, EO 0.2, FPR gap 0.3143, PP -0.0833, base rates 0.5 and 0.3", () => {
    const a = R(VA.A);
    const b = R(VA.B);
    const g = values.variant.gaps;
    near(g.demographicParity, a.sel - b.sel);
    near(g.equalOpportunity, a.tpr - b.tpr);
    near(g.fprGap, a.fpr - b.fpr);
    near(g.predictiveParity, a.ppv - b.ppv);
    expect(n.variant.gaps.predictiveParity).toBe("-0.0833");
    expect([n.variant.rA.base, n.variant.rB.base]).toEqual(["0.5", "0.3"]);
  });

  it("a perfect classifier: selection rates are the base rates 0.5 and 0.2, so DP is 0.3", () => {
    near(values.perfect.rA.selection, 0.5);
    near(values.perfect.rB.selection, 0.2);
    near(values.perfect.gaps.demographicParity, 0.3);
    expect(n.perfect.gaps.demographicParity).toBe("0.3");
  });

  it("the loan problem: DP 0.1, EO 0.2, FPR gap -0.0143, PP 0.2, ratio 0.6667, none holds", () => {
    const a = R(LN.A);
    const b = R(LN.B);
    const g = values.loan.gaps;
    near(g.demographicParity, a.sel - b.sel);
    near(g.equalOpportunity, a.tpr - b.tpr);
    near(g.fprGap, a.fpr - b.fpr);
    near(g.predictiveParity, a.ppv - b.ppv);
    near(g.disparateImpact, b.sel / a.sel);
    expect(values.loan.passN).toBe(0);
    expect(t.loan.passes).toBe("");
    expect(f.loan.gaps.fprGap).toBe("-0.0143");
  });

  it("the forced false positive rates are 0.0857 and 0.3 from p / (1 - p) x TPR x (1 - PPV) / PPV", () => {
    const { imp } = values;
    near(imp.fprA, FPR_FORCED(0.3));
    near(imp.fprB, FPR_FORCED(0.6));
    near(imp.pOdds, 0.25);
    near(imp.oddsA, 0.3 / 0.7);
    near(imp.oddsB, 1.5);
    expect([n.imp.fprA, n.imp.fprB]).toEqual(["0.0857", "0.3"]);
  });

  it("the exam checkers carry the numbers each answer box expects", () => {
    const a = R(EX.A);
    const b = R(EX.B);
    const v = [R(VA.A), R(VA.B)];
    const l = [R(LN.A), R(LN.B)];
    const arr = (got, want) => got.forEach((x, i) => near(x, want[i]));
    arr(values.exSelect, [a.sel, b.sel, a.sel - b.sel]);
    arr(values.exTpr, [a.tpr, b.tpr, a.tpr - b.tpr]);
    arr(values.exFpr, [a.fpr - b.fpr, 0]);
    arr(values.exVariantDpEo, [v[0].sel - v[1].sel, v[0].tpr - v[1].tpr]);
    near(values.exVariantPp, v[0].ppv - v[1].ppv);
    arr(values.exForced, [FPR_FORCED(0.3), FPR_FORCED(0.6)]);
    arr(values.exLoanSelect, [l[0].sel, l[1].sel, l[0].sel - l[1].sel]);
    arr(values.exLoanTpr, [l[0].tpr, l[1].tpr, l[0].tpr - l[1].tpr]);
    arr(values.exLoanPpRatio, [l[0].ppv - l[1].ppv, l[1].sel / l[0].sel]);
  });

  it("every number in the bound values is finite", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(100);
    for (const x of leaves) expect(Number.isFinite(x)).toBe(true);
  });
});

describe("binding: the sliders", () => {
  const { thr, imp } = values;
  const { scored } = subject.data;
  // table at a cut by hand: a person is a yes when the score is at or above the cut
  const table = (g, cut) => {
    const c = { tp: 0, fp: 0, fn: 0, tn: 0 };
    scored[g].scores.forEach((s, i) => {
      const yes = s >= cut;
      const y = scored[g].labels[i] === 1;
      c[yes ? (y ? "tp" : "fp") : y ? "fn" : "tn"] += 1;
    });
    return c;
  };

  it("the threshold runs 0.1 to 0.9 in 17 steps and starts on 0.5 with A at 5, 2, 1, 2 and B at 2, 2, 2, 4", () => {
    expect(thr.rows).toHaveLength(17);
    expect(thr.startAt).toBe(8);
    expect(thr.start.cut).toBe(0.5);
    expect(thr.start.A).toEqual({ tp: 5, fp: 2, fn: 1, tn: 2 });
    expect(thr.start.B).toEqual({ tp: 2, fp: 2, fn: 2, tn: 4 });
    near(thr.start.gaps.demographicParity, 0.3);
    expect(n.thr.start.rA.selection).toBe("0.7");
    expect(n.thr.start.rB.selection).toBe("0.4");
  });

  it("every row's tables equal the hand tabulation of the scored people, and each group has ten", () => {
    for (const r of thr.rows) {
      expect(r.A, `A at ${r.cut}`).toEqual(table("A", r.cut));
      expect(r.B, `B at ${r.cut}`).toEqual(table("B", r.cut));
      expect(R(r.A).n).toBe(10);
      near(r.gaps.demographicParity, R(r.A).sel - R(r.B).sel);
    }
  });

  it("no score sits on a slider step, so a threshold never ties with a score", () => {
    const steps = new Set(thr.rows.map((r) => r.cut));
    for (const g of ["A", "B"]) for (const s of scored[g].scores) expect(steps.has(s), `${g} ${s}`).toBe(false);
  });

  it("the base-rate slider runs 0.1 to 0.8 in 15 steps, starts on 0.6, and each forced rate is the closed form", () => {
    expect(imp.rows).toHaveLength(15);
    expect(imp.startAt).toBe(10);
    expect(imp.rows[imp.startAt].base).toBe(0.6);
    for (const r of imp.rows) {
      near(r.fpr, FPR_FORCED(r.base));
      near(r.gap, FPR_FORCED(0.3) - FPR_FORCED(r.base));
    }
    near(imp.rows[4].gap, 0);
  });

  it("the FPR-gap verdict uses the size of the gap, so a negative gap beyond the tolerance fails", () => {
    const wide = thr.rows.filter((r) => R(r.A).fpr - R(r.B).fpr < -0.05);
    expect(wide.length, "some threshold has B well above A on false alarms").toBeGreaterThan(0);
    for (const r of thr.rows) expect(r.ok.fprGap, `cut ${r.cut}`).toBe(Math.abs(R(r.A).fpr - R(r.B).fpr) <= 0.05 + 1e-12);
    for (const r of wide) expect(r.ok.fprGap).toBe(false);
  });

  it("a slider start that is not a step throws", () => {
    const d = clone();
    d.data.slider.thr.start = 0.52;
    expect(() => bind(d)).toThrow(/not a slider step/);
  });

  it("a base rate that forces a false positive rate above 1 throws", () => {
    const d = clone();
    d.data.slider.base.max = 0.9;
    expect(() => bind(d)).toThrow(/is not a rate/);
  });

  it("a data four-fifths value that is not the core rule throws", () => {
    const d = clone();
    d.data.fourFifths = 0.9;
    expect(() => bind(d)).toThrow(/four-fifths/);
  });

  it("a worked base rate that is not a slider step throws", () => {
    const d = clone();
    d.data.impossibility.baseB = 0.62;
    expect(() => bind(d)).toThrow(/slider step/);
  });
});

describe("compute question (Check index 1)", () => {
  const cq = subject.check[1];
  const a = R({ tp: 20, fp: 10, fn: 10, tn: 60 });
  const b = R({ tp: 8, fp: 2, fn: 12, tn: 78 });

  it("is the one compute question, with its answer at index 1", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(cq.compute).toBe(true);
    expect(cq.answer).toBe(1);
  });

  it("input is the alternative pair, not the worked tables", () => {
    expect(compute.input).toEqual({ groupA: "TP 20, FP 10, FN 10, TN 60", groupB: "TP 8, FP 2, FN 12, TN 78" });
    expect(Object.values(compute.input).join(" ")).not.toContain("TP 30");
  });

  it("options: the DP gap, the key, the share of the whole group, B minus A, in key order", () => {
    expect(compute.optionKeys).toEqual(["dp", "right", "whole", "flipped"]);
    near(compute.options[0], a.sel - b.sel);
    near(compute.options[1], a.tpr - b.tpr);
    near(compute.options[2], 20 / 100 - 8 / 100);
    near(compute.options[3], b.tpr - a.tpr);
  });

  it("every option prints distinct, the key is 0.2667, and its why prints it", () => {
    const shown = compute.options.map((x) => x.toFixed(4));
    expect(shown).toEqual(["0.2000", "0.2667", "0.1200", "-0.2667"]);
    expect(new Set(shown).size).toBe(4);
    const why = fill(cq.why[1], { ...values, input: compute.input });
    expect(why).toContain("0.2667");
    expect(why).toContain("TPR A = 20 / 30 = 0.6667");
  });

  it("labels are plain words over the input keys", () => {
    expect(Object.keys(compute.labels).sort()).toEqual(Object.keys(compute.input).sort());
    expect(validateCompute(compute, "8.3.2")).toEqual([]);
  });

  it("the real Check strip reads 'group A = TP 20, FP 10, FN 10, TN 60'", () => {
    const { container } = render(createElement(Check, { questions: subject.check, values, compute }));
    const spans = [...container.querySelectorAll(".check-input span")].map((x) => x.textContent);
    expect(spans).toEqual(["group A = TP 20, FP 10, FN 10, TN 60", "group B = TP 8, FP 2, FN 12, TN 78"]);
  });

  it("a changed data.alt moves every option and the input strip", () => {
    const d = clone();
    d.data.alt = { A: { tp: 30, fp: 10, fn: 10, tn: 50 }, B: { tp: 10, fp: 10, fn: 10, tn: 70 } };
    const x = bind(d);
    near(x.compute.options[0], 0.4 - 0.2);
    near(x.compute.options[1], 0.75 - 0.5);
    near(x.compute.options[2], 0.3 - 0.1);
    near(x.compute.options[3], 0.5 - 0.75);
    expect(x.compute.input.groupA).toBe("TP 30, FP 10, FN 10, TN 50");
  });

  it("each wrong option's why prints its own mistake", () => {
    const w = (i) => fill(cq.why[i], { ...values, input: compute.input });
    expect(w(0)).toContain("0.3 - 0.1 = 0.2000");
    expect(w(2)).toContain("20 / 100 - 8 / 100 = 0.1200");
    expect(w(3)).toContain("-0.2667");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions with answers 0, 1, 3, 2, 0 and no all-of-the-above", () => {
    expect(subject.check.map((q) => q.answer)).toEqual([0, 1, 3, 2, 0]);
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

  it("every string fills against the bound values (the compute question also needs its input)", () => {
    for (const x of texts(subject).filter((s) => s.key !== "formula")) {
      const out = fill(x.s, valsForPath(x.path, subject, bound)).replace(/\$[^$]*\$/g, " ");
      expect(out, x.path).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the four-fifths question: 0.18 over 0.3 is 0.6, below 0.8, and the flipped ratio is 1.6667", () => {
    const q = subject.check[0];
    expect(fill(q.options[0], values)).toContain("0.18 / 0.3 = 0.6");
    expect(fill(q.options[3], values)).toContain("0.3 / 0.18 = 1.6667");
  });

  it("the impossibility question prints the forced rates 0.0857 against 0.3", () => {
    expect(fill(subject.check[2].options[3], values)).toContain("0.0857 against 0.3");
  });

  it("the perfect-classifier question prints the gap 0.3 and the base rates 0.5 and 0.2", () => {
    const q = subject.check[4];
    expect(fill(q.q, values)).toContain("50 of 100");
    expect(fill(q.options[0], values)).toContain("A gap of 0.3");
    expect(fill(q.why[1], values)).toContain("0.5 and 0.2");
  });

  it("the Intuition text is at most 80 words and prints the starting numbers", () => {
    const filled = fill(subject.intuition.text, values);
    expect(words(filled)).toBeLessThanOrEqual(80);
    expect(filled).not.toMatch(/\{\{|\}\}/);
    expect(filled).toContain("at 0.5 the selection rates are 0.7 and 0.4, a parity gap of 0.3");
  });

  it("workItOut is a calc with eight steps; seeIt has four captions, each a full sentence", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(8);
    expect(subject.seeIt.steps).toHaveLength(4);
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
    expect(calc(1)).toContain("selection A = (30 + 10) / 100 = 0.4");
    expect(calc(1)).toContain("DP = 0.4 - 0.16 = 0.24");
    expect(calc(2)).toContain("ratio = 0.16 / 0.4 = 0.4");
    expect(calc(3)).toContain("TPR B = 12 / (12 + 18) = 0.4");
    expect(calc(3)).toContain("EO = 0.6 - 0.4 = 0.2");
    expect(calc(4)).toContain("FPR B = 4 / (4 + 66) = 0.0571");
    expect(calc(4)).toContain("equalised odds = larger in size of 0.2 and 0.1429 = 0.2");
    expect(calc(5)).toContain("PP gap = 0.75 - 0.75 = 0");
    expect(calc(6)).toContain("predictive parity 0: passes");
    expect(calc(7)).toContain("$p$ = 0.3: 0.4286 × 0.25 × 0.8 = 0.0857");
    expect(calc(7)).toContain("$p$ = 0.6: 1.5 × 0.25 × 0.8 = 0.3");
  });

  it("the See-it captions fill to the worked story", () => {
    const cap = (i) => fill(subject.seeIt.steps[i].caption, values);
    expect(cap(0)).toBe("Count the four outcomes for each group: group A has TP 30, FP 10, FN 20, TN 40 and group B has TP 12, FP 4, FN 18, TN 66.");
    expect(cap(2)).toContain("demographic parity 0.24, equal opportunity 0.2, false positive rate 0.1429, predictive parity 0");
    expect(cap(3)).toContain("passing, predictive parity; failing, demographic parity, equal opportunity, equalised odds and the four-fifths rule");
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    const render1 = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const x of texts(subject)) {
      const vals = valsForPath(x.path, subject, bound);
      if (x.key === "formula") {
        expect(() => render1(fill(x.s, vals), true), x.path).not.toThrow();
        continue;
      }
      for (const p of splitMath(fill(x.s, vals))) {
        if (p.math) expect(() => render1(p.text, false), `${x.path}: ${p.text}`).not.toThrow();
      }
    }
  });

  it("every theory formula and symbol speaks without a backslash", () => {
    for (const th of subject.theory.filter((x) => x.formula !== undefined)) {
      expect(speakTex(th.formula), th.label).not.toMatch(/\\/);
      for (const s of th.symbols) expect(speakTex(s.sym.slice(1, -1)), s.sym).not.toMatch(/\\/);
    }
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

  it("the Check keeps off 8.3.1: no slice, regression or perturbation wording", () => {
    expect(JSON.stringify(subject.check)).not.toMatch(/slice|regression suite|perturb|typo/i);
  });
});

describe("theory: formulas, symbols, table, Remember, reactOnly order", () => {
  const formulas = () => subject.theory.filter((x) => x.formula !== undefined);
  const labels = subject.theory.map((x) => x.label);

  it("eight old items, then two reactOnly items in order: table, Remember", () => {
    expect(subject.theory).toHaveLength(10);
    expect(subject.theory.slice(0, 8).every((x) => !x.reactOnly)).toBe(true);
    expect(subject.theory.slice(8).every((x) => x.reactOnly === true)).toBe(true);
    expect(labels.slice(8)).toEqual(["Fairness criteria side by side", "Remember"]);
  });

  it("four formulas, each with In words and symbols; every symbol is in the formula and has at most 20 words", () => {
    expect(formulas()).toHaveLength(4);
    for (const x of formulas()) {
      expect(x.inWords).toMatch(/\S/);
      expect(x.symbols.length).toBeGreaterThan(3);
      for (const s of x.symbols) {
        expect(s.sym).toMatch(/^\$.+\$$/);
        expect(x.formula.includes(s.sym.slice(1, -1)), `${x.label}: ${s.sym}`).toBe(true);
        expect(words(s.means), s.sym).toBeLessThanOrEqual(20);
      }
    }
  });

  it("each formula source line is under 60 characters", () => {
    for (const x of formulas()) for (const line of x.formula.split(/\n|\\\\|\\qquad|\\quad/)) expect(line.trim().length, line).toBeLessThan(60);
  });

  it("the table: one owner, four columns, five rows, no typed digits in the cells", () => {
    const owners = subject.theory.filter((x) => x.table !== undefined);
    expect(owners.map((x) => x.label)).toEqual(["Fairness criteria side by side"]);
    const { caption, cols, rows } = owners[0].table;
    expect(caption).toMatch(/\S/);
    expect(cols).toHaveLength(4);
    expect(rows.map((r) => r[0])).toEqual(["Demographic parity", "Equal opportunity", "Equalised odds", "Predictive parity", "Four-fifths rule"]);
    for (const r of rows) {
      expect(r).toHaveLength(cols.length);
      expect(r.join(" ").replace(/\{\{[^}]*\}\}/g, "#")).not.toMatch(/\d/);
    }
  });

  it("the table's last column prints the worked gaps", () => {
    const { rows } = subject.theory[8].table;
    const col = rows.map((r) => fill(r[3], values));
    expect(col).toEqual(["0.24", "0.2", "0.2, the larger of the two gaps", "0", "ratio 0.4, against 0.8"]);
  });

  it("Remember is last, six points, 60 words or fewer, placeholder-free, and the only Remember", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points).toHaveLength(6);
    expect(words(last.points.join(" "))).toBeLessThanOrEqual(60);
    expect(last.points.join(" ")).not.toMatch(/\{\{/);
    expect(subject.theory.filter((x) => x.label === "Remember")).toHaveLength(1);
  });

  it("every theory point is at most 60 words", () => {
    for (const x of subject.theory) for (const p of x.points) expect(words(p), x.label).toBeLessThanOrEqual(60);
  });
});

describe("exam: three old problems, two new reactOnly problems", () => {
  const mark = (p) => (p.answer.match(/(?:^|\s)1 mark:/g) ?? []).length;
  const total = (p) => p.parts.reduce((a, x) => a + x.marks, 0);

  it("five problems of 10, 10, 5, 10 and 10 marks; only the last two are reactOnly", () => {
    expect(subject.exam).toHaveLength(5);
    expect(subject.exam.map(total)).toEqual([10, 10, 5, 10, 10]);
    expect(subject.exam.map((p) => p.reactOnly === true)).toEqual([false, false, false, true, true]);
  });

  it("the typed problem total in each prompt equals the part marks", () => {
    for (const p of subject.exam) expect(p.prompt, p.title ?? p.prompt.slice(0, 20)).toContain(`(${total(p)} marks)`);
  });

  it("every part answer starts '1 mark' and has one '1 mark:' per mark", () => {
    for (const p of subject.exam) {
      for (const part of p.parts) {
        expect(part.answer, part.ask).toMatch(/^1 mark/);
        expect(mark(part), part.ask).toBe(part.marks);
      }
    }
  });

  it("the old problems keep prompts and asks literal (the old page passes them through)", () => {
    for (const p of subject.exam.filter((x) => !x.reactOnly)) {
      expect(p.prompt).not.toMatch(/\{\{/);
      for (const part of p.parts) expect(part.ask).not.toMatch(/\{\{/);
    }
  });

  it("the old prompts type the data tables exactly", () => {
    const tab = (c) => `TP ${c.tp}, FP ${c.fp}, FN ${c.fn}, TN ${c.tn}`;
    expect(subject.exam[0].prompt).toContain(`Group A: ${tab(EX.A)}. Group B: ${tab(EX.B)}.`);
    expect(subject.exam[1].prompt).toContain(`Group A: ${tab(VA.A)}. Group B: ${tab(VA.B)}.`);
    expect(subject.trainer.question).toContain(`group A (${tab(EX.A)}) and group B (${tab(EX.B)})`);
  });

  it("the new problems carry titles, and the loan prompt fills with both tables and the tolerance", () => {
    expect(subject.exam[3].title).toBe("A loan screening, four criteria");
    expect(subject.exam[4].title).toBe("Transparency and choosing a criterion");
    const p = fill(subject.exam[3].prompt, values);
    expect(p).toContain("two groups of 100 people");
    expect(p).toContain("Group A: TP 24, FP 6, FN 6, TN 64. Group B: TP 12, FP 8, FN 8, TN 72.");
    expect(p).toContain("tolerance of 0.05");
  });

  it("the nine checks, in order, with their expected keys", () => {
    const keys = subject.exam.flatMap((p) => p.parts.filter((x) => x.check).map((x) => x.check.expectedKey));
    expect(keys).toEqual(["exSelect", "exTpr", "exFpr", "exVariantDpEo", "exVariantPp", "exForced", "exLoanSelect", "exLoanTpr", "exLoanPpRatio"]);
  });

  it("every check resolves to finite numbers, with steps and labels that fill", () => {
    for (const p of subject.exam) {
      for (const part of p.parts.filter((x) => x.check)) {
        const exp = [values[part.check.expectedKey]].flat();
        expect(exp.length, part.check.expectedKey).toBeGreaterThan(0);
        expect(exp.every(Number.isFinite), part.check.expectedKey).toBe(true);
        expect(part.check.label).toMatch(/\S/);
        for (const s of part.check.steps ?? []) expect(fill(s, values)).not.toMatch(/\{\{|undefined|NaN/);
      }
    }
  });

  it("each check's label names as many numbers as it expects", () => {
    for (const p of subject.exam) {
      for (const part of p.parts.filter((x) => x.check)) {
        const count = [values[part.check.expectedKey]].flat().length;
        const said = /\((\d) numbers\)/.exec(part.check.label)?.[1];
        expect(said === undefined ? 1 : Number(said), part.check.expectedKey).toBe(count);
      }
    }
  });

  it("the answers fill to the typed numbers", () => {
    const ans = (i, j) => fill(subject.exam[i].parts[j].answer, values);
    expect(ans(0, 0)).toContain("selection A = (TP + FP) / n = (30 + 10) / 100 = 0.4");
    expect(ans(0, 0)).toContain("DP difference = 0.4 - 0.16 = 0.24");
    expect(ans(0, 2)).toContain("FPR gap = 0.2 - 0.0571 = 0.1429");
    expect(ans(0, 2)).toContain("PPV A = 30 / 40 = 0.75 and PPV B = 12 / 16 = 0.75");
    expect(ans(0, 3)).toContain("only predictive parity holds");
    expect(ans(1, 0)).toContain("DP = 0.36");
    expect(ans(1, 1)).toContain("-0.0833");
    expect(ans(2, 0)).toContain("p = 0.3: 0.4286 × 0.25 × 0.8 = 0.0857");
    expect(ans(3, 2)).toContain("= 0.6667");
    expect(ans(3, 3)).toContain("none holds");
    expect(ans(3, 3)).toContain("-0.0143");
  });

  it("a changed loan table moves the new problem's checks", () => {
    const d = clone();
    d.data.exam2.loan.B = { tp: 6, fp: 4, fn: 14, tn: 76 };
    const b = bind(d).values;
    near(b.exLoanSelect[1], 0.1);
    near(b.exLoanTpr[1], 0.3);
  });
});

describe("trainer: earn lists and marks", () => {
  const tr = subject.trainer;

  it("five parts, each with an earn list whose '1 mark for' clauses equal the part marks; marks total 10", () => {
    expect(tr.parts).toHaveLength(5);
    expect(tr.marks).toBe(10);
    expect(tr.parts.reduce((a, p) => a + p.marks, 0)).toBe(tr.marks);
    for (const p of tr.parts) {
      expect(typeof p.earn, p.name).toBe("string");
      expect((p.earn.match(/\b\d+ marks? for/g) ?? []).length, p.name).toBe(p.marks);
    }
  });

  it("no trainer string keeps a Marks: tail, and every part renders with no leftover braces", () => {
    expect(JSON.stringify(tr)).not.toMatch(/Marks:/);
    for (const p of tr.parts) {
      expect(fill(p.answer, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(fill(p.earn, values), p.name).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    }
  });

  it("the worked numeric part agrees with the bound worked tables", () => {
    const part = tr.parts.find((p) => p.name === "Worked numeric").answer;
    expect(part).toContain(`Selection A = 40/100 = ${n.exam.rA.selection.padEnd(4, "0")}`);
    expect(part).toContain(`so DP = ${f.exam.gaps.demographicParity.slice(0, 4)}`);
    expect(part).toContain(`so EO = ${n.exam.gaps.equalOpportunity.padEnd(4, "0")}`);
  });
});

describe("typed literals in the old prose match the maths (R38)", () => {
  const D = subject.data;
  const theory = subject.theory.filter((x) => !x.reactOnly);
  const oldText = [
    ...theory.flatMap((x) => [x.inWords ?? "", ...(x.points ?? []), ...(x.pitfalls ?? []).flatMap((p) => [p.lead, p.text])]),
    ...subject.exam.filter((p) => !p.reactOnly).flatMap((p) => [p.prompt, ...p.parts.map((x) => x.ask)]),
    subject.trainer.question,
    ...subject.trainer.parts.flatMap((p) => [p.answer, p.earn, p.inWords ?? ""]),
    ...subject.trainer.mistakes,
  ].join("\n");
  const found = [...oldText.replace(/\{\{[^}]*\}\}/g, "#").matchAll(/(?<![\w.])\d+(?:\.\d+)?/g)].map((m) => m[0]);
  const a = R(EX.A);
  const b = R(EX.B);
  const dp = a.sel - b.sel;
  // [typed, closed form, one data or bound value that stands for it]
  const LITERALS = [
    ["30", EX.A.tp, D.tables.exam.A.tp],
    ["10", EX.A.fp, D.tables.exam.A.fp],
    ["20", EX.A.fn, D.tables.exam.A.fn],
    ["40", EX.A.tn, D.tables.exam.A.tn],
    ["12", EX.B.tp, D.tables.exam.B.tp],
    ["4", EX.B.fp, D.tables.exam.B.fp],
    ["18", EX.B.fn, D.tables.exam.B.fn],
    ["66", EX.B.tn, D.tables.exam.B.tn],
    ["100", a.n, values.exam.rA.n],
    ["50", EX.A.tp + EX.A.fn, values.exam.rA.pos],
    ["70", EX.B.fp + EX.B.tn, D.tables.exam.B.fp + D.tables.exam.B.tn],
    ["16", EX.B.tp + EX.B.fp, values.exam.rB.yes],
    ["6", VA.B.fp, D.tables.variant.B.fp],
    ["64", VA.B.tn, D.tables.variant.B.tn],
    ["0.40", a.sel, values.exam.rA.selection],
    ["0.16", b.sel, values.exam.rB.selection],
    ["0.24", dp, values.exam.gaps.demographicParity],
    ["0.60", a.tpr, values.exam.rA.tpr],
    ["0.20", a.fpr, values.exam.rA.fpr],
    ["0.0571", b.fpr, values.exam.rB.fpr],
    ["0.1429", a.fpr - b.fpr, values.exam.gaps.fprGap],
    ["0.75", a.ppv, values.exam.rA.ppv],
    ["0.8", 0.8, D.fourFifths],
    ["0.05", 0.05, D.tolerance],
    ["0.3", 0.3, D.impossibility.baseA],
    ["0.6", 0.6, D.impossibility.baseB],
    ["0.0857", FPR_FORCED(0.3), values.imp.fprA],
    ["0.30", FPR_FORCED(0.6), values.imp.fprB],
    ["0.50", 50 / 100, values.perfect.rA.selection],
  ];
  const tol = (lit) => 0.5 * 10 ** -(lit.split(".")[1]?.length ?? 0);

  it("every typed number equals its closed form and its data field or bound value, to the digits typed", () => {
    for (const [lit, closed, bnd] of LITERALS) {
      expect(Math.abs(closed - Number(lit)), `${lit} closed`).toBeLessThanOrEqual(tol(lit) + 1e-12);
      expect(Math.abs(bnd - Number(lit)), `${lit} bound`).toBeLessThanOrEqual(tol(lit) + 1e-12);
      expect(found.includes(lit), `${lit} is listed but not in the old prose`).toBe(true);
    }
  });

  it("the typed 0.30 is also the perfect classifier's gap, and the typed 0.20 its group B selection rate", () => {
    near(values.perfect.gaps.demographicParity, 0.3);
    near(values.perfect.rB.selection, 0.2);
  });

  it("the two citation years are pinned in the prose", () => {
    expect(found).toContain("2016");
    expect(found).toContain("2019");
    expect(oldText).toContain("Hardt et al. (2016)");
    expect(oldText).toContain("Mitchell et al. 2019");
  });

  // structural: 0 and 1 of the scales, 5 marks in a prompt, marks of 10, the two citation years
  const STRUCTURAL = ["0", "1", "5", "2016", "2019"];

  it("no other number appears in the old prose", () => {
    const known = new Set([...LITERALS.map((r) => r[0]), ...STRUCTURAL]);
    expect(found.filter((x) => !known.has(x))).toEqual([]);
  });
});

describe("illustrative inputs come from data", () => {
  it("a changed exam table moves the rates, the gaps and the words", () => {
    const d = clone();
    d.data.tables.exam.B = { tp: 30, fp: 10, fn: 20, tn: 40 };
    const b = bind(d).values;
    near(b.exam.gaps.demographicParity, 0);
    expect(b.t.exam.v.dp).toBe("passes");
    expect(b.exam.passN).toBe(5);
  });

  it("a changed tolerance moves the verdicts", () => {
    const d = clone();
    d.data.tolerance = 0.3;
    const b = bind(d).values;
    expect(b.t.exam.v.dp).toBe("passes");
    expect(b.t.exam.v.eo).toBe("passes");
  });

  it("a changed scored person moves the threshold table", () => {
    const d = clone();
    d.data.scored.A.scores[0] = 0.04;
    const b = bind(d).values;
    expect(b.thr.start.A.tp).toBe(4);
    expect(b.thr.start.A.fn).toBe(2);
  });

  it("a changed impossibility base rate moves the forced rates", () => {
    const d = clone();
    d.data.impossibility.baseA = 0.4;
    const b = bind(d).values;
    near(b.imp.fprA, FPR_FORCED(0.4));
  });
});

describe("registry wiring", () => {
  it("u8-3-2 loads, binds and has lazy Intuition and See figures", async () => {
    await expectRegistryWired("u8-3-2");
  });
});

describe("Work it out wording fixes", () => {
  const { values } = bound;
  const filled = (x) => fill(x, values);
  it("equalised odds takes the larger gap in size, in the formula, the words and the numbers", () => {
    const st = subject.workItOut.steps[4];
    expect(st.formula).toContain("\\max\\big(|\\text{EO}|,\\ |\\text{FPR gap}|\\big)");
    expect(st.inWords).toContain("larger of the two gaps in size");
    expect(filled(st.calc)).toContain("larger in size of 0.2 and 0.1429 = 0.2");
  });
});
