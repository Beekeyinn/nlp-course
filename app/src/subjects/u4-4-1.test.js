// 4.4.1 The Transformer block: binding values, content rules, exam checks and the typed-literal guard. Pattern: u4-2-4.test.js.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import katex from "katex";
import { describe, expect, it } from "vitest";
import { checkAnswer } from "../../../js/shared/answer.js";
import { fill } from "../../../js/shared/fill.js";
import { katexOptions } from "../../../js/shared/katex-config.js";
import { splitMath } from "../../../js/shared/mathtext-core.js";
import { layerNorm } from "../../../js/core/attention.js";
import { fmt } from "../../../js/ui/format.js";
import { subject } from "../../../js/units/u4/text/u4-4-1.js";
import { EXAM_REF, SLIDE_REF } from "../../../tests/lib/patterns.js";
import { validateLegacy, validateSubject } from "../../../tests/content/validate.js";
import { bind } from "./u4-4-1.js";
import { texts, rawLeaves, strLeaves } from "../test/subjectContract.js";

const ROOT = process.cwd();
const src = (rel) => readFileSync(join(ROOT, rel), "utf8");

// Independent reference (plain Math, not js/core). Layer norm uses the same eps as the app: 1e-5.
const avg = (a) => a.reduce((t, x) => t + x, 0) / a.length;
const lnRef = (row, eps = 1e-5) => {
  const m = avg(row);
  const v = avg(row.map((x) => (x - m) ** 2));
  return row.map((x) => (x - m) / Math.sqrt(v + eps));
};
// Row vector times matrix, plain loops.
const rowMat = (x, W) => W[0].map((_, j) => x.reduce((t, xi, i) => t + xi * W[i][j], 0));
const ffnRef = (x, W1, b1, W2, b2) => {
  const pre = rowMat(x, W1).map((v, j) => v + b1[j]);
  const hidden = pre.map((v) => Math.max(0, v));
  return { pre, hidden, out: rowMat(hidden, W2).map((v, j) => v + b2[j]) };
};

const flat = (v) => [v].flat(Infinity);
const at = (obj, path) => path.split(".").reduce((o, k) => o[k], obj);

// Every string the app fills or renders, with its path. figure and data are author notes or raw inputs.

const bound = bind(subject);
const { values, compute } = bound;
const ex = subject.data.examples;

// Hand values, typed here from the exercise numbers (not from the writer report).
const X = [1, 2, 3, 2];
const SUB = [1, 2, 1, 0];
const Z = X.map((v, i) => v + SUB[i]); // [2, 4, 4, 2]
const COMPUTE_X = [1, 0, 4, 2];
const COMPUTE_SUB = [0, 3, 1, 5];
const COMPUTE_AT = 2; // the third number

