// 3.2.2 BPTT: binding values recomputed in plain Math, content rules, exam checks, typed-literal guard, forbidden wording.
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-2-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF, refHits } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u3-2-2.js";
import { rawLeaves, strLeaves } from "../test/subjectContract.js";

// Independent reference (plain Math, not js/core): scalar RNN h_t = tanh(whh h_{t-1} + wxh x_t + b), L = 1/2 (h_T - y)^2.
const fwd = (whh, wxh, b, xs, h0) => {
  let h = h0;
  const hs = [];
  const slopes = [];
  for (const x of xs) {
    h = Math.tanh(whh * h + wxh * x + b);
    hs.push(h);
    slopes.push(1 - h * h);
  }
  return { hs, slopes };
};
const lossOf = (whh, wxh, b, xs, h0, y) => {
  const { hs } = fwd(whh, wxh, b, xs, h0);
  return 0.5 * (hs[hs.length - 1] - y) ** 2;
};
const ref = (p, xs, h0, y) => {
  const { hs, slopes } = fwd(p.whh, p.wxh, p.b, xs, h0);
  const T = xs.length;
  const hPrev = [h0, ...hs]; // hPrev[t] = h_t, t = 0..T
  const dh = new Array(T + 1); // dh[t] = dL/dh_t
  const da = new Array(T + 1); // da[t] = delta_t = dh[t] (1 - h_t^2), t = 1..T
  dh[T] = hs[T - 1] - y;
  const terms = new Array(T); // terms[k-1] = delta_k h_{k-1}
  for (let t = T; t >= 1; t--) {
    da[t] = dh[t] * slopes[t - 1];
    dh[t - 1] = p.whh * da[t];
    terms[t - 1] = da[t] * hPrev[t - 1];
  }
  const gW = terms.reduce((a, v) => a + v, 0);
  return { h: hs, slopes, loss: 0.5 * (hs[T - 1] - y) ** 2, dh, delta: da.slice(1), terms, gW };
};

const RNN = { whh: 0.5, wxh: 1, b: 0 };
const XS = [1, 0.5, -1];
const R = ref(RNN, XS, 0, 0.5);
const ETA = 0.1;
const next = RNN.whh - ETA * R.gW;
const lossAfterAll = lossOf(next, 1, 0, XS, 0, 0.5);
const lastGrad = R.terms[2];
const nextLast = RNN.whh - ETA * lastGrad;
const lossAfterLast = lossOf(nextLast, 1, 0, XS, 0, 0.5);

const EX = ref({ whh: 1, wxh: 1, b: 0 }, [1, 0], 0, 0);
const EX_NEXT = 1 - 0.5 * EX.gW;

// Independent per-step-loss reference in plain Math: L = sum 1/2 (h_t - y_t)^2; central finite difference for the gradients.
const seqLoss = (p, xs, ys) => fwd(p.whh, p.wxh, p.b, xs, 0).hs.reduce((a, h, t) => a + 0.5 * (h - ys[t]) ** 2, 0);
const seqGrad = (p, xs, ys, k) => (seqLoss({ ...p, [k]: p[k] + 1e-6 }, xs, ys) - seqLoss({ ...p, [k]: p[k] - 1e-6 }, xs, ys)) / 2e-6;
const SEQ_YS = [0.5, 0.5, 0.5];
const EXS = { p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0], ys: [0, 0] };

const ALT_H = 0.5;
const ALT_Y = 0.2;

