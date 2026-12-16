// 4.3.1 masked attention: binding values (independent reference), content rules, exam checks and the typed-literal guard.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-3-1.js";
import { validateSubject, validateLegacy } from "../../../tests/content/validate.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { bind } from "./u4-3-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core). Blocked entries are -Infinity, so exp(-Infinity) = 0.
const softmax = (xs) => {
  const e = xs.map((x) => Math.exp(x));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};
const scale = (xs, dk) => xs.map((x) => x / Math.sqrt(dk));
const SQ2 = Math.SQRT2;
const BLOCK = -Infinity;

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const ALT = { scores: [8, 2, 6], dk: 16, blockedKey: 3 }; // compute input: not the worked example

// Reference values for the worked row [2, 1, 0], d_k = 2, key 3 padded.
const rowS = [2, 1, 0];
const rowScaledRef = scale(rowS, 2);
const rowFreeRef = softmax(rowScaledRef);
const rowMaskedRef = softmax([rowScaledRef[0], rowScaledRef[1], BLOCK]);
const causalS = [
  [2, 1, 0],
  [1, 2, 0],
  [0, 1, 3],
];
const causalWeightsRef = [
  [1, 0, 0],
  softmax([causalS[1][0] / SQ2, causalS[1][1] / SQ2, BLOCK]),
  softmax(scale(causalS[2], 2)),
];
const altMask = [0, 0, BLOCK];
const altRightRef = softmax(scale(ALT.scores, ALT.dk).map((x, j) => x + altMask[j]));
const altFreeRef = softmax(scale(ALT.scores, ALT.dk));
const altByDkRef = softmax(ALT.scores.map((x, j) => x / ALT.dk + altMask[j]));
const altRawRef = softmax(ALT.scores.map((x, j) => x + altMask[j]));

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; the four display labels are strings and stay out of values.f", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    for (const k of ["maskTex", "maskText", "scaledMaskTex", "scaledMaskText"]) {
      expect(typeof values[k], k).toBe("string");
      expect(values.f).not.toHaveProperty(k);
    }
  });

  it("the worked row: n = 3, d_k = 2, sqrt(d_k) = sqrt 2, pad key 3, pad flags [0, 0, 1], raw scores [2, 1, 0]", () => {
    expect(values.n).toBe(3);
    expect(values.dk).toBe(2);
    expect(values.sqrtDk).toBeCloseTo(SQ2, 12);
    expect(values.padKey).toBe(3);
    expect(values.padFlags).toEqual([0, 0, 1]);
    expect(values.rowScores).toEqual(rowS);
  });

  it("concern 1: the figure's causal grid row 1 equals the worked row, so the two data sources agree", () => {
    expect(values.S[0]).toEqual(values.rowScores);
    expect(values.sDk).toBe(values.dk);
  });

  it("scaled, free and masked rows match the independent reference", () => {
    rowScaledRef.forEach((x, j) => expect(values.rowScaled[j]).toBeCloseTo(x, 12));
    rowFreeRef.forEach((x, j) => expect(values.rowFree[j]).toBeCloseTo(x, 12));
    rowMaskedRef.forEach((x, j) => expect(values.rowMasked[j]).toBeCloseTo(x, 12));
    expect(values.rowMasked[2]).toBe(0); // exactly 0, not a tiny number
  });

  it("e to each masked score: [e^sqrt2, e^(1/sqrt2), 0], sum about 6.1414", () => {
    expect(values.maskedExps[0]).toBeCloseTo(Math.exp(rowScaledRef[0]), 9);
    expect(values.maskedExps[1]).toBeCloseTo(Math.exp(rowScaledRef[1]), 9);
    expect(values.maskedExps[2]).toBe(0);
    expect(values.maskedSum).toBeCloseTo(Math.exp(rowScaledRef[0]) + Math.exp(rowScaledRef[1]), 9);
    expect(values.maskedSum).toBeCloseTo(6.1414, 4);
  });

  it("padFreeWeight is the unmasked weight on key 3; zeroing key 3 after softmax sums to 0.8600 and renormalises to the masked weights", () => {
    expect(values.padFreeWeight).toBeCloseTo(rowFreeRef[2], 12);
    expect(values.rowZeroAfter[0]).toBeCloseTo(rowFreeRef[0], 12);
    expect(values.rowZeroAfter[1]).toBeCloseTo(rowFreeRef[1], 12);
    expect(values.rowZeroAfter[2]).toBe(0);
    expect(values.zeroSum).toBeCloseTo(rowFreeRef[0] + rowFreeRef[1], 12);
    expect(values.zeroSum).toBeCloseTo(0.86, 3); // 0.85997 prints as 0.8600 at 4 dp
    values.rowRenormalised.forEach((x, j) => expect(x).toBeCloseTo(rowMaskedRef[j], 12));
  });

  it("the even-share shortcut is [0.5, 0.5, 0] (two open keys share equally)", () => {
    expect(values.rowEven).toEqual([0.5, 0.5, 0]);
  });

  it("causal grid: weights of rows 2 and 3 match the reference; row 1 is [1, 0, 0]; the scaled row 3 is [0, 0.7071, 2.1213]", () => {
    causalWeightsRef.forEach((row, i) => row.forEach((x, j) => expect(values.causalWeights[i][j]).toBeCloseTo(x, 12)));
    values.row2Scaled.forEach((x, j) => expect(x).toBeCloseTo([causalS[1][0] / SQ2, causalS[1][1] / SQ2, 0][j], 12));
    values.causalRow3Scaled.forEach((x, j) => expect(x).toBeCloseTo(scale(causalS[2], 2)[j], 12));
    expect(values.causalRows23).toHaveLength(5);
    expect(values.causalRows23[0]).toBeCloseTo(causalWeightsRef[1][0], 12);
    expect(values.causalRows23[1]).toBeCloseTo(causalWeightsRef[1][1], 12);
    expect(values.causalRows23.slice(2)).toEqual(causalWeightsRef[2].map((x) => expect.closeTo(x, 12)));
  });

  it("compute example (scores [8, 2, 6], d_k 16, key 3 blocked): sqrt(d_k) 4, scaled [2, 0.5], weights, free weights, gaps 6 and 1.5", () => {
    expect(values.alt.sqrtDk).toBe(4);
    expect(values.alt.scaled[0]).toBeCloseTo(2, 12);
    expect(values.alt.scaled[1]).toBeCloseTo(0.5, 12);
    values.alt.weights.forEach((x, j) => expect(x).toBeCloseTo(altRightRef[j], 12));
    values.alt.free.forEach((x, j) => expect(x).toBeCloseTo(altFreeRef[j], 12));
    expect(values.alt.rawGap).toBe(6);
    expect(values.alt.rawGapText).toBe("6.0000");
    expect(values.alt.scaledGap).toBeCloseTo(1.5, 12);
  });

  it("display labels: the mask row in TeX and in text, the scaled row with the blocked key", () => {
    expect(values.maskTex).toBe("0, 0, -\\infty");
    expect(values.maskText).toBe("0, 0, −∞");
    expect(values.scaledMaskTex).toBe("1.4142, 0.7071, -\\infty");
    expect(values.scaledMaskText).toBe("1.4142, 0.7071, −∞");
  });
});