describe("bind(subject): raw values", () => {
  it("needs the loaded text subject; calling it with no argument throws", () => {
    expect(() => bind()).toThrow();
  });

  it("every raw number is finite; string leaves (f, g, c) are not counted", () => {
    const leaves = rawLeaves(values);
    expect(leaves.length).toBeGreaterThan(40);
    for (const n of leaves) expect(Number.isFinite(n)).toBe(true);
    expect(strLeaves(values.f).length).toBeGreaterThan(30);
  });

  it("Add & Norm worked example: sum [2,4,4,2], mean 3, variance 1, gaps [-1,1,1,-1]", () => {
    expect(values.lnX).toEqual(X);
    expect(values.lnSub).toEqual(SUB);
    expect(values.lnSum).toEqual(Z);
    expect(values.lnMean).toBeCloseTo(avg(Z), 12);
    expect(values.lnVariance).toBeCloseTo(avg(Z.map((x) => (x - 3) ** 2)), 12);
    expect(values.lnStd).toBeCloseTo(1, 12);
    expect(values.lnDev).toEqual([-1, 1, 1, -1]);
    expect(values.lnDevSq).toEqual([1, 1, 1, 1]);
  });

  it("layer norm output matches the independent reference (eps 1e-5) and is [-1,1,1,-1] to 1e-4", () => {
    const want = lnRef(Z);
    expect(values.lnOut).toHaveLength(4);
    values.lnOut.forEach((x, k) => {
      expect(x).toBeCloseTo(want[k], 9);
      expect(Math.abs(x - [-1, 1, 1, -1][k])).toBeLessThan(1e-4);
    });
  });

  it("summary keys: lnSumStats is the four sums, mean, variance; lnOut has four numbers", () => {
    expect(values.lnSumStats).toEqual([2, 4, 4, 2, 3, 1]);
    expect(values.lnOut).toHaveLength(4);
  });

  it("feed-forward worked example: xW1 [3,1,-4], pre [3,2,-4], hidden [3,2,0], hW2 [3,2], out [3.5,2]", () => {
    const ref = ffnRef(ex.ffnEx.x[0], ex.ffnEx.W1, ex.ffnEx.b1, ex.ffnEx.W2, ex.ffnEx.b2);
    expect(values.ffnX).toEqual([1, 2]);
    expect(values.ffnXW1).toEqual([3, 1, -4]);
    expect(values.ffnPre).toEqual([3, 2, -4]);
    expect(values.ffnHidden).toEqual([3, 2, 0]);
    expect(values.ffnHW2).toEqual([3, 2]);
    expect(values.ffnB2).toEqual([0.5, 0]);
    expect(values.ffnOut).toEqual([3.5, 2]);
    expect(values.ffnHidden).toEqual(ref.hidden);
    expect(values.ffnOut).toEqual(ref.out);
  });

  it("size and parameter counts: d_model 512, h 8, d_ff 2048, d_k 64, and the four layer counts", () => {
    expect([values.dModel, values.h, values.dFf, values.dk]).toEqual([512, 8, 2048, 64]);
    expect(values.attnParams).toBe(4 * 512 * 512);
    expect(values.ffnParams).toBe(2 * 512 * 2048);
    expect(values.encLayerParams).toBe(4 * 512 * 512 + 2 * 512 * 2048);
    expect(values.decLayerParams).toBe(8 * 512 * 512 + 2 * 512 * 2048);
    expect(values.attnParams).toBe(1048576);
    expect(values.ffnParams).toBe(2097152);
    expect(values.encLayerParams).toBe(3145728);
    expect(values.decLayerParams).toBe(4194304);
    expect(values.dkAttn).toEqual([64, 1048576]);
    expect(values.ffnLayer).toEqual([2097152, 3145728]);
  });

  it("the comma-grouped counts read 1,048,576 / 2,097,152 / 3,145,728 / 4,194,304", () => {
    expect(values.c).toEqual({
      attnParams: "1,048,576",
      ffnParams: "2,097,152",
      encLayerParams: "3,145,728",
      decLayerParams: "4,194,304",
      bigVocab: "32,000",
      tiedSaved: "16,384,000",
    });
  });

  it("layer norm against batch norm on [[1,2,3],[5,4,1]]: token 1 mean 2 variance 2/3, feature 1 [1,5] mean 3 variance 4 (typed by hand)", () => {
    expect(values.batch).toEqual([[1, 2, 3], [5, 4, 1]]);
    expect([values.lnbN, values.lnbD]).toEqual([2, 3]);
    expect(values.lnbMean0).toBe(2);
    expect(values.lnbVar0).toBeCloseTo(2 / 3, 12);
    expect(values.bnMean0).toBe(3);
    expect(values.bnVar0).toBe(4);
    // Hand: row 1 gaps [-1,0,1] over sqrt(2/3); row 2 mean 10/3, gaps [5/3, 2/3, -7/3], variance (25+4+49)/27 = 26/9.
    const std2 = Math.sqrt(26 / 9);
    values.lnRow0.forEach((v, i) => expect(v).toBeCloseTo([-1, 0, 1][i] / Math.sqrt(2 / 3), 4));
    values.lnBatch[1].forEach((v, i) => expect(v).toBeCloseTo([5 / 3, 2 / 3, -7 / 3][i] / std2, 4));
    // Columns [1,5], [2,4], [3,1]: gaps over std 2, 1, 1.
    expect(values.bnCol0[0]).toBeCloseTo(-1, 4);
    expect(values.bnCol0[1]).toBeCloseTo(1, 4);
    expect(values.bnBatch[0][2]).toBeCloseTo(1, 4);
    expect(values.bnBatch[1][2]).toBeCloseTo(-1, 4);
    expect(values.lnBnPair).toHaveLength(5);
    expect(values.lnBnPair.slice(0, 3)).toEqual(values.lnRow0);
    expect(values.f.lnRow0).toEqual(["-1.2247", "0", "1.2247"]);
    expect(values.f.bnCol0).toEqual(["-1.0000", "1.0000"]);
  });

  it("learning rate, d_model 4, warm-up 4: factor 0.5; steps 1, 4, 16 give 0.0625, 0.25, 0.125 (typed by hand)", () => {
    expect(values.lrFactor).toBe(0.5);
    expect(values.lrSteps).toEqual([1, 4, 16]);
    expect(values.lrFall).toEqual([1, 0.5, 0.25]);
    expect(values.lrRise).toEqual([0.125, 0.5, 2]);
    expect(values.lrMin).toEqual([0.125, 0.5, 0.25]);
    expect(values.lrAt).toEqual([0.0625, 0.25, 0.125]);
    expect(values.lrCurveSteps).toEqual([1, 2, 4, 8, 16]);
    // Hand: step 2 rises (2/8 = 0.25 < 0.7071) so 0.125; step 8 falls (0.3536 < 1) so 0.5 * 0.35355 = 0.1768.
    expect(values.lrCurve[1]).toBeCloseTo(0.125, 12);
    expect(values.lrCurve[3]).toBeCloseTo(0.5 / Math.sqrt(8), 12);
    // The peak is at the warm-up step.
    expect(Math.max(...values.lrCurve)).toBe(values.lrCurve[2]);
    expect(values.f.lrAt).toEqual(["0.0625", "0.2500", "0.1250"]);
  });

  it("label smoothing, V 4, eps 0.1: target [0.9, 1/30, 1/30, 1/30], sum 1; cross-entropy -ln 0.7 hard, 0.5513 smoothed", () => {
    expect(values.lsVocab).toBe(4);
    expect(values.epsLs).toBe(0.1);
    expect(values.lsTarget[0]).toBeCloseTo(0.9, 12);
    for (const q of values.lsTarget.slice(1)) expect(q).toBeCloseTo(1 / 30, 12);
    expect(values.lsSum).toBeCloseTo(1, 12);
    expect(values.ceHard).toBeCloseTo(-Math.log(0.7), 12);
    expect(values.ceSmooth).toBeCloseTo(0.9 * -Math.log(0.7) + 0.1 * -Math.log(0.1), 12);
    expect(values.f.lsTarget).toEqual(["0.9000", "0.0333", "0.0333", "0.0333"]);
  });

  it("embedding [0.5,-0.25,0.125,0.25] times sqrt(4) = 2 is [1,-0.5,0.25,0.5]; tying 32,000 by 512 saves 16,384,000", () => {
    expect(values.sqrtD).toBe(2);
    expect(values.embedScaled).toEqual([1, -0.5, 0.25, 0.5]);
    expect(values.tiedSaved).toBe(32000 * 512);
    expect(values.pDrop).toBe(0.1);
    expect(values.baseWarm).toBe(4000);
  });

  it("toy run: 3 source tokens, width 4, hidden 8; the pass rows have the right lengths", () => {
    expect(values.toyN).toBe(3);
    expect(values.toyD).toBe(4);
    expect(values.toyHidden).toBe(8);
    const p = values.pass;
    expect(p.x).toEqual([1, 0, 1, 0]);
    expect(p.w1).toHaveLength(3);
    expect(p.w2).toHaveLength(3);
    for (const w of [p.w1, p.w2]) {
      w.forEach((x) => expect(x > 0 && x < 1).toBe(true));
      expect(w.reduce((t, x) => t + x, 0)).toBeCloseTo(1, 9);
    }
    for (const k of ["attn", "sum1", "an1", "ffn", "sum2", "out"]) expect(p[k], k).toHaveLength(4);
    expect(p.pre).toHaveLength(8);
    expect(p.hidden).toHaveLength(8);
  });

  it("toy run internal identities: hidden is ReLU of pre, an1 is layer norm of sum1, out is layer norm of sum2", () => {
    const p = values.pass;
    p.hidden.forEach((h, j) => expect(h).toBeCloseTo(Math.max(0, p.pre[j]), 12));
    lnRef(p.sum1).forEach((x, k) => expect(p.an1[k]).toBeCloseTo(x, 9));
    lnRef(p.sum2).forEach((x, k) => expect(p.out[k]).toBeCloseTo(x, 9));
    expect(p.sum1.map((v, k) => v - p.attn[k])).toEqual(p.x);
    expect(p.mean1).toBeCloseTo(avg(p.sum1), 12);
    expect(p.var1).toBeCloseTo(avg(p.sum1.map((x) => (x - p.mean1) ** 2)), 12);
    expect(p.mean2).toBeCloseTo(avg(p.sum2), 12);
    expect(p.var2).toBeCloseTo(avg(p.sum2.map((x) => (x - p.mean2) ** 2)), 12);
  });

  it("See-it head and join values: concat is the two head outputs side by side, the output matrix here is the identity", () => {
    const p = values.pass;
    expect(p.nHeads).toBe(2);
    expect(p.headDim).toBe(2);
    expect(p.concat).toEqual([...p.h1out, ...p.h2out]);
    p.attn.forEach((x, k) => expect(x).toBeCloseTo(p.concat[k], 12));
    expect(p.zeroed).toBe(p.hidden.filter((h) => h === 0).length);
    expect(p.zeroed).toBe(p.pre.filter((v) => v <= 0).length);
  });

  it("See-it decoder row: first target token, masked weights hide the later token, every row follows from the one before", () => {
    const d = values.decPass;
    expect(values.toyM).toBe(2);
    expect(values.decAt).toBe(1);
    expect(values.hiddenAhead).toBe(1);
    expect(d.y).toEqual([1, 0, 0, 1]);
    expect(d.w1).toEqual([1, 0]);
    expect(d.w2).toEqual([1, 0]);
    for (const w of [d.xw1, d.xw2]) expect(w.reduce((t, x) => t + x, 0)).toBeCloseTo(1, 9);
    expect(d.sum1.map((v, k) => v - d.msa[k])).toEqual(d.y);
    lnRef(d.sum1).forEach((x, k) => expect(d.an1[k]).toBeCloseTo(x, 9));
    d.sum2.forEach((x, k) => expect(x).toBeCloseTo(d.an1[k] + d.xa[k], 12));
    lnRef(d.sum2).forEach((x, k) => expect(d.an2[k]).toBeCloseTo(x, 9));
    d.hidden.forEach((h, j) => expect(h).toBeCloseTo(Math.max(0, d.pre[j]), 12));
    expect(d.zeroed).toBe(d.hidden.filter((h) => h === 0).length);
    d.sum3.forEach((x, k) => expect(x).toBeCloseTo(d.an2[k] + d.ffn[k], 12));
    lnRef(d.sum3).forEach((x, k) => expect(d.out[k]).toBeCloseTo(x, 9));
    expect(d.mean3).toBeCloseTo(avg(d.sum3), 12);
    expect(d.memory).toHaveLength(3);
    expect(d.memory[0]).toHaveLength(4);
  });

  it("editing the toy source token changes the See-it numbers: pass and decoder memory follow the new input", () => {
    const edited = structuredClone(subject);
    edited.data.examples.toy.X[0] = [0, 1, 1, 0];
    const v = bind(edited).values;
    expect(v.pass.x).toEqual([0, 1, 1, 0]);
    expect(v.pass.x).not.toEqual(values.pass.x);
    expect(v.pass.attn).not.toEqual(values.pass.attn);
    expect(v.decPass.memory).not.toEqual(values.decPass.memory);
    expect(v.decPass.out).not.toEqual(values.decPass.out);
  });

  it("compute question input is x [1,0,4,2], sub [0,3,1,5]; z = [1,3,5,7], mean 4, variance 5", () => {
    expect(compute.input).toEqual({ x: COMPUTE_X, sub: COMPUTE_SUB });
    const z = COMPUTE_X.map((v, i) => v + COMPUTE_SUB[i]);
    expect(values.alt.z).toEqual(z);
    expect(values.alt.mean).toBe(4);
    expect(values.alt.variance).toBe(5);
    expect(values.alt.std).toBeCloseTo(Math.sqrt(5), 12);
  });

  it("compute reference values: correct out, and the three slips, match the independent reference", () => {
    const z = COMPUTE_X.map((v, i) => v + COMPUTE_SUB[i]);
    const m = avg(z);
    const v = avg(z.map((x) => (x - m) ** 2));
    const correct = lnRef(z)[COMPUTE_AT];
    const noRes = lnRef(COMPUTE_SUB)[COMPUTE_AT];
    const byVar = (z[COMPUTE_AT] - m) / v;
    const meanOnly = z[COMPUTE_AT] - m;
    expect(values.alt.out).toBeCloseTo(correct, 9);
    expect(values.alt.out).toBeCloseTo(0.4472135955, 6);
    expect(values.alt.noRes).toBeCloseTo(noRes, 9);
    expect(values.alt.noRes).toBeCloseTo(-0.650945, 5);
    expect(values.alt.byVar).toBeCloseTo(byVar, 12);
    expect(values.alt.meanOnly).toBeCloseTo(meanOnly, 12);
  });

  it("compute options are the four values sorted ascending, and each one is the reference value", () => {
    const z = COMPUTE_X.map((v, i) => v + COMPUTE_SUB[i]);
    const m = avg(z);
    const v = avg(z.map((x) => (x - m) ** 2));
    const want = [lnRef(COMPUTE_SUB)[COMPUTE_AT], (z[COMPUTE_AT] - m) / v, lnRef(z)[COMPUTE_AT], z[COMPUTE_AT] - m].sort((a, b) => a - b);
    expect(compute.options).toHaveLength(4);
    compute.options.forEach((n, i) => expect(n).toBeCloseTo(want[i], 9));
    expect(compute.options.map((n) => fmt(n))).toEqual(["-0.6509", "0.2000", "0.4472", "1.0000"]);
  });

  it("compute options are distinct at 4 decimals and the correct value appears once, at the answer index", () => {
    const at4 = compute.options.map((n) => fmt(n));
    expect(new Set(at4).size).toBe(4);
    expect(at4.filter((s) => s === "0.4472")).toHaveLength(1);
    expect(at4[subject.check[4].answer]).toBe("0.4472");
  });
});

