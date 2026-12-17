// 3.1.2 feedforward networks: binding values, content rules, exam checks, typed-literal guard and wording lint (R38, R40).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u3/text/u3-1-2.js";
import { EXAM_REF, RAW_TEX, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u3-1-2.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference: plain Math, not js/core. Sigmoid and softmax written out by hand.
const tanh = (x) => Math.tanh(x);
const sig = (x) => 1 / (1 + Math.exp(-x));
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const mv = (M, v) => M.map((row) => dot(row, v));
const add = (a, b) => a.map((x, i) => x + b[i]);
const sm = (l) => {
  const m = Math.max(...l);
  const e = l.map((x) => Math.exp(x - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((x) => x / s);
};

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs, so skipped.

const bound = bind(subject);
const { values, compute } = bound;
const V_CHECK = { ...values, input: compute.input }; // the compute question is filled with its input, as Check does
const COMPUTE_Q = 4; // index of the compute question in subject.check

// Reference numbers, from the formulas in the text (independent of bind).
const xIn = [1, 2];
const W1 = [[0.5, -0.25], [0.1, 0.3]];
const b1 = [0.1, 0];
const W2 = [[1, -1]];
const b2 = [0.2];
const pre1 = mv(W1, xIn);
const a1 = add(pre1, b1);
const h1 = a1.map(tanh);
const zOut = add(mv(W2, h1), b2)[0];
const yRef = sig(zOut);
const lossRef = -Math.log(yRef);
const nzRef = 0.5 * 1 + -0.25 * 2 + 0.1;

describe("bind(subject): raw values against an independent reference", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite and there are more than 60 of them", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(60);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
  });

  it("neuron: z = 0.1, tanh(0.1) = 0.0997, sigmoid(0.1) = 0.5250", () => {
    expect(values.nz).toBeCloseTo(nzRef, 12);
    expect(values.nTanh).toBeCloseTo(tanh(nzRef), 12);
    expect(values.nSig).toBeCloseTo(sig(nzRef), 12);
    expect(values.nSig).toBeCloseTo(0.525, 3);
  });

  it("hidden layer: pre-activations [0, 0.7], activations [0.1, 0.7], tanh values [0.0997, 0.6044]", () => {
    values.pre1.forEach((x, i) => expect(x).toBeCloseTo(pre1[i], 12));
    values.a1.forEach((x, i) => expect(x).toBeCloseTo(a1[i], 12));
    values.h1.forEach((x, i) => expect(x).toBeCloseTo(h1[i], 12));
    expect(values.h1[0]).toBeCloseTo(0.0997, 4);
    expect(values.h1[1]).toBeCloseTo(0.6044, 4);
  });

  it("output: z = -0.3047, sigmoid y = 0.4244, cross-entropy loss 0.8571 at label 1", () => {
    expect(values.zOut).toBeCloseTo(zOut, 12);
    expect(values.zOut).toBeCloseTo(-0.3047, 4);
    expect(values.negZ).toBeCloseTo(-zOut, 12);
    expect(values.expNegZ).toBeCloseTo(Math.exp(-zOut), 12);
    expect(values.y).toBeCloseTo(yRef, 12);
    expect(values.y).toBeCloseTo(0.4244, 4);
    expect(values.loss).toBeCloseTo(lossRef, 12);
    expect(values.loss).toBeCloseTo(0.8571, 4);
    expect(values.label).toBe(1);
  });

  it("layer counts: 2 inputs, 2 hidden, 1 output, 6 learned numbers in the first layer", () => {
    expect(values.nIn).toBe(2);
    expect(values.nHidden).toBe(2);
    expect(values.nOut).toBe(1);
    expect(values.layerParams).toBe(6);
  });

  it("collapse: W2 W1 = [0.4, -0.55]; both routes without bias give -0.7; tanh between gives -tanh(0.7)", () => {
    expect(values.combined).toEqual([[expect.closeTo(0.4, 12), expect.closeTo(-0.55, 12)]]);
    expect(values.twoLayers).toBeCloseTo(-0.7, 12);
    expect(values.oneLayer).toBeCloseTo(-0.7, 12);
    expect(values.withTanh).toBeCloseTo(-tanh(0.7), 12);
  });

  it("softmax on logits [2, 1, 0]: probabilities and the class-1 and class-3 losses", () => {
    const p = sm([2, 1, 0]);
    values.probs.forEach((x, i) => expect(x).toBeCloseTo(p[i], 12));
    expect(values.lossClass1).toBeCloseTo(-Math.log(p[0]), 12);
    expect(values.lossClass3).toBeCloseTo(-Math.log(p[2]), 12);
    expect(values.lossClass1).toBeCloseTo(0.4076, 4);
    expect(values.lossClass3).toBeCloseTo(2.4076, 4);
  });

  it("activation slopes: sigmoid at most 0.25, tanh at most 1 (both read at 0)", () => {
    expect(values.sigSlope).toBeCloseTo(0.25, 12);
    expect(values.tanhSlope).toBeCloseTo(1, 12);
  });

  it("alternative compute input x = [2, -1], w = [0.5, 1], b = 0.5: dot, z, tanh, slips", () => {
    const d = dot([0.5, 1], [2, -1]);
    expect(values.alt.dot).toBeCloseTo(d, 12);
    expect(values.alt.z).toBeCloseTo(d + 0.5, 12);
    expect(values.alt.tanh).toBeCloseTo(tanh(0.5), 12);
    expect(values.alt.noBias).toBeCloseTo(tanh(0), 12);
    expect(values.alt.sigmoid).toBeCloseTo(sig(0.5), 12);
  });

  it("cross-entropy example p = 0.25: loss ln 4, one minus p, base-10 log", () => {
    expect(values.ce.p).toBe(0.25);
    expect(values.ce.loss).toBeCloseTo(-Math.log(0.25), 12);
    expect(values.ce.oneMinus).toBeCloseTo(0.75, 12);
    expect(values.ce.log10).toBeCloseTo(-Math.log10(0.25), 12);
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds the 4-dp strings the text prints", () => {
    expect(values.f.nz).toBe("0.1000");
    expect(values.f.nTanh).toBe("0.0997");
    expect(values.f.nSig).toBe("0.5250");
    expect(values.f.a1).toEqual(["0.1000", "0.7000"]);
    expect(values.f.h1).toEqual(["0.0997", "0.6044"]);
    expect(values.f.zOut).toBe("-0.3047");
    expect(values.f.negZ).toBe("0.3047");
    expect(values.f.expNegZ).toBe("1.3562");
    expect(values.f.y).toBe("0.4244");
    expect(values.f.loss).toBe("0.8571");
    expect(values.f.combined).toEqual([["0.4000", "-0.5500"]]);
    expect(values.f.twoLayers).toBe("-0.7000");
    expect(values.f.withTanh).toBe("-0.6044");
  });

  it("integers print plain (pre1[0] = 0, alt.dot = 0) and non-integers print 4 dp; no NaN or undefined", () => {
    expect(values.f.pre1).toEqual(["0", "0.7000"]);
    expect(values.f.alt.dot).toBe("0");
    expect(values.f.alt.noBias).toBe("0");
    expect(values.f.alt.z).toBe("0.5000");
    expect(values.f.alt.tanh).toBe("0.4621");
    expect(values.f.alt.sigmoid).toBe("0.6225");
    for (const s of strLeaves(values.f)) {
      expect(s).toMatch(/^-?\d+(\.\d{4})?$/);
    }
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|∞/);
  });

  it("compute options: sorted ascending, option index 1 is tanh(0.5), printed as 0, 0.4621, 0.5000, 0.6225", () => {
    expect(compute.input).toEqual({ x: [2, -1], w: [0.5, 1], b: 0.5 });
    expect(compute.options).toHaveLength(4);
    const expected = [tanh(0) , tanh(0.5), 0.5, sig(0.5)].sort((a, b) => a - b);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(expected[i], 12));
    expect(compute.options.map((n) => fmt(n))).toEqual(["0.0000", "0.4621", "0.5000", "0.6225"]);
  });

  it("compute options are distinct at 4 dp and the correct value appears exactly once, at the stated index", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.4621")).toHaveLength(1);
    expect(compute.options[subject.check[COMPUTE_Q].answer]).toBeCloseTo(tanh(0.5), 12);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("check: five questions, exactly one compute question (index 4, last), answers 1, 2, 0, 3, 1", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([1, 2, 0, 3, 1]);
    for (const q of subject.check) {
      expect(q.options).toHaveLength(4);
      expect(q.why).toHaveLength(4);
      expect(q.options.join(" ")).not.toMatch(/all of the above/i);
    }
  });

  it("each why starts Correct at the answer index and Not correct everywhere else", () => {
    subject.check.forEach((q, i) => {
      q.why.forEach((w, j) => {
        expect(w.startsWith(j === q.answer ? "Correct" : "Not correct"), `check ${i} why ${j}`).toBe(true);
      });
    });
  });

  it("the correct option is never more than 1.25 times the mean length of the other three (display length, TeX commands dropped)", () => {
    const shown = (s) =>
      fill(s, V_CHECK)
        .replace(/\$([^$]*)\$/g, (_, m) => m.replace(/\\[a-zA-Z]+/g, "").replace(/[{}_^]/g, ""))
        .trim().length;
    subject.check.forEach((q, i) => {
      const lens = q.options.map(shown);
      const others = lens.filter((_, j) => j !== q.answer);
      const mean = others.reduce((a, b) => a + b, 0) / 3;
      expect(lens[q.answer], `check ${i}: ${lens.join("/")}`).toBeLessThanOrEqual(1.25 * mean);
    });
  });

  it("every check question and option fills (the compute question with its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? V_CHECK : values;
      expect(() => fill(q.q, vals), `check ${i} q`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[COMPUTE_Q].q, values)).toThrow(/missing value for \{\{input\.x\.0\}\}/);
  });

  it("the compute question shows its alternative input and its wrong options are not the right answer", () => {
    const q = subject.check[COMPUTE_Q];
    expect(fill(q.q, V_CHECK)).toBe("A neuron has inputs [2, -1], weights [0.5, 1] and bias 0.5, with tanh activation. What is its output?");
    expect(fill(q.why[1], V_CHECK)).toContain("0.5·(2) + 1·(-1) + 0.5 = 0.5");
  });

  it("the cross-entropy question uses the natural log and the right answer is 1.3863", () => {
    const q = subject.check[1];
    expect(fill(q.why[2], values)).toContain("= 1.3863");
    expect(fill(q.options[2], values)).toBe("1.3863, minus the natural log of that probability");
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !/^s\.check\.4\./.test(t.path));
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula") continue;
      const out = fill(t.s, values);
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
    for (const t of texts(subject).filter((x) => /^s\.check\.4\./.test(x.path))) {
      expect(fill(t.s, V_CHECK), t.path).not.toMatch(/\{\{|undefined|NaN/);
    }
  });

  it("every $...$ segment and every formula renders through KaTeX with throwOnError", () => {
    let maths = 0;
    const render = (tex, displayMode) => katex.renderToString(tex, katexOptions({ throwOnError: true, displayMode }));
    for (const t of texts(subject)) {
      const vals = /^s\.check\.4\./.test(t.path) ? V_CHECK : values;
      if (t.key === "formula") {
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
    expect(maths).toBeGreaterThanOrEqual(25); // 25 maths pieces in this subject
  });

  it("the calc steps fill: the superscripts e^{0.3047} and the Cross-entropy step read -ln(0.4244)", () => {
    const steps = subject.workItOut.steps;
    expect(fill(steps[4].calc, values)).toContain("$e^{0.3047}$");
    expect(fill(steps[5].calc, values)).toContain("−ln(0.4244) = 0.8571");
    expect(fill(steps[1].calc, values)).toContain("= 0\nrow 2");
  });

  it("workItOut has 11 steps (7 forward and loss, 4 backward) and seeIt has 13 captions (9 for one update, then 4 repeats)", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(11);
    expect(subject.seeIt.steps).toHaveLength(13);
    expect(subject.data.train.steps).toBe(4);
    expect(subject.seeIt.steps).toHaveLength(9 + subject.data.train.steps); // 6 forward, 3 backward, then one caption per repeat
  });

  it("the Intuition text fills with the bound numbers", () => {
    const out = fill(subject.intuition.text, values);
    expect(out).toContain("For the inputs [1, 2] it is 0.1000.");
    expect(out).toContain("gives 0.0997");
    expect(out).toContain("gives 0.5250");
    expect(out).toContain("both give -0.7000");
    expect(out.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(80);
  });
});

describe("train: the loss after each update, re-derived in plain Math", () => {
  // Plain Math: forward, then the backward pass by hand for label 1 (dL/dz = y - 1), then one step of size eta.
  const eta = subject.data.ffn.eta;
  const forward = (P) => {
    const h = P.W1.map((row, j) => tanh(dot(row, xIn) + P.b1[j]));
    return { h, y: sig(dot(P.W2[0], h) + P.b2[0]) };
  };
  const stepOnce = (P) => {
    const { h, y } = forward(P);
    const d2 = y - 1;
    const d1 = P.W2[0].map((w, j) => d2 * w * (1 - h[j] * h[j]));
    return {
      W1: P.W1.map((row, j) => row.map((w, i) => w - eta * d1[j] * xIn[i])),
      b1: P.b1.map((b, j) => b - eta * d1[j]),
      W2: [P.W2[0].map((w, j) => w - eta * d2 * h[j])],
      b2: [P.b2[0] - eta * d2],
    };
  };
  // states[k] = the net after k updates (0 = the start).
  const states = [{ W1, b1, W2, b2 }];
  for (let k = 0; k < subject.data.train.steps + 1; k += 1) states.push(stepOnce(states[k]));
  const refLoss = states.map((P) => -Math.log(forward(P).y));

  it("losses[k] is the loss after k updates, matching the plain-Math loop at every update", () => {
    const { losses, ys, W1: W1s, W2: W2s } = values.train;
    expect(losses).toHaveLength(subject.data.train.steps + 2);
    losses.forEach((l, k) => expect(l, `update ${k}`).toBeCloseTo(refLoss[k], 12));
    ys.forEach((y, k) => expect(y, `y after ${k}`).toBeCloseTo(forward(states[k]).y, 12));
    W1s.forEach((M, k) => M.forEach((row, j) => row.forEach((w, i) => expect(w, `W1 ${k} ${j} ${i}`).toBeCloseTo(states[k].W1[j][i], 12))));
    W2s.forEach((row, k) => row.forEach((w, j) => expect(w, `W2 ${k} ${j}`).toBeCloseTo(states[k].W2[0][j], 12)));
  });

  it("losses[0] is the start loss, and losses[1] is the loss the one-step backward calc reports (back.lossAfter)", () => {
    expect(values.train.losses[0]).toBeCloseTo(values.loss, 12);
    expect(values.train.losses[1]).toBeCloseTo(values.back.lossAfter, 12);
    expect(values.train.losses[1]).toBeCloseTo(refLoss[1], 12);
  });

  it("the losses strictly decrease, and each drop is smaller than the one before (the last caption says so)", () => {
    const { losses } = values.train;
    const drops = losses.slice(0, -1).map((l, k) => l - losses[k + 1]);
    drops.forEach((d) => expect(d).toBeGreaterThan(0));
    for (let k = 0; k + 1 < drops.length; k += 1) expect(drops[k + 1], `drop ${k + 1}`).toBeLessThan(drops[k]);
  });
});

describe("backward pass: gradients against a central finite difference of the loss", () => {
  // Independent reference in plain Math: loss of the whole net as a function of one parameter.
  const lossOf = (Q) => {
    const h = Q.W1.map((row, j) => Math.tanh(dot(row, xIn) + Q.b1[j]));
    return -Math.log(sig(dot(Q.W2[0], h) + Q.b2[0]));
  };
  const base = { W1, b1, W2, b2 };
  const fd = (k, i, j) => {
    const bump = (d) => {
      const Q = structuredClone(base);
      if (j === undefined) Q[k][i] += d;
      else Q[k][i][j] += d;
      return Q;
    };
    return (lossOf(bump(1e-6)) - lossOf(bump(-1e-6))) / 2e-6;
  };

  it("output error is y - label = -0.5756 and equals the b2 gradient", () => {
    expect(values.back.d2).toBeCloseTo(yRef - 1, 12);
    expect(values.back.d2).toBeCloseTo(fd("b2", 0), 7);
    expect(values.back.gb2).toBeCloseTo(values.back.d2, 12);
  });

  it("W2 gradient is d2 times h and matches the finite difference", () => {
    values.back.gW2.forEach((g, j) => {
      expect(g).toBeCloseTo((yRef - 1) * h1[j], 12);
      expect(g).toBeCloseTo(fd("W2", 0, j), 7);
    });
  });

  it("hidden error: W2^T d2 = [-0.5756, 0.5756], slopes 1 - h^2, product matches b1 finite differences", () => {
    values.back.dh.forEach((v, j) => expect(v).toBeCloseTo(W2[0][j] * (yRef - 1), 12));
    values.back.slope.forEach((v, j) => expect(v).toBeCloseTo(1 - h1[j] ** 2, 12));
    values.back.d1.forEach((v, j) => {
      expect(v).toBeCloseTo(values.back.dh[j] * values.back.slope[j], 12);
      expect(v).toBeCloseTo(fd("b1", j), 7);
    });
  });

  it("W1 gradient is d1 times x and matches the finite difference at all four entries", () => {
    values.back.gW1.forEach((row, j) =>
      row.forEach((g, i) => {
        expect(g).toBeCloseTo(values.back.d1[j] * xIn[i], 12);
        expect(g).toBeCloseTo(fd("W1", j, i), 7);
      }),
    );
  });

  it("one step with eta 0.5 moves W2 to [1.0287, -0.8261], raises y to 0.8549 and cuts the loss to 0.1567", () => {
    expect(values.eta).toBe(0.5);
    expect(values.back.next.W2[0]).toBeCloseTo(1 - 0.5 * values.back.gW2[0], 12);
    expect(values.back.next.W2[0]).toBeCloseTo(1.0287, 4);
    expect(values.back.next.W2[1]).toBeCloseTo(-0.8261, 4);
    expect(values.back.yAfter).toBeCloseTo(0.8549, 4);
    expect(values.back.lossAfter).toBeCloseTo(0.1567, 4);
    expect(values.back.lossAfter).toBeLessThan(values.loss);
  });

  it("the exam checker keys: backOut = [d2, gW2 x2, gb2], backHidden = d1, backW1 = gW1 row by row; typed 4-dp answers pass", () => {
    expect(values.backOut).toEqual([values.back.d2, ...values.back.gW2, values.back.gb2]);
    expect(values.backHidden).toEqual(values.back.d1);
    expect(values.backW1).toEqual(values.back.gW1.flat());
    expect(checkAnswer("-0.5756, -0.0574, -0.3479, -0.5756", flat(values.backOut)).ok).toBe(true);
    expect(checkAnswer("-0.5699, 0.3654", flat(values.backHidden)).ok).toBe(true);
    expect(checkAnswer("-0.5699, -1.1397, 0.3654, 0.7307", flat(values.backW1)).ok).toBe(true);
  });

  it("the slip of leaving out the tanh slope is rejected for the hidden error", () => {
    expect(checkAnswer("-0.5756, 0.5756", flat(values.backHidden)).ok).toBe(false);
  });

  it("the backward calc steps fill with the real numbers", () => {
    const calc = subject.workItOut.steps.map((s) => fill(s.calc, values));
    expect(calc[6]).toContain("= -0.5756");
    expect(calc[7]).toContain("[-0.5756, 0.5756]");
    expect(calc[8]).toContain("row 2: 0.3654 × [1, 2] = [0.3654, 0.7307]");
    expect(calc[9]).toContain("loss = 0.1567, down from 0.8571");
  });
});

describe("exam checks", () => {
  const EXPECTED = [
    ["0.1", "h1", undefined],
    ["0.2", "y", undefined],
    ["0.3", "loss", undefined],
    ["1.1", "backOut", undefined],
    ["1.2", "backHidden", undefined],
    ["1.3", "backW1", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3;

  it("exam marks add to the 10 in each prompt; the six numeric parts carry expected keys and default tolerance", () => {
    expect(subject.exam).toHaveLength(2);
    for (const item of subject.exam) {
      expect(item.prompt).toContain("(10 marks)");
      expect(item.parts.reduce((a, p) => a + p.marks, 0)).toBe(10);
    }
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
  });

  it("each expected key holds the right count: 2 hidden values, 1 output, 1 loss, 4 + 2 + 4 backward numbers", () => {
    expect(flat(values.h1)).toHaveLength(2);
    expect(flat(values.y)).toHaveLength(1);
    expect(flat(values.loss)).toHaveLength(1);
    expect(flat(values.backOut)).toHaveLength(4);
    expect(flat(values.backHidden)).toHaveLength(2);
    expect(flat(values.backW1)).toHaveLength(4);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want.map((n) => n.toFixed(4)).join(", "), want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the typed 4-dp answers pass: 0.0997, 0.6044; 0.4244; 0.8571", () => {
    expect(checkAnswer("0.0997, 0.6044", flat(values.h1)).ok).toBe(true);
    expect(checkAnswer("0.4244", flat(values.y)).ok).toBe(true);
    expect(checkAnswer("0.8571", flat(values.loss)).ok).toBe(true);
  });

  it("the sigmoid slip: 0.5 (the input to sigmoid) is rejected for y, and a sign slip on z is rejected", () => {
    expect(checkAnswer("0.5", flat(values.y)).ok).toBe(false);
    expect(checkAnswer("0.6044, 0.0997", flat(values.h1)).ok).toBe(false);
  });

  it("the exam step text fills with the real numbers", () => {
    const steps1 = subject.exam[0].parts[1].check.steps;
    expect(fill(steps1[0], values)).toBe("Multiply W1 by x and add b1: a = [0.1000, 0.7000].");
    const steps2 = subject.exam[0].parts[2].check.steps;
    expect(fill(steps2[0], values)).toBe("Multiply W2 by your h and add b2: z = -0.3047.");
  });

  it("the exam label for the loss part says the label is 1 (fills from label)", () => {
    const steps3 = subject.exam[0].parts[3].check.steps;
    expect(fill(steps3[0], values)).toContain("The correct label is 1");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match.
// Unicode minus is normalised to ASCII before scanning, so the sign is part of the literal.
const TYPED = [
  ["0.5", ["nw.0", "W1.0.0"], 1],
  ["-0.25", ["nw.1", "W1.0.1"], 2],
  ["0.1", ["nb", "b1.0", "W1.1.0"], 1],
  ["0.0997", ["nTanh", "h1.0"], 4],
  ["0.5250", ["nSig"], 4],
  ["0.6044", ["h1.1"], 4],
  ["0.3", ["W1.1.1"], 1],
  ["0.2", ["b2.0"], 1],
  ["0.7", ["pre1.1", "a1.1"], 1],
  ["0.25", ["sigSlope", "ce.p"], 2],
  ["0.6652", ["probs.0"], 4],
  ["0.2447", ["probs.1"], 4],
  ["0.0900", ["probs.2"], 4],
  ["0.4076", ["lossClass1"], 4],
  ["2.4076", ["lossClass3"], 4],
  ["0.4244", ["y"], 4],
  ["0.8571", ["loss"], 4],
  ["0.3047", ["negZ"], 4],
  ["-0.3047", ["zOut"], 4],
  ["-0.7", ["twoLayers", "oneLayer"], 1],
  // Backward pass (theory, pitfalls and the second exam problem).
  ["-0.5756", ["back.d2", "back.gb2", "back.dh.0"], 4],
  ["0.5756", ["back.dh.1"], 4],
  ["-0.0574", ["back.gW2.0"], 4],
  ["-0.3479", ["back.gW2.1"], 4],
  ["-0.5699", ["back.d1.0", "back.gW1.0.0"], 4],
  ["0.3654", ["back.d1.1", "back.gW1.1.0"], 4],
  ["0.9901", ["back.slope.0"], 4],
  ["0.6347", ["back.slope.1"], 4],
  ["-1.1397", ["back.gW1.0.1"], 4],
  ["0.7307", ["back.gW1.1.1"], 4],
];

describe("typed-literal guard (R38)", () => {
  const norm = (s) => s.replace(/−/g, "-");
  const prose = texts(subject);
  const joined = prose.map((t) => norm(t.s).replace(/\{\{[^}]*\}\}/g, " ")).join("\n");

  it("each typed literal equals the bound value it stands for at the digits it prints", () => {
    for (const [lit, paths, dp] of TYPED) {
      expect(lit.split(".")[1].length, lit).toBe(dp);
      const ok = paths.some((p) => at(values, p).toFixed(dp) === lit);
      expect(ok, `${lit} vs ${paths.map((p) => at(values, p).toFixed(dp)).join("/")}`).toBe(true);
    }
  });

  it("every decimal typed in the prose is in the table", () => {
    const known = new Set(TYPED.map(([lit]) => lit));
    const found = new Map();
    for (const t of prose) {
      const bare = norm(t.s).replace(/\{\{[^}]*\}\}/g, " ").replace(/[_^](?:\{[^}]*\}|\\[A-Za-z]+|.)/g, " ");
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

  it("integers in prose that the text names: 2 inputs, 2 hidden, 6 learned numbers, 10 marks", () => {
    expect(values.nIn).toBe(2);
    expect(values.layerParams).toBe(6);
    expect(joined).toContain("6 learned numbers");
    expect(joined).toContain("(10 marks)");
  });

  it("no sentence claims a tolerance or a rounding gap (R40)", () => {
    for (const t of prose) {
      for (const sentence of norm(t.s).split(/(?<=[.!?])\s+/)) {
        expect(sentence, t.path).not.toMatch(/tolerance|off by|rounding|±/i);
      }
    }
  });
});

describe("wording lint (tests/lib/patterns.js)", () => {
  it("no visible string uses slide, lecture or class-material wording", () => {
    for (const t of texts(subject)) {
      expect(SLIDE_REF.test(t.s), `${t.path}: ${t.s.slice(0, 80)}`).toBe(false);
      expect(EXAM_REF.test(t.s), `${t.path}: ${t.s.slice(0, 80)}`).toBe(false);
    }
  });

  it("no raw TeX sits outside a $...$ pair in any visible string", () => {
    for (const t of texts(subject)) {
      if (t.key === "formula") continue;
      const stray = fill(t.s, /^s\.check\.4\./.test(t.path) ? V_CHECK : values).replace(/\$[^$]*\$/g, " ");
      expect(RAW_TEX.test(stray), `${t.path}: ${stray.slice(0, 80)}`).toBe(false);
    }
  });

});

describe("wiring rules", () => {
  it("the bind module imports only js/core, js/shared and js/ui/format (never calc.js, maps.js or the text module)", () => {
    const body = src("app/src/subjects/u3-1-2.js");
    const imports = body.split("\n").filter((l) => /^import\s/.test(l));
    for (const line of imports) expect(line, line).not.toMatch(/units\/u3|calc\.js|maps\.js|bind\.js|kit\.js|checks\.js|figures|\.text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u3/text/u3-1-2.js")).not.toMatch(/^import\s/m);
  });
});

describe("softened learning-rate claim", () => {
  it("says a large learning rate can overshoot and the loss can diverge, not that it always does", () => {
    const all = JSON.stringify(subject);
    expect(all).toContain("A learning rate that is too large can overshoot, and the loss can diverge.");
    expect(all).not.toContain("too large overshoots and the loss diverges");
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