describe("bind(subject): display strings and compute question", () => {
  it("values.f holds the worked-row strings: integers plain, non-integers at 4 decimals", () => {
    expect(values.f.sqrtDk).toBe("1.4142");
    expect(values.f.rowScaled).toEqual(["1.4142", "0.7071", "0"]);
    expect(values.f.rowFree).toEqual(["0.5760", "0.2840", "0.1400"]);
    expect(values.f.rowMasked).toEqual(["0.6698", "0.3302", "0"]);
    expect(values.f.padFreeWeight).toBe("0.1400");
    expect(values.f.zeroSum).toBe("0.8600");
    expect(values.f.rowEven).toEqual(["0.5000", "0.5000", "0"]);
    expect(values.f.padKey).toBe("3");
    expect(values.f.S).toEqual([["2", "1", "0"], ["1", "2", "0"], ["0", "1", "3"]]);
  });

  it("values.f.alt holds the compute example strings (weight 0.8176, free 0.5465, scaled 0.5000)", () => {
    expect(values.f.alt.weights).toEqual(["0.8176", "0.1824", "0"]);
    expect(values.f.alt.free.slice(0, 2)).toEqual(["0.5465", "0.1220"]);
    expect(values.f.alt.scaled).toEqual(["2", "0.5000"]);
    expect(values.f.alt.scaledGap).toBe("1.5000");
  });

  it("every f leaf is a plain integer or a 4-decimal string: no NaN, undefined, dash or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(40);
    for (const s of strings) expect(s).toMatch(/^-?(\d+|\d+\.\d{4})$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞|Infinity/);
  });

  it("compute input is the alternative example and options are 4 finite numbers", () => {
    expect(compute.input).toEqual({ scores: [8, 2, 6], dk: 16, blockedKey: 3 });
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("compute options are the right value and three named mistakes, sorted ascending, each matching the reference", () => {
    const expected = [altFreeRef[0], altByDkRef[0], altRightRef[0], altRawRef[0]].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.5465", "0.5927", "0.8176", "0.9975"]);
  });

  it("the correct compute value is 1/(1 + e^-1.5) and appears once, at the index the check answer names", () => {
    const right = 1 / (1 + Math.exp(-1.5));
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(compute.options.filter((n) => Math.abs(n - right) < 5e-5)).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe(fmt(right));
    expect(subject.check[4].answer).toBe(2);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has exactly five questions, one compute question at index 4, and the expected answers", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 0, 3, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  const lengthRatio = (q) => {
    const correct = q.options[q.answer].length;
    const others = q.options.filter((_, j) => j !== q.answer).map((o) => o.length);
    return correct / (others.reduce((a, b) => a + b, 0) / others.length);
  };
  it("the correct option is at most 1.25 times the mean length of the other three (questions 1 to 4)", () => {
    subject.check.slice(0, 4).forEach((q, i) => expect(lengthRatio(q), `check ${i}`).toBeLessThanOrEqual(1.25));
  });

  it("the compute question's correct option is at most 1.25 times the mean length of the other three", () => {
    expect(lengthRatio(subject.check[4])).toBeLessThanOrEqual(1.25);
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\./);
  });

  it("the two worked-row distractors and the zeroing explanation carry the right numbers", () => {
    expect(fill(subject.check[1].why[0], values)).toContain("0.1400");
    expect(fill(subject.check[3].why[0], values)).toContain("0.8600");
    expect(fill(subject.check[3].why[3], values)).toContain("0.6698");
    expect(fill(subject.check[3].why[3], values)).toContain("0.3302");
  });

  it("the compute question's explanation uses the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    const why0 = fill(subject.check[4].why[0], vals);
    expect(why0).toContain("0.5465");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.8176");
    expect(fill(subject.check[4].why[3], vals)).toContain("stays 6.0000 instead of 1.5000");
  });

  it("the calc placeholders fill: the blocked weight is exactly 0 and e^-infinity is written, not a number", () => {
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("$e^{-\\infty}$ = 0");
    expect(calc3).toContain("$e^{1.4142}$ = 4.1133");
    const calc2 = fill(subject.workItOut.steps[2].calc, values);
    expect(calc2).toContain("$(-\\infty)$");
  });

  it("seeIt has five captions and workItOut has six steps", () => {
    expect(subject.seeIt.steps).toHaveLength(5);
    expect(subject.workItOut.steps).toHaveLength(6);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      // "}}" is legal inside $...$; braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      // The compute question is filled with its input, as Check does.
      const vals = /^s\.check\.4\./.test(t.path) ? { ...values, input: compute.input } : values;
      if (t.key === "formula" || t.key === "tex") {
        expect(() => render(fill(t.s, vals), true), t.path).not.toThrow();
        maths += 1;
        continue;
      }
      for (const p of splitMath(fill(t.s, vals))) {
        if (!p.math) continue;
        maths += 1;
        expect(() => render(p.text, false), `${t.path}: ${p.text}`).not.toThrow();
      }
    }
    expect(maths).toBeGreaterThanOrEqual(40);
  });

  it("forbidden wording: no slide, lecture or class-material reference and no sample-exam reference in any visible string", () => {
    for (const t of texts(subject)) {
      expect(SLIDE_REF.test(t.s), `${t.path}: ${t.s}`).toBe(false);
      expect(EXAM_REF.test(t.s), `${t.path}: ${t.s}`).toBe(false);
    }
  });
});