describe("bind(subject): display strings", () => {
  it("values.f holds 4-decimal strings for the worked numbers", () => {
    expect(values.f.lnSum).toEqual(["2", "4", "4", "2"]);
    expect(values.f.lnDev).toEqual(["-1", "1", "1", "-1"]);
    expect(values.f.lnOut).toEqual(["-1.0000", "1.0000", "1.0000", "-1.0000"]);
    expect(values.f.ffnHidden).toEqual(["3", "2", "0"]);
    expect(values.f.ffnOut).toEqual(["3.5000", "2"]); // integers print plain (fmtTree)
    expect(values.f.alt.out).toBe("0.4472");
    expect(values.f.alt.noRes).toBe("-0.6509");
    expect(values.f.alt.byVar).toBe("0.2000");
    expect(values.f.alt.meanOnly).toBe("1"); // integer: fmtTree prints plain (the Check option list uses 4 dp)
  });

  it("every f leaf is a string with no NaN, undefined, dash placeholder or infinity", () => {
    expect(rawLeaves(values.f)).toHaveLength(0); // numbers would be counted here by mistake
    const strings = strLeaves(values.f);
    expect(strings.length).toBeGreaterThan(30);
    for (const s of strings) expect(s).toMatch(/^-?\d+(\.\d+)?$/);
    expect(JSON.stringify(values.f)).not.toMatch(/NaN|undefined|—|∞/);
  });
});