const hsOf = (k) => fwd(RNN.whh, RNN.wxh, RNN.b, XS, 0).hs[k];
const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every visible string with its path. figure, data and identifiers are not shown to students.
const SKIP_KEYS = new Set(["figure", "data", "expectedKey", "id", "kind"]);
function texts(v, key = "", path = "s", out = []) {
  if (typeof v === "string") {
    if (!SKIP_KEYS.has(key)) out.push({ path, key, s: v });
  } else if (Array.isArray(v)) v.forEach((x, i) => texts(x, key, `${path}.${i}`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (!SKIP_KEYS.has(k)) texts(x, k, `${path}.${k}`, out);
  }
  return out;
}
const COMPUTE_PATH = /^s\.check\.4\./;

const bound = bind(subject);
const { values, compute } = bound;

describe("bind(subject): raw values against the plain-Math reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite (f and the input shape are checked separately)", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(50);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("h, slopes, loss, dh, delta and terms match the reference for the rnn example", () => {
    values.h.forEach((x, i) => expect(x).toBeCloseTo(R.h[i], 9));
    values.slopes.forEach((x, i) => expect(x).toBeCloseTo(R.slopes[i], 9));
    expect(values.loss).toBeCloseTo(R.loss, 9);
    expect(values.dh).toHaveLength(4);
    values.dh.forEach((x, i) => expect(x).toBeCloseTo(R.dh[i], 9));
    expect(values.delta).toHaveLength(3);
    values.delta.forEach((x, i) => expect(x).toBeCloseTo(R.delta[i], 9));
    expect(values.terms).toHaveLength(3);
    values.terms.forEach((x, i) => expect(x).toBeCloseTo(R.terms[i], 9));
  });

  it("the printed sign is right: h3 is -0.5694, dh3 is -1.0694, delta3 is -0.7227", () => {
    expect(values.h[2]).toBeCloseTo(-0.5693704391679044, 9);
    expect(values.dh[3]).toBeCloseTo(-1.0693704391679044, 9);
    expect(values.delta[2]).toBeCloseTo(-0.7226990461082475, 9);
  });

  it("terms[0] is +0, not -0 (h0 = 0 would otherwise give a minus zero)", () => {
    expect(Object.is(values.terms[0], 0)).toBe(true);
    expect(values.f.terms[0]).toBe("0.0000");
  });

  it("running: the weight gradient as the backward sweep adds it (step 3, then 2, then 1) ends at the full gradient", () => {
    expect(values.running).toHaveLength(3);
    expect(values.running[0]).toBeCloseTo(R.terms[2], 9);
    expect(values.running[1]).toBeCloseTo(R.terms[2] + R.terms[1], 9);
    expect(values.running[2]).toBeCloseTo(R.gW, 9);
    expect(values.f.running).toEqual(["-0.5108", "-0.6485", "-0.6485"]);
  });

  it("weight gradient, update and loss after the update (all steps, w_hh only) match the reference", () => {
    expect(values.gW).toBeCloseTo(R.gW, 9);
    expect(values.gW).toBeCloseTo(-0.6485300423376037, 9);
    expect(values.next).toBeCloseTo(next, 9);
    expect(values.lossAfter).toBeCloseTo(lossAfterAll, 9);
    expect(values.allSteps.gW).toBeCloseTo(values.gW, 12);
    expect(values.allSteps.next).toBeCloseTo(values.next, 12);
    expect(values.allSteps.lossAfter).toBeCloseTo(values.lossAfter, 12);
  });

  it("last-step-only gradient is the last term alone, with its own update and loss", () => {
    expect(values.onlyLast.gW).toBeCloseTo(lastGrad, 9);
    expect(values.onlyLast.gW).toBeCloseTo(-0.510816990058532, 9);
    expect(values.onlyLast.next).toBeCloseTo(nextLast, 9);
    expect(values.onlyLast.lossAfter).toBeCloseTo(lossAfterLast, 9);
    expect(values.onlyLast.lossAfter).toBeGreaterThan(values.allSteps.lossAfter);
  });

  it("factors are w_hh times each slope; their product matches the reference", () => {
    expect(values.factors).toHaveLength(3);
    values.factors.forEach((x, i) => expect(x).toBeCloseTo(RNN.whh * R.slopes[i], 9));
    expect(values.product).toBeCloseTo(R.slopes.reduce((a, s) => a * RNN.whh * s, 1), 9);
  });

  it("truncation: 12 steps in segments of 4 make 3 segments with 8 steps after the first", () => {
    expect(values.truncSteps).toBe(12);
    expect(values.truncSegment).toBe(4);
    expect(values.truncSegments).toBe(3);
    expect(values.truncRest).toBe(8);
    expect(subject.data.truncated).toEqual({ steps: 12, segment: 4 });
  });

  it("exam forward: h1 = tanh(1), h2 = tanh(h1), loss 1/2 h2^2 (target 0) match the reference", () => {
    values.examH.forEach((x, i) => expect(x).toBeCloseTo(EX.h[i], 9));
    expect(values.examLoss).toBeCloseTo(EX.loss, 9);
    expect(values.examLoss).toBeCloseTo(0.20609162498408404, 9);
    expect(values.examForward).toHaveLength(2);
  });

  it("exam backward: [dh2, delta2, dh1, delta1] and the weight gradient match the reference", () => {
    expect(values.examBackward[0]).toBeCloseTo(EX.dh[2], 9);
    expect(values.examBackward[1]).toBeCloseTo(EX.delta[1], 9);
    expect(values.examBackward[2]).toBeCloseTo(EX.dh[1], 9);
    expect(values.examBackward[3]).toBeCloseTo(EX.delta[0], 9);
    expect(values.examGrad).toBeCloseTo(EX.gW, 9);
    expect(values.examGrad).toBeCloseTo(0.2874158602163463, 9);
    expect(values.examNext).toBeCloseTo(EX_NEXT, 9);
    expect(values.examNext).toBeCloseTo(0.8562920698918268, 9);
  });

  it("the compute example (h = 0.5, y = 0.2): err 0.3, slope 0.75, delta 0.225, 1-h 0.5, h^2 0.25", () => {
    const err = ALT_H - ALT_Y;
    const slope = 1 - ALT_H * ALT_H;
    expect(values.alt.err).toBeCloseTo(err, 12);
    expect(values.alt.slope).toBeCloseTo(slope, 12);
    expect(values.alt.delta).toBeCloseTo(err * slope, 12);
    expect(values.alt.oneMinusH).toBeCloseTo(0.5, 12);
    expect(values.alt.hSquared).toBeCloseTo(0.25, 12);
    expect(compute.input).toEqual({ h: ALT_H, y: ALT_Y });
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the printed numbers", () => {
    expect(values.f.h.slice(0, 2)).toEqual(["0.7616", "0.7068"]);
    expect(values.f.h[2]).toBe("-0.5694");
    expect(values.f.loss).toBe("0.5718");
    expect(values.f.dh[3]).toBe("-1.0694");
    expect(values.f.delta[2]).toBe("-0.7227");
    expect(values.f.gW).toBe("-0.6485");
    expect(values.f.next).toBe("0.5649");
    expect(values.f.terms[1]).toBe("-0.1377");
    expect(values.f.terms[2]).toBe("-0.5108");
    expect(values.f.product).toBe("0.0178");
    expect(values.f.examLoss).toBe("0.2061");
    expect(values.f.examGrad).toBe("0.2874");
    expect(values.f.examNext).toBe("0.8563");
    expect(values.f.alt.delta).toBe("0.2250");
  });

  it("every f leaf is a 4-decimal string, with no NaN, undefined or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0);
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(50);
    for (const s of strings) expect(s).toMatch(/^-?\d+\.\d{4}$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|∞/);
  });

  it("f has the same shape as the raw values (every raw key has its string twin)", () => {
    expect(Object.keys(values.f).sort()).toEqual(Object.keys(values).filter((k) => k !== "f").sort());
  });
});