describe("combined mask and masked output examples (O4)", () => {
  // Hand-derived: sigmoid closed forms and the Q1 values, no js/core.
  const sig = (z) => 1 / (1 + Math.exp(-z));

  it("comb: row 2 sees keys 1 and 2 with scaled [1, 3]; row 3 sees keys 1 and 2 with scaled [2, 0]; row 1 sees only key 1", () => {
    const w = values.comb.weights;
    expect(values.comb.scaled).toEqual([[2, 1, 3], [1, 3, 2], [2, 0, 1]]);
    expect(w[0]).toEqual([1, 0, 0]);
    expect(w[1][0]).toBeCloseTo(sig(-2), 12);
    expect(w[1][1]).toBeCloseTo(sig(2), 12);
    expect(w[1][2]).toBe(0);
    expect(w[2][0]).toBeCloseTo(sig(2), 12);
    expect(w[2][1]).toBeCloseTo(sig(-2), 12);
    expect(w[2][2]).toBe(0);
    expect(values.f.comb.weights).toEqual([["1", "0", "0"], ["0.1192", "0.8808", "0"], ["0.8808", "0.1192", "0"]]);
  });

  it("outEx: scores [2, 1, 0], masked weights as in the Q1 golden, output [2.3395, 2.6605] (hand-rounded [2.3396, 2.6604])", () => {
    const o = values.outEx;
    expect(o.scores).toEqual([2, 1, 0]);
    expect(o.weights[0]).toBeCloseTo(sig(Math.SQRT2 - Math.SQRT1_2), 12); // softmax([1.4142, 0.7071])[0]
    expect(o.weights[2]).toBe(0);
    expect(o.output[0]).toBeCloseTo(3 * o.weights[0] + 1 * o.weights[1], 12);
    expect(o.output[1]).toBeCloseTo(2 * o.weights[0] + 4 * o.weights[1], 12);
    expect(values.f.outEx.output).toEqual(["2.3395", "2.6605"]);
    expect(values.f.outEx.hand).toEqual(["2.3396", "2.6604"]);
  });

  it("outEx: with no mask the padding value 9 leaks in with weight about 0.14", () => {
    const o = values.outEx;
    const e = [Math.exp(Math.SQRT2), Math.exp(Math.SQRT1_2), 1];
    const sum = e[0] + e[1] + e[2];
    expect(o.freeWeights[2]).toBeCloseTo(1 / sum, 12);
    expect(o.free[0]).toBeCloseTo((3 * e[0] + 1 * e[1] + 9 * e[2]) / sum, 12);
    expect(o.free[1]).toBeCloseTo((2 * e[0] + 4 * e[1] + 9 * e[2]) / sum, 12);
    expect(values.f.outEx.free).toEqual(["3.2722", "3.5482"]);
  });

  it("the exam prompts each sum to their stated total", () => {
    for (const p of subject.exam) {
      const stated = Number(/\((\d+) marks\)/.exec(p.prompt)?.[1]);
      expect(p.parts.reduce((t, x) => t + x.marks, 0), p.prompt).toBe(stated);
    }
  });

  it("theory has the combined and output groups, Remember last with 3 to 5 bullets, every item at most 60 words", () => {
    const labels = subject.theory.map((t) => t.label);
    expect(labels).toContain("Worked example: causal and padding together");
    expect(labels).toContain("Masked output uses only allowed values");
    expect(labels.at(-1)).toBe("Remember");
    const w = (t) => t.replace(/\$[^$]*\$/g, " ").trim().split(/\s+/).filter(Boolean).length;
    for (const t of subject.theory) expect(t.points.reduce((n, p) => n + w(p), 0), t.label).toBeLessThanOrEqual(60);
    const n = subject.theory.at(-1).points.length;
    expect(n).toBeGreaterThanOrEqual(3);
    expect(n).toBeLessThanOrEqual(5);
  });
});

