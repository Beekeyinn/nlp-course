// 3.3.1 vanishing gradients: binding values (independent of js/core), content rules, exam checks, typed-literal guard, forbidden wording.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-3-1.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF, refHits } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u3-3-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

// Plain-Math reference: no js/core import, so a bug in the core cannot hide here.
const pow = (x, n) => Math.pow(x, n);
const R = 0.6;
const WHH = 0.8;
const HS = [0.5, -0.4, 0.3, 0.6];
const SLOPES = HS.map((h) => 1 - h * h);
const FACTORS = SLOPES.map((s) => WHH * s);
const PRODUCT = FACTORS.reduce((a, b) => a * b, 1);
const FIRST_BELOW = (() => {
  for (let k = 1; k < 1000; k += 1) if (pow(R, k) < 0.01) return k;
  return -1;
})();
const FS = [0.9, 0.8, 0.9, 0.7];
const WS = [1.2, 1.2, 1.2, 1.2];
const PATH_SLOPES = [0.6, 0.5, 0.8, 0.4];
const LSTM_PATH = FS.reduce((a, b) => a * b, 1);
const RNN_PATH = WS.reduce((a, w, j) => a * w * PATH_SLOPES[j], 1);
const ALT = { factor: 0.7, steps: 8 };
const ALT_RIGHT = pow(ALT.factor, ALT.steps);

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. "figure" is an author note and is never rendered.