describe("compute question", () => {
  it("has exactly one compute question, at index 4, and four options that are finite numbers", () => {
    expect(subject.check.filter((q) => q.compute === true)).toHaveLength(1);
    expect(subject.check[4].compute).toBe(true);
    expect(compute.options).toHaveLength(4);
    for (const n of compute.options) expect(Number.isFinite(n)).toBe(true);
  });

  it("the options are the right value and three named mistakes, ascending, matching the reference", () => {
    const err = ALT_H - ALT_Y;
    const slope = 1 - ALT_H * ALT_H;
    const expected = [err * ALT_H * ALT_H, err * (1 - ALT_H), err * slope, err].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.0750", "0.1500", "0.2250", "0.3000"]);
  });

  it("the options are distinct at 4 dp and the correct value 0.2250 appears once, at index 2 = check answer", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.2250")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.2250");
    expect(subject.check[4].answer).toBe(2);
  });

  it("the stem and each option fill with the input; the explanations name the numbers", () => {
    const vals = { ...values, input: compute.input };
    subject.check[4].options.forEach((o) => expect(() => fill(o, vals)).not.toThrow());
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.h\}\}/);
    const why = subject.check[4].why.map((w) => fill(w, vals));
    expect(why[0]).toContain("0.2500");
    expect(why[1]).toContain("0.5000");
    expect(why[2]).toContain("0.2250");
    expect(why[3]).toContain("0.3000");
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, exactly one compute question, and the expected answer indexes", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 0, 3, 1, 2]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each why starts Correct for the answer and Not correct for every other option, in option order", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        if (j === q.answer) expect(w, `check ${i} option ${j}`).toMatch(/^Correct:/);
        else expect(w, `check ${i} option ${j}`).toMatch(/^Not correct:/);
      });
    });
  });

  it("the correct option is not conspicuously longer: at most 1.25 times the mean of the other three (per question)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      const len = q.options.map((o) => fill(o, vals).length);
      const others = len.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / others.length;
      expect(len[q.answer] / mean, `check ${i}: ${len.join("/")}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question and option fills with the bound values, with no leftover braces", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      for (const s of [q.q, ...q.options, ...q.why]) {
        const out = fill(s, vals);
        expect(out, `check ${i}`).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      }
    });
  });

  it("the reworded claims are present and the unsourced or overstated ones are gone", () => {
    const all = texts(subject).map((t) => t.s).join("\n");
    expect(all).toContain("It is used when a sequence is too long to backpropagate through in full.");
    expect(all).not.toMatch(/recommended beyond a few hundred steps|recommended for sequences of more than a few hundred steps/);
    expect(all).toContain("If the factors stay below 1 the product shrinks towards zero");
    expect(all).not.toMatch(/cannot be learned|early inputs cannot/);
    expect(all).not.toMatch(/the product vanishes/);
  });

  it("the filled Intuition text prints the bound terms, the last-step gradient and both loss values", () => {
    const txt = fill(subject.intuition.text, values);
    expect(txt).toContain("0.0000, -0.1377 and -0.5108");
    expect(txt).toContain("add up to -0.6485");
    expect(txt).toContain("gives -0.5108");
    expect(txt).toContain("falls to 0.5378 instead of 0.5283");
  });

  it("the truncation claim has no unsourced threshold number", () => {
    const all = texts(subject).map((t) => t.s).join("\n");
    expect(all).not.toMatch(/\bfew hundred\b/);
  });

  it("every string field fills against the bound values with no leftover braces, the compute stem uses its input", () => {
    const all = texts(subject);
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      const vals = COMPUTE_PATH.test(t.path) ? { ...values, input: compute.input } : values;
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, vals);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = COMPUTE_PATH.test(t.path) ? { ...values, input: compute.input } : values;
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

  it("forbidden wording: no slide, lecture, class-material or sample-exam reference in any visible string", () => {
    const hits = [];
    for (const t of texts(subject)) {
      const vals = COMPUTE_PATH.test(t.path) ? { ...values, input: compute.input } : values;
      const plain = fill(t.s, vals);
      for (const h of refHits(plain)) hits.push(`${t.path}: ${h}`);
      expect(SLIDE_REF.test(plain), t.path).toBe(false);
      expect(EXAM_REF.test(plain), t.path).toBe(false);
      expect(RAW_TEX.test(plain.replace(/\$[^$]*\$/g, " ")), t.path).toBe(false);
    }
    expect(hits).toEqual([]);
  });

  it("seeIt has eight captions (three forward, loss, three backward, update) and workItOut has eleven steps (seven, then input weight and bias, all three updated, per-step loss, error at every state)", () => {
    expect(subject.seeIt.steps).toHaveLength(8);
    expect(subject.workItOut.steps).toHaveLength(11);
    expect(subject.workItOut.kind).toBe("calc");
  });

  it("the exam items each carry ten marks", () => {
    for (const item of subject.exam) {
      expect(item.parts.reduce((s, p) => s + p.marks, 0)).toBe(10);
    }
  });
});

describe("input weight, bias and per-step loss", () => {
  it("w_xh gradient = sum of delta_t x_t = 0.5943 and bias gradient = sum of delta_t = -0.9415, both matching a finite difference", () => {
    const d = values.delta;
    expect(values.gWxh).toBeCloseTo(d[0] * XS[0] + d[1] * XS[1] + d[2] * XS[2], 12);
    expect(values.gb).toBeCloseTo(d[0] + d[1] + d[2], 12);
    expect(values.gWxh).toBeCloseTo(0.5943, 4);
    expect(values.gb).toBeCloseTo(-0.9415, 4);
    const lossFinal = (p) => lossOf(p.whh, p.wxh, p.b, XS, 0, 0.5);
    expect(values.gWxh).toBeCloseTo((lossFinal({ ...RNN, wxh: 1 + 1e-6 }) - lossFinal({ ...RNN, wxh: 1 - 1e-6 })) / 2e-6, 7);
    expect(values.gb).toBeCloseTo((lossFinal({ ...RNN, b: 1e-6 }) - lossFinal({ ...RNN, b: -1e-6 })) / 2e-6, 7);
  });

  it("moving all three parameters gives w_hh 0.5649, w_xh 0.9406, b 0.0941 and a loss of 0.3989 (below the w_hh-only loss)", () => {
    expect(values.all.whh).toBeCloseTo(0.5649, 4);
    expect(values.all.wxh).toBeCloseTo(0.9406, 4);
    expect(values.all.b).toBeCloseTo(0.0941, 4);
    expect(values.all.lossAfter).toBeCloseTo(lossOf(values.all.whh, values.all.wxh, values.all.b, XS, 0, 0.5), 12);
    expect(values.all.lossAfter).toBeCloseTo(0.3989, 4);
    expect(values.all.lossAfter).toBeLessThan(values.lossAfter);
  });

  it("per-step loss with every target 0.5: 0.0342, 0.0214, 0.5718, total 0.6274; gradient matches the finite difference", () => {
    const hs = fwd(RNN.whh, RNN.wxh, RNN.b, XS, 0).hs;
    values.seq.losses.forEach((l, t) => expect(l).toBeCloseTo(0.5 * (hs[t] - 0.5) ** 2, 12));
    expect(values.seq.loss).toBeCloseTo(seqLoss(RNN, XS, SEQ_YS), 12);
    expect(values.seq.loss).toBeCloseTo(0.6274, 4);
    expect(values.seq.gWhh).toBeCloseTo(seqGrad(RNN, XS, SEQ_YS, "whh"), 7);
    expect(values.seq.gWxh).toBeCloseTo(seqGrad(RNN, XS, SEQ_YS, "wxh"), 7);
    expect(values.seq.gb).toBeCloseTo(seqGrad(RNN, XS, SEQ_YS, "b"), 7);
    expect(values.seq.gWhh).toBeCloseTo(-0.5697, 4);
  });

  it("the gradient at h_2 is its own error 0.2068 plus w_hh times delta_3 = -0.3613, giving -0.1545", () => {
    expect(values.seq.own[1]).toBeCloseTo(hsOf(1) - 0.5, 12);
    expect(values.seq.dh[1]).toBeCloseTo(values.seq.own[1] + RNN.whh * values.seq.da[2], 12);
    expect(values.seq.dh[1]).toBeCloseTo(-0.1545, 4);
    // The last step has no later step to hear from: its gradient is its own error.
    expect(values.seq.dh[2]).toBeCloseTo(values.seq.own[2], 12);
  });

  it("exam item 3 (targets 0, w_hh 1, x = [1, 0]): losses 0.2900, 0.2061, total 0.4961; gradients 0.4783 and 0.8557 match the finite difference", () => {
    expect(values.examSeqLoss[2]).toBeCloseTo(seqLoss(EXS.p, EXS.xs, EXS.ys), 12);
    expect(values.examSeqLoss[0] + values.examSeqLoss[1]).toBeCloseTo(values.examSeqLoss[2], 12);
    expect(values.examSeqInput[0]).toBeCloseTo(seqGrad(EXS.p, EXS.xs, EXS.ys, "wxh"), 7);
    expect(values.examSeqInput[1]).toBeCloseTo(seqGrad(EXS.p, EXS.xs, EXS.ys, "b"), 7);
    expect(values.examSeqBackward[2]).toBeCloseTo(1.139, 3); // 0.7616 own error + 0.3774 returned
  });
});

describe("exam checks", () => {
  // Exam part index and the expected key, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["0.1", "examForward", 3],
    ["0.2", "examBackward", 4],
    ["0.3", "examGrad", 1],
    ["0.4", "examNext", 1],
    ["2.1", "examSeqLoss", 3],
    ["2.2", "examSeqBackward", 4],
    ["2.3", "examSeqInput", 2],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));

  it("seven numeric parts with the expected keys; each has no tolerance override (checker default applies)", () => {
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    for (const x of checked) expect(x.pt.check.tol).toBeUndefined();
    expect(subject.exam[0].parts[0].check).toBeUndefined();
  });

  it("each expected key holds the right count of finite numbers: 3, 4, 1, 1, 3, 4, 2", () => {
    for (const [, key, n] of EXPECTED) {
      const v = flat(at(values, key));
      expect(v, key).toHaveLength(n);
      for (const x of v) expect(Number.isFinite(x), key).toBe(true);
    }
  });

  it("each expected value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 0.01 : n));
      expect(checkAnswer(wrong, want).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed 4-decimal answers pass each part", () => {
    const TYPED = {
      examForward: "0.7616, 0.6420, 0.2061",
      examBackward: "0.6420, 0.3774, 0.3774, 0.1585",
      examGrad: "0.2874",
      examNext: "0.8563",
      examSeqLoss: "0.2900, 0.2061, 0.4961",
      examSeqBackward: "0.6420, 0.3774, 1.1390, 0.4783",
      examSeqInput: "0.4783, 0.8557",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key))).ok, key).toBe(true);
    }
  });

  it("the typed exam answers agree with the exam answer text (h2, loss, delta2, dh1, delta1, gradient, update)", () => {
    const txt = subject.exam[0].parts.map((p) => p.answer).join(" ");
    expect(txt).toContain("0.6420");
    expect(txt).toContain("0.2061");
    expect(txt).toContain("0.2874");
    expect(txt).toContain("0.8563");
    expect(txt).toContain("0.1585");
  });

  it("the exam steps for each check fill with the bound values", () => {
    for (const x of checked) {
      for (const s of x.pt.check.steps) expect(() => fill(s, values)).not.toThrow();
    }
  });

  it("the exam asks for the same numbers the data gives (w_hh 1, x = [1, 0], eta 0.5, y 0)", () => {
    expect(subject.data.exam).toEqual({ p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0], h0: 0, y: 0, eta: 0.5 });
    expect(subject.exam[0].prompt).toContain("wₕₕ = 1");
    expect(subject.exam[0].prompt).toContain("η = 0.5");
  });

  it("the Explain item has its check answer of 0.2874 at 4 dp against its exam value", () => {
    expect(fmt(EX.gW)).toBe("0.2874");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match.
// Sign is part of the literal; the unicode minus is normalised first.
const TYPED = [
  ["-0.5108", ["terms.2"], 4],
  ["-0.1377", ["terms.1"], 4],
  ["-0.6485", ["gW"], 4],
  ["-0.5694", ["h.2"], 4],
  ["0.5718", ["loss"], 4],
  ["-1.0694", ["dh.3"], 4],
  ["-0.7227", ["delta.2"], 4],
  ["-0.3613", ["dh.2"], 4],
  ["-0.1808", ["delta.1"], 4],
  ["-0.0904", ["dh.1"], 4],
  ["-0.0380", ["delta.0"], 4],
  ["-0.0190", ["dh.0"], 4],
  ["0.5649", ["next"], 4],
  ["0.5004", ["slopes.1"], 4],
  ["0.6758", ["slopes.2"], 4],
  ["0.42", ["slopes.0"], 2],
  ["0.21", ["factors.0"], 2],
  ["0.2502", ["factors.1"], 4],
  ["0.3379", ["factors.2"], 4],
  ["0.0178", ["product"], 4],
  ["0.7616", ["examH.0"], 4],
  ["0.6420", ["examH.1"], 4],
  ["0.2061", ["examLoss"], 4],
  ["0.5878", ["examSlope2"], 4],
  ["0.4200", ["examSlope1"], 4],
  ["0.3774", ["examBackward.1", "examBackward.2"], 4],
  ["0.1585", ["examBackward.3"], 4],
  ["0.2874", ["examGrad"], 4],
  ["0.8563", ["examNext"], 4],
  ["0.5", ["p.whh", "y", "eta"], 1],
  ["0.1", ["eta"], 1],
  // Input weight, bias, per-step loss (theory, pitfalls, exam item 3).
  ["0.5943", ["gWxh"], 4],
  ["-0.9415", ["gb"], 4],
  ["0.0342", ["seq.losses.0"], 4],
  ["0.0214", ["seq.losses.1"], 4],
  ["0.6274", ["seq.loss"], 4],
  ["-0.5697", ["seq.gWhh"], 4],
  ["0.2068", ["seq.own.1"], 4],
  ["-0.1545", ["seq.dh.1"], 4],
  ["0.2900", ["examSeqLoss.0"], 4],
  ["0.4961", ["examSeqLoss.2"], 4],
  ["1.1390", ["examSeqBackward.2"], 4],
  ["0.4783", ["examSeqBackward.3", "examSeqInput.0"], 4],
  ["0.8557", ["examSeqInput.1"], 4],
];

// Values the table compares against that are not raw bind keys.
const EXTRA = { examSlope2: 1 - EX.h[1] * EX.h[1], examSlope1: 1 - EX.h[0] * EX.h[0] };
const lookup = (path) => (path in EXTRA ? EXTRA[path] : at(values, path));

describe("typed-literal guard (R38)", () => {
  const prose = texts(subject);
  // Prose with {{fills}} removed and subscripts stripped, so only typed digits remain.
  const bare = (s) => s.replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ").replace(/−/g, "-");

  it("each table literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      const digits = lit.includes(".") ? lit.split(".")[1].length : 0;
      expect(digits, lit).toBe(dp);
      const ok = paths.some((p) => {
        const v = lookup(p);
        return Number.isFinite(v) && v.toFixed(dp) === lit;
      });
      expect(ok, `${lit} vs ${paths.map((p) => lookup(p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      for (const m of bare(t.s).matchAll(/(?<![\w.])-?\d+\.\d+/g)) {
        if (!found.has(m[0])) found.set(m[0], t.path);
      }
    }
    const unknown = [...found].filter(([lit]) => !known.has(lit));
    expect(unknown, JSON.stringify(unknown)).toEqual([]);
  });

  it("every table literal still appears in the prose, so the table is not stale", () => {
    const seen = new Set();
    for (const t of prose) for (const m of bare(t.s).matchAll(/(?<![\w.])-?\d+\.\d+/g)) seen.add(m[0]);
    for (const [lit] of TYPED) expect(seen.has(lit), lit).toBe(true);
  });

  it("integer literals in the prose match their data: 12 steps, 3 segments, 4 steps per segment", () => {
    const joined = prose.map((t) => bare(t.s)).join("\n");
    expect(joined).toContain("12 steps");
    expect(joined).toContain("3 segments of 4");
    expect(subject.data.truncated.steps).toBe(12);
    expect(subject.data.truncated.segment).toBe(4);
    expect(subject.data.truncated.steps / subject.data.truncated.segment).toBe(3);
  });

});

describe("wiring rules", () => {
  it("the bind module never imports calc.js, the text module or the shared text maps", async () => {
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const body = readFileSync(join(process.cwd(), "app/src/subjects/u3-2-2.js"), "utf8");
    expect(body).not.toMatch(/units\/u3\/calc/);
    expect(body).not.toMatch(/units\/u3\/text/);
    expect(body).not.toMatch(/units\/u3\/(maps|bind|kit|checks)/);
    expect(body).not.toMatch(/figures\//);
  });
});

describe("cross-reference wording", () => {
  it("names the earlier subject instead of 'the last page'", () => {
    const all = JSON.stringify(subject);
    expect(all).toContain("Use the three-step RNN from the previous subject with");
    expect(all).not.toContain("from the last page");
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