describe("exam checks", () => {
  // Expected keys and tolerances per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.2", "causalRows23", undefined],
    ["1.0", "rowFree", undefined],
    ["1.1", "rowMasked", undefined],
    ["2.1", "combRow2", undefined],
    ["2.2", "combRow3", undefined],
    ["3.0", "outWeights", undefined],
    ["3.1", "outVector", undefined],
    ["3.2", "outFree", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the eight numeric parts carry the expected keys and tolerances; the other parts have no numeric check", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
    expect(subject.exam[0].parts[0].check).toBeUndefined();
    expect(subject.exam[0].parts[1].check).toBeUndefined();
    expect(subject.exam[1].parts[2].check).toBeUndefined();
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 5, 3, 3", () => {
    expect(flat(values.causalRows23)).toHaveLength(5);
    expect(flat(values.rowFree)).toHaveLength(3);
    expect(flat(values.rowMasked)).toHaveLength(3);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals pass every numeric part", () => {
    const TYPED = {
      causalRows23: "0.3302, 0.6698, 0.0879, 0.1784, 0.7337",
      rowFree: "0.5760, 0.2840, 0.1400",
      rowMasked: "0.6698, 0.3302, 0",
      combRow2: "1, 3, 0.1192, 0.8808",
      combRow3: "0.8808, 0.1192",
      outWeights: "0.6698, 0.3302, 0",
      outVector: "2.3395, 2.6605",
      outFree: "3.2722, 3.5482",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("a row-3 weight one digit off is rejected, and a wrong count is named", () => {
    const want = flat(values.causalRows23);
    expect(checkAnswer("0.3302, 0.6698, 0.0879, 0.1784, 0.7373", want).ok).toBe(false);
    expect(checkAnswer("0.3302, 0.6698", want)).toMatchObject({ ok: false, error: "Expected 5 numbers, got 2." });
  });

  it("the sum trap: the row-2 weight with its blocked key zeroed and renormalised is not the exam key", () => {
    // Writing 0.5760, 0.2840, 0 (the zeroed row) in place of the masked row fails the rowMasked part.
    expect(checkAnswer("0.5760, 0.2840, 0", flat(values.rowMasked)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps0 = subject.exam[0].parts[2].check.steps;
    expect(fill(steps0[0], values)).toBe("Scale every score by $\\sqrt{d_k}$ = 1.4142, then give each blocked key $-\\infty$: row 2 blocks its third key and row 3 blocks nothing.");
    const steps1 = subject.exam[1].parts[0].check.steps;
    expect(fill(steps1[0], values)).toContain("1.4142");
    expect(fill(steps1[0], values)).toContain("0.7071");
    expect(fill(steps1[0], values)).toContain("and 0.");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [
  ["1.4142", ["rowScaled.0", "sqrtDk", "row2Scaled.1"], 4],
  ["0.7071", ["rowScaled.1", "row2Scaled.0", "causalRow3Scaled.1"], 4],
  ["2.1213", ["causalRow3Scaled.2"], 4],
  ["0.5760", ["rowFree.0"], 4],
  ["0.2840", ["rowFree.1"], 4],
  ["0.1400", ["rowFree.2", "padFreeWeight"], 4],
  ["0.6698", ["rowMasked.0", "causalWeights.1.1"], 4],
  ["0.3302", ["rowMasked.1", "causalWeights.1.0"], 4],
  ["0.8600", ["zeroSum"], 4],
  ["0.0879", ["causalWeights.2.0"], 4],
  ["0.1784", ["causalWeights.2.1"], 4],
  ["0.7337", ["causalWeights.2.2"], 4],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1].length;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = t.s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
      for (const m of bare.matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) expect(joined.includes(lit), lit).toBe(true);
  });

  it("the blocked weight is written as 0 and the padding claims match the values", () => {
    expect(joined).toContain("exactly 0");
    expect(joined).toContain("0.8600");
    expect(values.zeroSum.toFixed(4)).toBe("0.8600");
    expect(values.padFreeWeight.toFixed(4)).toBe("0.1400");
  });

  it("no sentence claims a tolerance or a rounding gap; any such claim must be checked numerically (R40)", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wiring rules", () => {
  it("the bind module never imports the text module (text stays out of the entry chunk)", () => {
    const body = src("app/src/subjects/u4-3-1.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u4/text/u4-3-1.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u4-3-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-3-1");
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});
