// 5.1.4 binding: bind(subject) -> raw values, values.f 4-dp strings, values.c thousands strings, compute data.
// No calc.js for Unit 5: recompute from subject.data with js/core. Raw numbers at top level.
import { add, matmul } from "../../../js/core/attention.js";
import { loraForward } from "../../../js/core/foundation.js";
import { loraParams, loraSummary, matrixRank } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";

// Compute-question input: not the worked example, not an exam input.
const ALT = { d: 768, k: 3072, r: 8 };

// Integer demo pattern for the rank readout: rank(B[:, :r] A[:r, :]) = min(r, size) for r = 1..16 (checked offline).
const pattern = (i, j) => (((i + 2 * j + 1) * (i + j + 3)) % 11) - 5;

// Display strings (values.s, the only strings among the raw values): vectors and matrices as "[1, 2]" text.
// fill() cannot print arrays; integers print bare, others at 4 dp.
const num = (n) => (Number.isInteger(n) ? String(n + 0) : n.toFixed(4));
const list = (v) => `[${v.map(num).join(", ")}]`;
const col = (M) => list(M.map((r) => r[0])); // k x 1 column -> plain list
const mat = (M) => `[${M.map(list).join(", ")}]`;
// One line per matrix row: "row 1: 1·1 + 0·2 + 2·1 = 3" (M row times the column v, result out).
const rowLines = (M, v, out) => M.map((r, i) => `row ${i + 1}: ${r.map((w, j) => `${num(w)}·${num(v[j])}`).join(" + ")} = ${num(out[i])}`);
const flat = (M) => M.map((r) => r[0]);

// One adapted matrix: counts from loraSummary, share as a percent.
const one = ({ d, k, r }) => {
  const s = loraSummary({ d, k, r, targets: 1 });
  return { d, k, r, dr: d * r, rk: r * k, perMatrix: s.perMatrix, frozen: s.frozen, fraction: s.fraction, pct: 100 * s.fraction };
};

// Integer fields as strings: 10,000 and up get thousands separators, smaller ones stay bare (typed prose prints 4096, not 4,096).
const commas = (o) =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => Number.isInteger(v))
      .map(([k, v]) => [k, v >= 10000 ? v.toLocaleString("en-US") : String(v)]),
  );

export function bind(subject) {
  const { matrixSlide, wholeModelSlide, exam1, exam2, examples, facts } = subject.data;
  const { lora: lo, demo } = examples;

  // Worked example: two lanes over the 3 x 3 integer case.
  const run = loraForward(lo.x, lo.W0, lo.B, lo.A, lo.alpha, lo.r);
  const ax = matmul(lo.A, lo.x);
  const bax = matmul(lo.B, ax);
  const scale = lo.alpha / lo.r;
  const twice = add(run.base, run.update.map((r) => r.map((v) => 2 * v))); // update counted twice (Check mistake)

  // Rank demo: size x rMax and rMax x size integer factors; the figure keeps the first r columns and rows.
  const demoB = Array.from({ length: demo.size }, (_, i) => Array.from({ length: demo.maxRank }, (_, j) => pattern(i, j)));
  const demoA = Array.from({ length: demo.maxRank }, (_, i) => Array.from({ length: demo.size }, (_, j) => pattern(j + 3, i + 5)));

  const single = one(matrixSlide);
  const wholeSum = loraSummary(wholeModelSlide);
  const whole = { ...wholeModelSlide, perMatrix: wholeSum.perMatrix, total: wholeSum.total, adapted: wholeSum.adapted };
  const e1 = { ...one(exam1), twoR: 2 * exam1.r };
  const e2Sum = loraSummary(exam2);
  const e2 = { ...one(exam2), layers: exam2.layers, targets: exam2.targets, perLayer: e2Sum.perLayer, total: e2Sum.total, adapted: e2Sum.adapted, pct: (100 * e2Sum.total) / e2Sum.adapted };
  const halfSum = loraSummary({ ...exam2, r: exam2.r / 2 });
  const half = { r: exam2.r / 2, total: halfSum.total, adapted: halfSum.adapted, pct: (100 * halfSum.total) / halfSum.adapted };

  // Compute question: count for one matrix, and the three real mistakes.
  const altSum = loraSummary({ ...ALT, targets: 1 });
  const alt = {
    dr: ALT.d * ALT.r,
    rk: ALT.r * ALT.k,
    right: loraParams(ALT.d, ALT.k, ALT.r),
    kAsD: loraParams(ALT.d, ALT.d, ALT.r), // k taken as d
    whole: altSum.frozen, // whole matrix counted
    pct: 100 * altSum.fraction,
  };

  const raw = {
    lora: { ...run, x: lo.x, W0: lo.W0, B: lo.B, A: lo.A, alpha: lo.alpha, r: lo.r }, // LoraFlow data
    ex: { d: lo.W0.length, k: lo.x.length, scale, rank: matrixRank(run.delta) },
    demo: { size: demo.size, maxRank: demo.maxRank, B: demoB, A: demoA },
    single,
    whole,
    e1,
    e2,
    half,
    alt,
    rankTried: facts.rankRange.value, // published: ranks Hu et al. compared
    // Exam checker keys, in the order each part asks.
    exam1Counts: [e1.frozen, e1.perMatrix],
    exam1SharePct: e1.pct,
    exam2Matrix: [e2.perMatrix, e2.perLayer],
    exam2Totals: [e2.total, e2.adapted],
    exam2ShareHalf: [e2.pct, half.total],
  };

  const s = {
    x: col(lo.x),
    W0: mat(lo.W0),
    B: mat(lo.B),
    A: mat(lo.A),
    ax: col(ax),
    bax: col(bax),
    base: col(run.base),
    update: col(run.update),
    h: col(run.h),
    delta: mat(run.delta),
    merged: mat(run.merged),
    hMerged: col(run.hMerged),
    twice: col(twice),
    BA: mat(matmul(lo.B, lo.A)), // B times A before the scale
    // Row-by-row products for the three matrix-vector steps.
    rows: {
      base: rowLines(lo.W0, flat(lo.x), flat(run.base)),
      ax: rowLines(lo.A, flat(lo.x), flat(ax)),
      bax: rowLines(lo.B, flat(ax), flat(bax)),
    },
  };

  const plain = Object.fromEntries(Object.entries(raw).filter(([k]) => k !== "lora" && k !== "demo")); // matrices stay raw; f covers the scalars
  const c = { single: commas(single), whole: commas(whole), e1: commas(e1), e2: commas(e2), half: commas(half) };

  // Right value plus three real mistakes, ascending like the text's options and why; each key keeps its own why.
  const keyed = { bOnly: alt.dr, kAsD: alt.kAsD, right: alt.right, whole: alt.whole };
  return {
    values: { ...raw, s, f: fmtTree(plain), c },
    compute: { input: { ...ALT }, options: Object.values(keyed), optionKeys: Object.keys(keyed), labels: { d: "rows of the matrix", k: "columns of the matrix", r: "adapter rank" } },
  };
}