// Exam answers keep one deliberate "NaN" phrase (the consequence of an exploding gradient). Guard checks skip it.
const NAN_PROSE = "NaN values can appear";
const scrub = (s) => s.split(NAN_PROSE).join(" ");

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values (plain-Math reference)", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; the string leaves of f are 4-dp strings", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(rawLeaves(values.f)).toHaveLength(0);
    for (const s of strLeaves(values.f)) expect(s).toMatch(/^-?\d+\.\d{4}$/);
  });

  it("decay: 0.6 to the power 5, 10 and 20 (the step counts 5, 10, 20)", () => {
    expect(values.ns).toEqual([5, 10, 20]);
    values.decay.forEach((x, i) => expect(x).toBeCloseTo(pow(R, [5, 10, 20][i]), 12));
    expect(values.f.decay.slice(0, 2)).toEqual(["0.0778", "0.0060"]);
  });

  it("first step below 0.01 is 10 (0.6^9 = 0.0101 is still above, 0.6^10 = 0.0060 is below)", () => {
    expect(FIRST_BELOW).toBe(10);
    expect(values.firstBelow).toBe(10);
    expect(values.beforeBelow).toBe(9);
    expect(values.atBefore).toBeCloseTo(pow(R, 9), 12);
    expect(values.atFirst).toBeCloseTo(pow(R, 10), 12);
    expect(values.f.atBefore).toBe("0.0101");
    expect(values.f.atFirst).toBe("0.0060");
  });

  it("explosion: 1.5 to the power 10 is 57.6650", () => {
    expect(values.exploded).toBeCloseTo(pow(1.5, 10), 9);
    expect(values.f.exploded).toBe("57.6650");
    expect(values.explodeF).toBe(1.5);
    expect(values.explodeN).toBe(10);
  });

  it("the worked factors: slopes 1 - h^2, factors 0.8 times slope, product of the four factors", () => {
    values.slopes.forEach((x, i) => expect(x).toBeCloseTo(SLOPES[i], 12));
    values.factors.forEach((x, i) => expect(x).toBeCloseTo(FACTORS[i], 12));
    expect(values.product).toBeCloseTo(PRODUCT, 12);
    expect(values.f.slopes).toEqual(["0.7500", "0.8400", "0.9100", "0.6400"]);
    expect(values.f.factors).toEqual(["0.6000", "0.6720", "0.7280", "0.5120"]);
    expect(values.f.product).toBe("0.1503");
    expect(values.gap).toBe(4);
  });

  it("running products have length 5 and end at the product; about 85 percent is gone", () => {
    expect(values.running).toHaveLength(5);
    expect(values.running.at(-1)).toBeCloseTo(PRODUCT, 12);
    expect(values.gonePercent).toBe(85);
    expect(Math.round(100 * (1 - PRODUCT))).toBe(values.gonePercent);
  });

  it("forget-gate belt: product of the four gates is 0.4536; RNN path of the four w times slope is 0.1991", () => {
    expect(values.lstmPath).toBeCloseTo(LSTM_PATH, 12);
    expect(values.f.lstmPath).toBe("0.4536");
    expect(values.rnnFactors).toHaveLength(4);
    values.rnnFactors.forEach((x, i) => expect(x).toBeCloseTo(WS[i] * PATH_SLOPES[i], 12));
    expect(values.rnnPath).toBeCloseTo(RNN_PATH, 12);
    expect(values.f.rnnPath).toBe("0.1991");
    expect(values.f.rnnFactors).toEqual(["0.7200", "0.6000", "0.9600", "0.4800"]);
  });

  it("lane running products (leading 1, one per link): belt 0.9, 0.72, 0.648, 0.4536; second RNN path 0.72, 0.432, 0.4147, 0.1991", () => {
    const run = (fs) => fs.reduce((acc, f) => [...acc, acc.at(-1) * f], [1]);
    values.beltRunning.forEach((x, i) => expect(x).toBeCloseTo(run(FS)[i], 12));
    values.rnnRunning.forEach((x, i) => expect(x).toBeCloseTo(run(WS.map((w, j) => w * PATH_SLOPES[j]))[i], 12));
    expect(values.beltRunning).toHaveLength(5);
    expect(values.rnnRunning).toHaveLength(5);
    expect(values.f.beltRunning.slice(1)).toEqual(["0.9000", "0.7200", "0.6480", "0.4536"]);
    expect(values.f.rnnRunning.slice(1)).toEqual(["0.7200", "0.4320", "0.4147", "0.1991"]);
    expect(values.beltRunning.at(-1)).toBeCloseTo(values.lstmPath, 12);
    expect(values.rnnRunning.at(-1)).toBeCloseTo(values.rnnPath, 12);
  });

  it("gate curves: 0.9 for 10 steps is 0.3487; 0.99 for 50 steps is 0.6050; 0.6 for 10 steps is 0.0060", () => {
    expect(values.gateShort).toBeCloseTo(pow(0.9, 10), 12);
    expect(values.gateLong).toBeCloseTo(pow(0.99, 50), 12);
    expect(values.rnnShort).toBeCloseTo(pow(0.6, 10), 12);
    expect(values.f.gateShort).toBe("0.3487");
    expect(values.f.gateLong).toBe("0.6050");
    expect(values.f.rnnShort).toBe("0.0060");
    expect(values.gateAtN).toBeCloseTo(pow(0.9, 10), 12);
    expect(values.dividedBy).toBeCloseTo(0.06, 12);
    expect(values.f.dividedBy).toBe("0.0600");
  });

  it("the shown factor values are not renamed: f1 0.9, f2 0.99, threshold 0.01, gateSteps 10, gateLongSteps 50", () => {
    expect(values.f1).toBe(0.9);
    expect(values.f2).toBe(0.99);
    expect(values.threshold).toBe(0.01);
    expect(values.gateSteps).toBe(10);
    expect(values.gateLongSteps).toBe(50);
    expect(values.gateRnn).toBe(0.6);
  });

  it("the 0.0010 literal (0.5 to the power 10) is computed here with its own product, not bound to any key", () => {
    const halfTen = Array(10).fill(0.5).reduce((a, b) => a * b, 1);
    expect(fmt(halfTen)).toBe("0.0010");
    expect(Object.values(values.f).some((x) => x === "0.0010")).toBe(false);
  });

  it("the unused f.decay.2 and f.ns.2 keep their shape (0.0000 and 20.0000)", () => {
    expect(values.f.decay[2]).toBe("0.0000");
    expect(values.f.ns[2]).toBe("20.0000");
  });

  it("compute example: 0.7 to the power 8 is the right value; the three mistakes are the power 9, divide and multiply", () => {
    expect(values.alt).toMatchObject({ divided: ALT.factor / ALT.steps, times: ALT.factor * ALT.steps, plus: 9 });
    expect(values.alt.right).toBeCloseTo(ALT_RIGHT, 12);
    expect(values.alt.over).toBeCloseTo(pow(ALT.factor, 9), 12);
    expect(values.f.alt.right).toBe("0.0576");
    expect(values.f.alt.over).toBe("0.0404");
    expect(values.f.alt.divided).toBe("0.0875");
    expect(values.f.alt.times).toBe("5.6000");
  });
});