describe("content rules", () => {
  it("validateSubject and validateLegacy report no problems", () => {
    expect(validateSubject(subject)).toEqual([]);
    expect(validateLegacy(subject)).toEqual([]);
  });

  it("the check has five questions, one compute question at index 4, and the answers 2,1,0,3,2", () => {
    expect(subject.check).toHaveLength(5);
    expect(subject.check.map((q) => q.compute === true)).toEqual([false, false, false, false, true]);
    expect(subject.check.map((q) => q.answer)).toEqual([2, 1, 0, 3, 2]);
    for (const q of subject.check) expect(q.options.join(" ")).not.toMatch(/all of the above/i);
  });

  it("each check question has four options and four explanations; the correct one is at most 25% over the others", () => {
    subject.check.forEach((q, i) => {
      expect(q.options, `check ${i}`).toHaveLength(4);
      expect(q.why, `check ${i}`).toHaveLength(4);
      if (q.compute) return; // compute options are numbers from bind (checked above)
      const lens = q.options.map((o) => fill(o, values).length);
      const others = lens.filter((_, k) => k !== q.answer);
      expect(lens[q.answer] / Math.max(...others), `check ${i}`).toBeLessThanOrEqual(1.25);
    });
  });

  it("every check question fills with the bound values (the compute question also needs its input)", () => {
    subject.check.forEach((q, i) => {
      const vals = q.compute ? { ...values, input: compute.input } : values;
      expect(() => fill(q.q, vals), `check ${i}`).not.toThrow();
      for (const w of q.why) expect(() => fill(w, vals), `check ${i} why`).not.toThrow();
      for (const o of q.options) expect(() => fill(o, vals), `check ${i} option`).not.toThrow();
    });
    expect(() => fill(subject.check[4].q, values)).toThrow(/missing value for \{\{input\.x\.0\}\}/);
  });

  it("the compute question's explanations use the compute example numbers (z, mean, variance, std, out)", () => {
    const vals = { ...values, input: compute.input };
    expect(fill(subject.check[4].q, vals)).toContain("[1, 0, 4, 2]");
    expect(fill(subject.check[4].q, vals)).toContain("[0, 3, 1, 5]");
    const why2 = fill(subject.check[4].why[2], vals);
    expect(why2).toContain("[1, 3, 5, 7]");
    expect(why2).toContain("mean 4");
    expect(why2).toContain("variance 5");
    expect(why2).toContain("2.2361");
    expect(why2).toContain("0.4472");
    expect(fill(subject.check[4].why[1], vals)).toContain("0.2000");
    expect(fill(subject.check[4].why[1], vals)).toContain("5");
  });

  it("the calc steps fill through the placeholders with the worked numbers", () => {
    const calc0 = fill(subject.workItOut.steps[0].calc, values);
    expect(calc0).toContain("[1, 2, 3, 2]");
    expect(calc0).toContain("[2, 4, 4, 2]");
    const calc1 = fill(subject.workItOut.steps[1].calc, values);
    expect(calc1).toContain("= 3");
    const calc3 = fill(subject.workItOut.steps[3].calc, values);
    expect(calc3).toContain("[-1.0000, 1.0000, 1.0000, -1.0000]");
    expect(calc3).toContain("= 1");
    const calc7 = fill(subject.workItOut.steps[7].calc, values);
    expect(calc7).toContain("1,048,576");
    expect(calc7).toContain("3,145,728");
  });

  it("workItOut has twelve calc steps (eight for the layer, four for normalisation and training); seeIt has fifteen captions (seven encoder steps, eight decoder steps)", () => {
    expect(subject.workItOut.kind).toBe("calc");
    expect(subject.workItOut.steps).toHaveLength(12);
    expect(subject.seeIt.steps).toHaveLength(15);
  });

  it("seeIt captions fill with the toy numbers and no placeholder survives", () => {
    const caps = subject.seeIt.steps.map((s) => fill(s.caption, values));
    expect(caps[0]).toBe("One source token enters the layer as the row [1, 0, 1, 0].");
    expect(caps[1]).toContain("Two heads read all 3 source tokens at the same time");
    expect(caps[3]).toContain("with mean " + fmt(values.pass.mean1));
    expect(caps[6]).toContain("mean " + fmt(values.pass.mean2));
    expect(caps[7]).toContain("token 1 of 2");
    expect(caps[10]).toContain("keys and values from the encoder output");
    expect(caps[14]).toContain("mean " + fmt(values.decPass.mean3));
    for (const c of caps) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("every string field fills against the bound values, with no leftover braces", () => {
    const all = texts(subject).filter((t) => !t.path.startsWith("s.check"));
    expect(all.length).toBeGreaterThan(60);
    for (const t of all) {
      if (t.key === "formula" || t.key === "tex") continue;
      const out = fill(t.s, values);
      // "}}" is legal inside $...$ (for example \mathrm{model}}); braces are checked outside maths.
      expect(out, t.path).not.toMatch(/\{\{|undefined|NaN/);
      expect(out.replace(/\$[^$]*\$/g, " "), t.path).not.toMatch(/\}\}/);
    }
  });

  it("no placeholder hides in a template literal (${{ ) or inside a square root", () => {
    // Code only: the file's own comment mentions the trap, so comment lines are skipped.
    const body = src("js/units/u4/text/u4-4-1.js")
      .split("\n")
      .filter((l) => !/^\s*\/\//.test(l))
      .join("\n");
    expect(body).not.toMatch(/\$\{\{/);
    expect(body).not.toMatch(/\\sqrt\{[^}]*\{\{/);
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
    expect(maths).toBeGreaterThanOrEqual(30);
  });

  it("no maths uses a bare \\cdot operator (it speaks as 'times' with no operand), and the epsilon wording matches the core", () => {
    for (const t of texts(subject)) expect(t.s, t.path).not.toMatch(/\\cdot/);
    const asks = [subject.check[4].q, subject.exam[1].parts[1].ask, subject.exam[3].parts[0].ask].map((q) => fill(q, { ...values, input: compute.input }));
    for (const q of asks) {
      expect(q).toContain("ignore ε, which changes nothing at four decimals");
      expect(q).not.toMatch(/ε (as zero|= 0)/);
    }
    // The claim holds: the core uses eps 1e-5 and the 4-dp results equal eps = 0 for both worked rows.
    const exact = (z) => {
      const m = z.reduce((t, x) => t + x, 0) / z.length;
      const v = z.reduce((t, x) => t + (x - m) ** 2, 0) / z.length;
      return z.map((x) => (x - m) / Math.sqrt(v));
    };
    for (const z of [values.lnSum, values.alt.z, ...values.batch]) {
      layerNorm(z).forEach((x, i) => expect(fmt(x)).toBe(fmt(exact(z)[i])));
    }
    // Same for the batch-norm column of the exam: [1,5] normalised with and without eps.
    const col = values.batch.map((r) => r[0]);
    exact(col).forEach((x, i) => expect(fmt(values.bnCol0[i])).toBe(fmt(x)));
  });

  it("no visible string names the class slides, the lecture or the sample exam (SLIDE_REF, EXAM_REF)", () => {
    for (const t of texts(subject)) {
      const shown = fill(t.s, { ...values, input: compute.input });
      expect(shown, t.path).not.toMatch(SLIDE_REF);
      expect(shown, t.path).not.toMatch(EXAM_REF);
    }
  });
});

describe("optimised content: revision list, mark-by-mark answers, comparison", () => {
  it("the last Theory group is Remember with 3 to 5 bullets", () => {
    const last = subject.theory.at(-1);
    expect(last.label).toBe("Remember");
    expect(last.points.length).toBeGreaterThanOrEqual(3);
    expect(last.points.length).toBeLessThanOrEqual(5);
  });

  it("Theory covers layer norm against batch norm, dropout, label smoothing, warm-up, embedding scale and weight tying", () => {
    const labels = subject.theory.map((t) => t.label);
    for (const want of ["Layer norm and batch norm", "Dropout", "Label smoothing", "Learning-rate warm-up", "Embeddings: scaling and weight tying"]) {
      expect(labels, want).toContain(want);
    }
  });

  it("every exam model answer is written mark by mark and the marks it names add up to the part's marks", () => {
    for (const [i, p] of subject.exam.entries()) {
      let total = 0;
      for (const [j, pt] of p.parts.entries()) {
        const named = [...pt.answer.matchAll(/(\d+) marks?:/g)].reduce((a, m) => a + Number(m[1]), 0);
        expect(named, `exam ${i}.${j}`).toBe(pt.marks);
        total += pt.marks;
      }
      expect(total, `exam ${i}`).toBe(10);
    }
  });

  it("the layer norm against batch norm question has the right option first and fills with the batch numbers", () => {
    const q = subject.check[2];
    expect(q.q).toMatch(/layer normalisation differ from batch normalisation/);
    expect(q.answer).toBe(0);
    const why = fill(q.why[0], values);
    expect(why).toContain("mean 2");
    expect(why).toContain("mean 3");
  });
});

describe("exam checks", () => {
  // Expected keys and tolerances per numeric part, fixed here: a key pointing at another value fails.
  const EXPECTED = [
    ["1.0", "lnSumStats", undefined],
    ["1.1", "lnOut", undefined],
    ["1.2", "ffnOut", undefined],
    ["2.0", "dkAttn", undefined],
    ["2.1", "ffnLayer", undefined],
    ["2.2", "decLayerParams", undefined],
    ["3.0", "lnBnPair", undefined],
    ["3.1", "lrAt", undefined],
    ["3.2", "lsTarget", undefined],
  ];
  const checked = subject.exam.flatMap((p, i) => p.parts.map((pt, j) => ({ at: `${i}.${j}`, pt })).filter((x) => x.pt.check));
  const tolOf = (x) => x.pt.check.tol ?? 1e-3; // Checker default

  it("the nine numeric parts carry the expected keys and tolerances; item 1 has no numeric check", () => {
    expect(checked).toHaveLength(EXPECTED.length);
    expect(checked.map((x) => x.at)).toEqual(EXPECTED.map(([at]) => at));
    expect(checked.map((x) => x.pt.check.expectedKey)).toEqual(EXPECTED.map(([, k]) => k));
    expect(checked.map((x) => x.pt.check.tol)).toEqual(EXPECTED.map(([, , t]) => t));
    expect(subject.exam[0].parts.every((pt) => pt.check === undefined)).toBe(true);
    for (const x of checked) expect(values).toHaveProperty(x.pt.check.expectedKey);
  });

  it("each expected key holds the right count of numbers: 6, 4, 2, 2, 2, 1, 5, 3, 4", () => {
    expect(flat(values.lnSumStats)).toHaveLength(6);
    expect(flat(values.lnOut)).toHaveLength(4);
    expect(flat(values.ffnOut)).toHaveLength(2);
    expect(flat(values.dkAttn)).toHaveLength(2);
    expect(flat(values.ffnLayer)).toHaveLength(2);
    expect(flat(values.decLayerParams)).toHaveLength(1);
    expect(flat(values.lnBnPair)).toHaveLength(5);
    expect(flat(values.lrAt)).toHaveLength(3);
    expect(flat(values.lsTarget)).toHaveLength(4);
  });

  it("each part's expectedKey value is accepted at its true numbers and rejects a changed number", () => {
    for (const x of checked) {
      const want = flat(at(values, x.pt.check.expectedKey));
      expect(checkAnswer(want, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(true);
      const wrong = want.map((n, i) => (i === 0 ? n + 2 * tolOf(x) + 1e-9 : n));
      expect(checkAnswer(wrong, want, tolOf(x)).ok, x.pt.check.expectedKey).toBe(false);
    }
  });

  it("the true numbers typed as a student would pass every numeric part", () => {
    const TYPED = {
      lnSumStats: "2, 4, 4, 2, 3, 1",
      lnOut: "-1, 1, 1, -1",
      ffnOut: "3.5, 2",
      dkAttn: "64, 1048576",
      ffnLayer: "2097152, 3145728",
      decLayerParams: "4194304",
      lnBnPair: "-1.2247, 0, 1.2247, -1, 1",
      lrAt: "0.0625, 0.25, 0.125",
      lsTarget: "0.9, 0.0333, 0.0333, 0.0333",
    };
    for (const x of checked) {
      const key = x.pt.check.expectedKey;
      expect(checkAnswer(TYPED[key], flat(at(values, key)), tolOf(x)).ok, key).toBe(true);
    }
  });

  it("a value one digit off is rejected, and a wrong count is named", () => {
    expect(checkAnswer("2, 4, 4, 2, 3, 2", flat(values.lnSumStats)).ok).toBe(false);
    expect(checkAnswer("2, 4, 4, 2", flat(values.lnSumStats))).toMatchObject({ ok: false, error: "Expected 6 numbers, got 4." });
    expect(checkAnswer("1, 1, 1, -1", flat(values.lnOut)).ok).toBe(false);
  });

  it("the typed sign matters: -1, 1, 1, 1 is rejected for the layer-norm output", () => {
    expect(checkAnswer("-1, 1, 1, 1", flat(values.lnOut)).ok).toBe(false);
  });

  it("the exam step hints name the right operations (sum, then variance; subtract mean, divide by spread)", () => {
    const s0 = subject.exam[1].parts[0].check.steps;
    expect(s0[0]).toContain("Add the two vectors");
    expect(s0[1]).toContain("variance");
    expect(subject.exam[1].parts[1].check.steps[0]).toContain("Subtract the mean");
    expect(subject.exam[1].parts[1].check.steps[0]).toContain("divide");
  });
});

// Every decimal typed in the prose, with the bound value and digit count it must match. Sign is part of the literal.
const TYPED = [
  ["3.5", ["ffnOut.0"], 1],
  ["0.5", ["ffnB2.0"], 1],
  ["1.2247", ["lnRow0.2"], 4],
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

  it("integer literals in the prose match their bound values: 512, 8, 64, 2048, and the grouped counts", () => {
    expect(joined).toContain("512");
    expect(joined).toContain("2048");
    expect(joined).toContain("64");
    expect(joined).toContain("1,048,576");
    expect(joined).toContain("2,097,152");
    expect(joined).toContain("3,145,728");
    expect(joined).toContain("4,194,304");
    expect(values.c.attnParams).toBe(values.attnParams.toLocaleString("en-US"));
    expect(values.c.ffnParams).toBe(values.ffnParams.toLocaleString("en-US"));
    expect(values.c.encLayerParams).toBe(values.encLayerParams.toLocaleString("en-US"));
    expect(values.c.decLayerParams).toBe(values.decLayerParams.toLocaleString("en-US"));
  });

  it("the worked vectors in prose match the bound vectors", () => {
    expect(joined).toContain("[1,2,3,2]");
    expect(joined).toContain("[2,4,4,2]");
    expect(joined).toContain("[-1, 1, 1, -1]");
    expect(joined).toContain("[3,2,0]");
    expect(joined).toContain("[3.5,2]");
    expect(values.lnX.join(",")).toBe("1,2,3,2");
    expect(values.lnSum.join(",")).toBe("2,4,4,2");
    expect(values.ffnHidden.join(",")).toBe("3,2,0");
    expect(values.ffnOut.join(",")).toBe("3.5,2");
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
    const body = src("app/src/subjects/u4-4-1.js");
    expect(body).not.toMatch(/units\/u4\/text/);
  });

  it("the text module is plain data with no imports", () => {
    expect(src("js/units/u4/text/u4-4-1.js")).not.toMatch(/^import\s/m);
  });

  it("registry loads { subject, bind } for u4-4-1 and wires its lazy figures", async () => {
    const { expectRegistryWired } = await import("../test/wiring.js");
    await expectRegistryWired("u4-4-1");
  });
});

describe("compute labels", () => {
  it("labels cover exactly the compute input keys, as plain words", () => {
    const { input, labels } = bound.compute;
    expect(Object.keys(labels).sort()).toEqual(Object.keys(input).sort());
    for (const v of Object.values(labels)) expect(v).toMatch(/^[a-z0-9][a-z0-9 -]*$/);
  });
});

describe("Work it out question and step asks (R117, R119)", () => {
  const steps = subject.workItOut.steps;
  it("the question gives gamma and beta and ends with the parts that follow", () => {
    const q = fill(subject.workItOut.question, values);
    expect(q).toContain("$\\gamma$ = 1 and $\\beta$ = 0");
    expect(q).toMatch(/Further parts follow\.$/);
    expect(q).not.toMatch(/each states its givens/);
  });
  it("steps 8 to 12 carry an ask with their givens; steps 1 to 7 none", () => {
    steps.slice(0, 7).forEach((st) => expect(st.ask).toBeUndefined());
    const asks = steps.slice(7).map((st) => fill(st.ask, values));
    expect(asks[0]).toContain("= 512");
    expect(asks[0]).toContain("= 2048");
    expect(asks[1]).toContain("[1, 2, 3] and [5, 4, 1]");
    expect(asks[2]).toContain("= 4 and warm-up = 4 steps");
    expect(asks[3]).toContain("= 4 words and smoothing");
    expect(asks[4]).toContain("[0.5000, -0.2500, 0.1250, 0.2500]");
    expect(asks[4]).toContain("= 32,000");
  });
  it("step 8 names d_model and d_ff and says weights only", () => {
    expect(fill(steps[7].calc, values)).toMatch(/^\$d_\{\\mathrm\{model\}\}\$ = 512, \$d_\{ff\}\$ = 2048 \(weights only, no biases\)\n/);
  });
  it("step 9 prints the variances to four decimals, not raw floats", () => {
    const calc = fill(steps[8].calc, values);
    expect(calc).toContain("variance 0.6667 gives");
    expect(calc).toContain("variance 4 gives");
    expect(calc).not.toMatch(/\d\.\d{5,}/);
  });
  it("step 10 states d_model = 4 before d_model^(-1/2) = 0.5000", () => {
    const first = fill(steps[9].calc, values).split("\n")[0];
    expect(first).toBe("$d_{\\mathrm{model}}$ = 4, so $d_{\\mathrm{model}}^{-1/2}$ = 0.5000, warm-up = 4 steps");
  });
  it("step 11 uses the smoothing symbol, defined in Theory", () => {
    expect(steps[10].formula).toContain("\\epsilon_{\\mathrm{ls}}");
    expect(subject.theory.flatMap((t) => t.symbols ?? []).map((x) => x.sym)).toContain("$\\epsilon_{\\mathrm{ls}}$");
  });
  it("step 12 keeps d_model = 4 for the scale and d_model = 512 for the saving", () => {
    const lines = fill(steps[11].calc, values).split("\n");
    expect(lines[0]).toBe("$d_{\\mathrm{model}}$ = 4, so $\\sqrt{d_{\\mathrm{model}}}$ = 2");
    expect(lines[2]).toBe("with $V$ = 32,000 and $d_{\\mathrm{model}}$ = 512: 32,000 · 512 = 16,384,000 numbers saved");
  });
});
