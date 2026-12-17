// node:test for js/core/lstm.js. Expected values come from tests/fixtures/reference/lstm.json (NumPy), one entry per
// case in tests/cases/lstm.json. Tolerance 1e-9. Infinity compares as null (the reference writes +-inf as null).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/lstm.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/lstm.json"), "utf8"));
const refP = runReference("lstm");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

const nullInf = (x) => {
  if (Array.isArray(x)) return x.map(nullInf);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nullInf(v)]));
  return x === Infinity || x === -Infinity ? null : x;
};

const check = async (fn, id, actual) => assertClose(nullInf(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- primitives ----
cover("sigmoid", (c) => core.sigmoid(c.x));
cover("tanhPrime", (c) => core.tanhPrime(c.h));
cover("zeros", (c) => core.zeros(c.n));
cover("concat", (c) => core.concat(c.h, c.x));
cover("matVec", (c) => core.matVec(c.W, c.v));
cover("vecAdd", (c) => core.vecAdd(c.a, c.b));
cover("hadamard", (c) => core.hadamard(c.a, c.b));
cover("transpose", (c) => core.transpose(c.M));
cover("outer", (c) => core.outer(c.a, c.b));
cover("roundTo", (c) => core.roundTo(c.x, c.d));

// ---- LSTM ----
cover("lstmStep", (c) => core.lstmStep(c.P, c.x, c.hPrev, c.cPrev));
cover("forgetGate", (c) => core.forgetGate(c.W, c.b, c.h, c.x));
cover("lstmForward", (c) => core.lstmForward(c.P, c.xs, c.h0, c.c0));
cover("scalarLstm", (c) => core.scalarLstm(c.p));
cover("lstmScalarRun", (c) => core.lstmScalarRun(c.p, c.xs, c.h0, c.c0));

// ---- vanilla RNN and BPTT ----
cover("rnnStep", (c) => core.rnnStep(c.P, c.x, c.hPrev));
cover("rnnForward", (c) => core.rnnForward(c.P, c.xs, c.h0));
cover("scalarRnn", (c) => core.scalarRnn(c.p));
cover("rnnBptt", (c) => core.rnnBptt(c.P, c.xs, c.h0, c.y));

// ---- gradient path ----
cover("cumProd", (c) => core.cumProd(c.factors));
cover("gradientCurves", (c) => core.gradientCurves({ f: c.f, w: c.w, slope: c.slope, n: c.n }));
cover("stepsToFall", (c) => core.stepsToFall(c.r, c.thr));
cover("cellPath", (c) => core.cellPath(c.fs, c.k, c.t));

// ---- GRU (Colah form) ----
cover("gruStep", (c) => core.gruStep(c.P, c.x, c.hPrev));
cover("scalarGru", (c) => core.scalarGru(c.p));

// ---- parameter counts and toy weights ----
cover("rnnParams", (c) => core.rnnParams(c.nh, c.nx, c.biases));
cover("lstmParams", (c) => core.lstmParams(c.nh, c.nx, c.biases));
cover("gruParams", (c) => core.gruParams(c.nh, c.nx, c.biases));
cover("toyLstmParams", (c) => core.toyLstmParams(c.nH, c.nX));
cover("toyRnnParams", (c) => core.toyRnnParams(c.nH, c.nX));

// ---- numpy RandomState port and course-notebook exercises ----
cover("NumpyRandomState", (c) => {
  const rs = new core.NumpyRandomState(c.seed);
  return c.ops.map((o) => {
    if (o.op === "random") return Array.from({ length: o.n }, () => rs.random());
    if (o.op === "gauss") return Array.from({ length: o.n }, () => rs.gauss());
    return rs.randn(...o.shape);
  });
});
cover("notebookLstm", (c) => core.notebookLstm(c.T, c.seed));
cover("notebookRnnCell", (c) => core.notebookRnnCell(c.seed));

// ---- constants and key/builder consistency ----
test("SCALAR_LSTM_KEYS and SCALAR_GRU_KEYS match their builders", () => {
  assert.deepEqual(core.SCALAR_LSTM_KEYS, ["fh", "fx", "fb", "ih", "ix", "ib", "Ch", "Cx", "Cb", "oh", "ox", "ob"]);
  assert.deepEqual(core.SCALAR_GRU_KEYS, ["zh", "zx", "rh", "rx", "ch", "cx"]);
  const pl = Object.fromEntries(core.SCALAR_LSTM_KEYS.map((k, i) => [k, i + 1]));
  assert.deepEqual(core.scalarLstm(pl), {
    Wf: [[1, 2]], Wi: [[4, 5]], WC: [[7, 8]], Wo: [[10, 11]],
    bf: [3], bi: [6], bC: [9], bo: [12],
  });
  const pg = Object.fromEntries(core.SCALAR_GRU_KEYS.map((k, i) => [k, i + 1]));
  assert.deepEqual(core.scalarGru(pg), { Wz: [[1, 2]], Wr: [[3, 4]], W: [[5, 6]] });
});

// ---- determinism: same inputs give the same numbers on every call ----
test("seeded functions are deterministic: two calls match, and seeds differ", () => {
  assert.deepEqual(core.notebookLstm(0, 1), core.notebookLstm(0, 1));
  assert.deepEqual(core.notebookLstm(4, 2), core.notebookLstm(4, 2));
  assert.deepEqual(core.notebookRnnCell(1), core.notebookRnnCell(1));
  assert.notDeepEqual(core.notebookRnnCell(1), core.notebookRnnCell(2));
  const a = new core.NumpyRandomState(42);
  const b = new core.NumpyRandomState(42);
  assert.deepEqual(Array.from({ length: 8 }, () => a.gauss()), Array.from({ length: 8 }, () => b.gauss()));
});

// ---- fixture inputs match the reference cases ----
const EXAM_P = { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 };
const SEQ_IN = { xs: [1, -1, 0.5, 1], h0: 0, c0: 0 };
const RNN_P = { whh: 0.5, wxh: 1, b: 0 };
const GRU_P = { zh: 0.5, zx: 1, rh: 1, rx: 0.5, ch: 1, cx: 1 };
// Slide 27 as printed: h has 2 entries, c has 3, stated f differs from W_f and b_f.
const SLIDE27 = {
  x: [1.0, 0.5],
  h: [0.3, 0.7],
  Wf: [[0.2, -0.3, 0.4, 0.1], [-0.5, 0.6, -0.2, 0.8], [0.1, -0.4, 0.3, -0.6]],
  bf: [0.0, 0.5, -0.3],
};
const SLIDE27_STATED_F = [0.1, 0.8, 0.0];
test("fixture exam inputs equal the reference case inputs", async () => {
  const byId = (fn, id) => cases[fn].find((c) => c.id === id);
  assert.deepEqual(EXAM_P, byId("lstmScalarRun", "exam-seq-zero-init").p);
  assert.deepEqual(SEQ_IN.xs, byId("lstmScalarRun", "exam-seq-zero-init").xs);
  assert.deepEqual(RNN_P, cases.scalarRnn[0].p);
  assert.deepEqual(GRU_P, cases.scalarGru[0].p);
  assert.deepEqual(SLIDE27.Wf, byId("forgetGate", "slide27-as-printed").W);
  assert.deepEqual(SLIDE27.bf, byId("forgetGate", "slide27-as-printed").b);
});

// ---- source-slide checks (LSTM.pptx slide 27, problem-bank caveat) ----
test("slide 27: printed W_f and b_f give f = [0.574, 0.725, 0.366], not the stated [0.1, 0.8, 0.0]", () => {
  const { f } = core.forgetGate(SLIDE27.Wf, SLIDE27.bf, SLIDE27.h, SLIDE27.x);
  assertClose(f, [0.574, 0.725, 0.366], 5e-4, "slide27 f");
  assert.notDeepEqual(f.map((v) => Math.round(v * 10) / 10), SLIDE27_STATED_F);
});

// ---- problem bank: lstm exercises PB-lstm-04..07 (forward pass; source numbers printed to 8 digits) ----
const PB_TOL = 1e-8;
const pb = async () => (await refP).problemBank;

test("PB-lstm-04 rnn_cell_forward: notebookRnnCell a_next[4] matches the source", () => {
  assertClose(core.notebookRnnCell(1).aNext[4], [0.59584544, 0.18141802, 0.61311866, 0.99808218, 0.85016201, 0.99980978, -0.18887155, 0.99815551, 0.6531151, 0.82872037], PB_TOL, "PB-04 a_next[4]");
  assert.equal(core.notebookRnnCell(1).aNext.length, 5);
  assert.equal(core.notebookRnnCell(1).aNext[0].length, 10);
});

test("PB-lstm-04 rnn_cell_forward: softmax output y[1] matches the source (NumPy reference)", async () => {
  assertClose((await pb()).pb04.yt1, [0.9888161, 0.01682021, 0.21140899, 0.36817467, 0.98988387, 0.88945212, 0.36920224, 0.9966312, 0.9982559, 0.17746526], PB_TOL, "PB-04 yt[1]");
});

test("PB-lstm-05 rnn_forward T=4: unrolled with rnnForward on the notebook stream gives a[4][1] and y_pred[1][3]", async () => {
  // Draws: x (3,10,4), a0 (5,10), Waa (5,5), Wax (5,3), Wya (2,5), ba (5,1). rnnForward is not in notebookRnnCell.
  const rs = new core.NumpyRandomState(1);
  const X = rs.randn(3, 10, 4);
  const a0 = rs.randn(5, 10);
  const P = { Whh: rs.randn(5, 5), Wxh: rs.randn(5, 3) };
  rs.randn(2, 5);
  P.b = rs.randn(5, 1).map((r) => r[0]);
  const runs = Array.from({ length: 10 }, (_, m) =>
    core.rnnForward(P, Array.from({ length: 4 }, (_, t) => [0, 1, 2].map((k) => X[k][m][t])), a0.map((r) => r[m])),
  );
  assertClose(runs[1].map((s) => s.h[4]), [-0.99999375, 0.77911235, -0.99861469, -0.99833267], PB_TOL, "PB-05 a[4][1]");
  assertClose((await pb()).pb05.y13, [0.79560373, 0.86224861, 0.11118257, 0.81515947], PB_TOL, "PB-05 y_pred[1][3]");
});

test("PB-lstm-06 lstm_cell_forward: notebookLstm a_next[4] and c_next[2] match the source", () => {
  const { a, c } = core.notebookLstm(0, 1);
  assertClose(a[4], [-0.66408471, 0.0036921, 0.02088357, 0.22834167, -0.85575339, 0.00138482, 0.76566531, 0.34631421, -0.00215674, 0.43827275], PB_TOL, "PB-06 a_next[4]");
  assertClose(c[2], [0.63267805, 1.00570849, 0.35504474, 0.20690913, -1.64566718, 0.11832942, 0.76449811, -0.0981561, -0.74348425, -0.26810932], PB_TOL, "PB-06 c_next[2]");
});

test("PB-lstm-06 lstm_cell_forward: softmax output y[1] matches the source (NumPy reference)", async () => {
  assertClose((await pb()).pb06.yt1, [0.79913913, 0.15986619, 0.22412122, 0.15606108, 0.97057211, 0.31146381, 0.00943007, 0.12666353, 0.39380172, 0.07828381], PB_TOL, "PB-06 yt[1]");
});

test("PB-lstm-07 lstm_forward T=7: notebookLstm a[4][3][6] and c[1][2][1] match the source", () => {
  const { a, c } = core.notebookLstm(7, 1);
  assert.equal(a.length, 5);
  assert.equal(a[0].length, 10);
  assert.equal(a[0][0].length, 7);
  assertClose(a[4][3][6], 0.172117767533, PB_TOL, "PB-07 a[4][3][6]");
  assertClose(c[1][2][1], -0.855544916718, PB_TOL, "PB-07 c[1][2][1]");
});

test("PB-lstm-07 lstm_forward T=7: softmax output y[1][4][3] matches the source (NumPy reference)", async () => {
  assertClose((await pb()).pb07.y143, 0.95087346185, PB_TOL, "PB-07 y[1][4][3]");
});