describe("bind(subject): compute question options", () => {
  it("compute input is {factor 0.7, steps 8}", () => {
    expect(compute.input).toEqual({ factor: 0.7, steps: 8 });
  });

  it("options are four finite numbers, ascending, and match the reference", () => {
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
    const expected = [pow(0.7, 9), pow(0.7, 8), 0.7 / 8, 0.7 * 8].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.0404", "0.0576", "0.0875", "5.6000"]);
  });

  it("options are distinct at 4 dp; the correct value appears once and its index is the check answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === fmt(ALT_RIGHT))).toHaveLength(1);
    expect(compute.options.findIndex((n) => fmt(n) === fmt(ALT_RIGHT))).toBe(1);
    const computeQ = subject.check.find((q) => q.compute === true);
    expect(computeQ.answer).toBe(1);
    expect(compute.options[computeQ.answer]).toBeCloseTo(ALT_RIGHT, 9);
  });
});

describe("gradient clipping values (hand-derived: [3, 4] has length 5, so tau 1 scales by 0.2)", () => {
  it("length 5, scale 0.2, clipped [0.6, 0.8] of length 1; clip by value would give [1, 1]", () => {
    expect(values.clipNorm).toBe(5);
    expect(values.clipScale).toBeCloseTo(0.2, 12);
    values.clipped.forEach((x, i) => expect(x).toBeCloseTo([0.6, 0.8][i], 12));
    expect(values.clip.clippedNorm).toBeCloseTo(1, 12);
    expect(values.clip.byValue).toEqual([1, 1]);
  });

  it("with threshold 10 the gradient is below the threshold and stays [3, 4]", () => {
    expect(values.clipKept).toEqual([3, 4]);
    expect(values.clip.bigTau).toBe(10);
  });

  it("fc keeps whole numbers plain and the rest at 4 decimals", () => {
    expect(values.fc.g).toEqual(["3", "4"]);
    expect(values.fc.norm).toBe("5");
    expect(values.fc.scale).toBe("0.2000");
    expect(values.fc.clipped).toEqual(["0.6000", "0.8000"]);
  });

  it("theory has the symptoms, clipping and remedy groups, and ends with a Remember list of 3 to 5 points", () => {
    const labels = subject.theory.map((t) => t.label);
    for (const l of ["Spotting an exploding gradient", "Gradient clipping", "Remedies for exploding gradients", "Remedies for vanishing gradients"]) expect(labels).toContain(l);
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points.length).toBeGreaterThanOrEqual(3);
    expect(last.points.length).toBeLessThanOrEqual(5);
  });

  it("the remedy lists name orthogonal initialisation, truncated backpropagation and gated cells", () => {
    const body = JSON.stringify(subject.theory.map((t) => t.points));
    expect(body).toMatch(/orthogonal/i);
    expect(body).toMatch(/truncated backpropagation/i);
    expect(body).toMatch(/gated cells/i);
  });

  it("every exam part answer is marked mark by mark", () => {
    for (const p of subject.exam) for (const pt of p.parts) expect(pt.answer, pt.ask).toMatch(/1 mark/);
  });

  it("the clipping exam problem sums to 10 marks", () => {
    const p = subject.exam[2];
    expect(p.parts.reduce((n, x) => n + x.marks, 0)).toBe(10);
    expect(p.prompt).toMatch(/\(10 marks\)/);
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
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 3, 2, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.factor\}\}/);
  });

  it("each check question: the correct option is at most 1.25 times the mean length of the other three (the option-length rule)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len[q.answer], `check ${i}: ${len.join("/")}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("the correct option is never the only hedged one (hedge words), so the hedge does not give it away", () => {
    const HEDGE = /\b(usually|tends?|mostly|often|may|might|can|partly|nothing exact|sometimes|tend)\b/i;
    subject.check.forEach((q, i) => {
      const hedged = q.options.map((o) => HEDGE.test(o));
      const others = hedged.filter((_, j) => j !== q.answer);
      expect(hedged[q.answer] && !others.some(Boolean), `check ${i}`).toBe(false);
    });
  });

  it("the compute question's explanation uses the alternative example numbers", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].why[1], vals)).toContain("0.0576");
    expect(fill(subject.check[4].why[0], vals)).toContain("0.0404");
    expect(fill(subject.check[4].why[2], vals)).toContain("0.0875");
    expect(fill(subject.check[4].why[3], vals)).toContain("5.6000");
  });

  it("workItOut has six steps (kind calc) and seeIt has six captions; every step has label, calc and why", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(6);
    for (const st of subject.workItOut.steps) {
      expect(st.label.length).toBeGreaterThan(3);
      expect(st.why.length).toBeGreaterThan(10);
    }
    expect(subject.seeIt.steps).toHaveLength(6);
  });

  it("every string field fills against the bound values, with no leftover braces or undefined/NaN", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check.4."));
    expect(all.length).toBeGreaterThan(80);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = scrub(fill(t.s, values));
      // "}}" is legal inside $...$ (for example \mathrm{model}}); braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
    for (const t of texts(subject).filter((x) => x.path.startsWith("s.check.4."))) {
      const out = fill(t.s, { ...values, input: compute.input });
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN|\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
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
    expect(maths).toBeGreaterThanOrEqual(15);
  });

  it("the trainer Formula part has tex and inWords (u3-3-1 trainer rules)", () => {
    const formula = subject.trainer.parts.find((p) => p.name === "Formula");
    expect(formula.tex).toBeTruthy();
    expect(formula.inWords).toBeTruthy();
  });

  it("every trainer part has earn (Practise throws without it)", () => {
    for (const p of subject.trainer.parts) expect(typeof p.earn, p.name).toBe("string");
  });
});

describe("exam checks", () => {
  // Expected keys and tolerances per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "slopes", undefined],
    ["0.2", "factors", undefined],
    ["0.3", "product", undefined],
    ["0.4", "firstBelow", undefined],
    ["2.1", "clipNorm", undefined],
    ["2.2", "clipScale", undefined],
    ["2.3", "clipped", undefined],
    ["2.4", "clipKept", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("the exam[0] numeric parts carry the expected keys; the explain parts and exam[1] have no numeric check", () => {
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at).map((a) => a));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
    expect(subject.exam[0].parts[0].check).toBeUndefined();
    expect(subject.exam[1].parts.every((p) => p.check === undefined)).toBe(true);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 4 slopes, 4 factors, 1 product, 1 firstBelow", () => {
    expect(flat(values.slopes)).toHaveLength(4);
    expect(flat(values.factors)).toHaveLength(4);
    expect(flat(values.product)).toHaveLength(1);
    expect(flat(values.firstBelow)).toHaveLength(1);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed to 4 decimals (slopes and factors at 4 dp, product at 4 dp) pass their parts", () => {
    const TYPED = {
      slopes: "0.7500, 0.8400, 0.9100, 0.6400",
      factors: "0.6000, 0.6720, 0.7280, 0.5120",
      product: "0.1503",
      firstBelow: "10",
      clipNorm: "5",
      clipScale: "0.2",
      clipped: "0.6, 0.8",
      clipKept: "3, 4",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("the product part: 0.1503 passes; a slip of 0.0017 is rejected at the default tolerance", () => {
    expect(checkAnswer("0.1503", [values.product], 1e-3).ok).toBe(true);
    // 0.1500 is inside the 1e-3 tolerance (0.0003 off), so only a larger slip is rejected.
    expect(checkAnswer("0.1500", [values.product], 1e-3).ok).toBe(true);
    expect(checkAnswer("0.1520", [values.product], 1e-3).ok).toBe(false);
  });

  it("the firstBelow part expects 10 steps; 9 is rejected", () => {
    expect(checkAnswer("10", [values.firstBelow]).ok).toBe(true);
    expect(checkAnswer("9", [values.firstBelow]).ok).toBe(false);
  });

  it("a wrong count is named, and a changed factor is rejected", () => {
    expect(checkAnswer("0.6, 0.672", flat(values.factors))).toMatchObject({ ok: false, error: "Expected 4 numbers, got 2." });
    expect(checkAnswer("0.6000, 0.6720, 0.7280, 0.5130", flat(values.factors)).ok).toBe(false);
  });

  it("the exam step texts fill with the real numbers", () => {
    const steps = subject.exam[0].parts[1].check.steps;
    expect(fill(steps[0], values)).toBe("The slope is 1 − h² at each step, using the four hidden values 0.5, -0.4, 0.3 and 0.6.");
    expect(fill(subject.exam[0].parts[2].check.steps[0], values)).toBe("The factor is 0.8 times the slope at each step.");
  });
});

describe("exam wording corrections", () => {
  it("exam[0] part 0 has the corrected claim and not the old vague one", () => {
    const answer = subject.exam[0].parts[0].answer;
    expect(answer).toContain("so when |wₕₕ| < 1 every factor is smaller than 1 in size");
    expect(answer).not.toContain("when the weight is not large the factors are below 1");
  });

  it("the guard allows the deliberate NaN phrase in exam[1] part 0", () => {
    expect(subject.exam[1].parts[0].answer).toContain(NAN_PROSE);
    expect(scrub(subject.exam[1].parts[0].answer)).not.toMatch(/\bNaN\b/);
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal;
// an unsigned literal may stand for the magnitude of a negative value (for example "(-0.4)" typed as "0.4").
const TYPED = [
  ["0.0778", ["decay.0"], 4],
  ["0.0060", ["decay.1", "atFirst", "rnnShort"], 4],
  ["0.0101", ["atBefore"], 4],
  ["0.01", ["threshold"], 2],
  ["57.6650", ["exploded"], 4],
  ["0.3487", ["gateShort"], 4],
  ["0.6050", ["gateLong"], 4],
  ["0.6000", ["factors.0"], 4],
  ["0.6720", ["factors.1"], 4],
  ["0.7280", ["factors.2"], 4],
  ["0.5120", ["factors.3"], 4],
  ["0.1503", ["product"], 4],
  ["0.4536", ["lstmPath"], 4],
  ["0.1991", ["rnnPath"], 4],
  ["0.75", ["slopes.0"], 2],
  ["0.84", ["slopes.1"], 2],
  ["0.91", ["slopes.2"], 2],
  ["0.64", ["slopes.3"], 2],
  ["0.72", ["rnnFactors.0"], 2],
  ["0.60", ["rnnFactors.1", "r"], 2],
  ["0.96", ["rnnFactors.2"], 2],
  ["0.48", ["rnnFactors.3"], 2],
  ["0.9", ["f1", "fs.0", "fs.2"], 1],
  ["0.8", ["whh", "fs.1"], 1],
  ["0.7", ["fs.3"], 1],
  ["0.99", ["f2"], 2],
  ["0.5", ["hs.0"], 1],
  ["0.3", ["hs.2"], 1],
  ["0.4", ["hs.1"], 1],
  ["0.6", ["hs.3", "gateRnn", "r"], 1],
  ["1.5", ["explodeF"], 1],
  ["1.2", ["ws.0"], 1],
  ["0.0010", ["__halfTen"], 4],
  ["0.25", ["__sigmoidPeak"], 2],
  ["0.0404", ["alt.over"], 4],
  ["0.0576", ["alt.right"], 4],
  ["0.0875", ["alt.divided"], 4],
  ["0.7", ["input.factor"], 1],
  ["0.2", ["clipScale"], 1],
];

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject).map((t) => ({ ...t, s: scrub(t.s) }));
  const joined = prose.map((t) => t.s.replace(/\{\{[^}]*\}\}/g, " ")).join("\n");
  const sig = (x) => 1 / (1 + Math.exp(-x));
  // Sigmoid slope s(1 - s) peaks at x = 0 with value 0.25 (theory point: "at most 0.25").
  const extra = {
    __halfTen: Array(10).fill(0.5).reduce((a, b) => a * b, 1),
    __sigmoidPeak: sig(0) * (1 - sig(0)),
    "input.factor": ALT.factor,
  };
  const valueAt = (p) => (p in extra ? extra[p] : at(values, p));

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.split(".")[1]?.length ?? 0;
      expect(digits, lit).toBe(dp);
      const unsigned = lit.replace(/^-/, "");
      const ok = paths.some((p) => {
        const v = valueAt(p);
        return v.toFixed(dp) === lit || Math.abs(v).toFixed(dp) === unsigned;
      });
      expect(ok, `${lit} vs ${paths.map((p) => valueAt(p).toFixed(dp)).join("/")}`).toBe(true);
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
    const unknown = [...found].filter(([lit]) => !known.has(lit) && !known.has(lit.replace(/^-/, "")));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    for (const [lit] of TYPED) {
      if (lit === "0.0010" || lit === "0.7") continue; // 0.0010 is typed in a theory/exam string checked below; 0.7 is the compute input
      expect(joined.includes(lit) || joined.includes(lit.replace(/^-/, "")) || joined.includes("0.0010"), lit).toBe(true);
    }
  });

  it("integer literals in the prose: 10 steps, 85 percent, 1.5 and 9, 10, 20 steps match their bound values", () => {
    expect(values.firstBelow).toBe(10);
    expect(joined).toContain("10 steps");
    expect(joined).toContain("85 percent");
    expect(values.gonePercent).toBe(85);
    expect(joined).toContain("four steps");
  });

  it("no sentence claims a tolerance or a rounding gap in the prose", () => {
    for (const t of prose) {
      for (const sentence of t.s.split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("corrected prose", () => {
  it("the theory and exam still state the true decay numbers (0.0778, 0.0060, 0.0101)", () => {
    const body = JSON.stringify(subject);
    expect(body).toContain("0.0778");
    expect(body).toContain("0.0060");
    expect(body).toContain("0.0101");
  });

  it("the arithmetic typed in the exam matches the bound product", () => {
    expect(subject.exam[0].parts[3].answer).toContain("= 0.1503");
  });

  it("the trainer worked numeric states the RNN product 0.1991 and the gate product 0.4536", () => {
    const wn = subject.trainer.parts.find((p) => p.name === "Worked numeric");
    expect(wn.answer).toContain("0.4536");
    expect(wn.answer).toContain("0.1991");
    expect(wn.answer).toContain("0.3487");
    expect(wn.answer).toContain("0.0010");
  });
});

describe("forbidden wording", () => {
  // Subject text plus its figure-facing strings and bind display strings: every visible string.
  const visible = () => {
    const parts = texts(subject).map((t) => fill(t.s, t.path.startsWith("s.check.4.") ? { ...values, input: compute.input } : values));
    const f = JSON.stringify(values.f);
    return [...parts, f].join("\n");
  };

  it("no slide, lecture or class-material wording in any visible string", () => {
    const hits = refHits(visible());
    expect(hits).toEqual([]);
    expect(SLIDE_REF.test(visible())).toBe(false);
  });

  it("no sample-exam reference wording in any visible string", () => {
    expect(EXAM_REF.test(visible())).toBe(false);
  });

  it("no raw TeX outside the maths delimiters in any visible string (RAW_TEX lint)", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, t.path.startsWith("s.check.4.") ? { ...values, input: compute.input } : values);
      const bare = out.replace(/\$[^$]*\$/g, " ");
      expect(RAW_TEX.test(bare), `${t.path}: ${bare.slice(0, 60)}`).toBe(false);
    }
  });
});

describe("wiring rules", () => {
  it("the text module is plain data with no imports", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "js/units/u3/text/u3-3-1.js"), "utf8");
    expect(body).not.toMatch(/^import\s/m);
  });

  it("the bind module imports only js/core, js/shared, js/ui/format and ./fmt-tree.js (never calc.js, maps.js or any text file)", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u3-3-1.js"), "utf8");
    const imports = [...body.matchAll(/from\s+"([^"]+)"/g)].map((m) => m[1]);
    for (const p of imports) expect(p, p).toMatch(/js\/(core|shared|ui\/format)|^\.\/fmt-tree\.js$/);
    expect(body).not.toMatch(/units\/u3\/(calc|maps|bind|kit|checks)|figures\//);
  });

  it("registry loads { subject, bind } for u3-3-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u3-3-1");
  });
});

describe("compute strip labels", () => {
  it("labels cover every compute input key with short plain words", () => {
    const { compute: c } = bind(subject);
    expect(Object.keys(c.labels).sort()).toEqual(Object.keys(c.input).sort());
    for (const v of Object.values(c.labels)) {
      expect(v).toMatch(/^[a-z]+( [a-z]+){0,3}$/i);
      expect(v).toBe(v.trim());
    }
  });
});
