// node:test for js/core/lm.js. Expected values come from tests/fixtures/reference/lm.json (NumPy), one entry per case in
// tests/cases/lm.json. Tolerance 1e-9. Property and problem-bank checks follow the reference cover.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/lm.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const { fixtures, ...fns } = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/lm.json"), "utf8"));
const refP = runReference("lm");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

const check = async (fn, id, actual) => assertClose(actual, (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of fns[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(fns).sort(), exported);
});

test("constants match the reference and the fixtures", async () => {
  const ref = (await refP).constants;
  assertClose(
    {
      LM_CORPUS: core.LM_CORPUS, START: core.START, PROMPT_CLASSES: core.PROMPT_CLASSES, DEMO_REVIEWS: core.DEMO_REVIEWS,
      FAM_D: core.FAM_D, FAM_WORDS: core.FAM_WORDS, FAM_VEC: core.FAM_VEC, MASK_VEC: core.MASK_VEC, BOS_VEC: core.BOS_VEC,
      FAM_W: core.FAM_W, LORA_DEMO: core.LORA_DEMO,
    },
    ref,
    TOL,
    "constants",
  );
  assert.deepEqual(core.LM_CORPUS, fixtures.corpus);
  assert.equal(core.LM_CORPUS.length, 14);
});

test("MODEL_PRESETS matches the fixture presets", () => {
  for (const [key, want] of Object.entries(fixtures.presets)) {
    const got = core.MODEL_PRESETS[key];
    assert.ok(got, `missing preset ${key}`);
    for (const f of Object.keys(want)) assert.deepEqual(got[f], want[f], `${key}.${f}`);
  }
});

// ---- bigram LM ----
cover("lmTokens", (c) => core.lmTokens(c.text));
cover("trainBigram", (c) => core.trainBigram(c.sentences));
cover("bigramProb", (c) => core.bigramProb(core.trainBigram(c.sentences), c.left, c.word, c.k));
cover("predictAR", (c) => core.predictAR(core.trainBigram(c.sentences), c.left, c.k));
cover("predictMLM", (c) => core.predictMLM(core.trainBigram(c.sentences), c.left, c.right, c.k));
cover("maskDemo", (c) => core.maskDemo(core.trainBigram(c.sentences), c.tokens, c.t, c.k));
cover("contextRow", (c) => core.contextRow(c.n, c.t, c.kind));

// ---- prompting toy ----
cover("cueCounts", (c) => core.cueCounts(c.text));
cover("promptLogits", (c) => core.promptLogits(c.query, { demos: c.demos, cot: c.cot }));
cover("buildPrompt", (c) => core.buildPrompt(c.query, { demos: c.demos, cot: c.cot }));

// ---- LoRA and parameter counts ----
cover("loraParams", (c) => core.loraParams(c.d, c.k, c.r));
cover("loraSummary", (c) => core.loraSummary({ d: c.d, k: c.k, r: c.r, targets: c.targets, layers: c.layers }));
cover("loraDelta", (c) => core.loraDelta(c.B, c.A, c.alpha, c.r));
cover("matrixRank", (c) => core.matrixRank(c.M));
cover("modelParams", (c) => core.modelParams(c));

// ---- LLaMA pieces ----
cover("rms", (c) => core.rms(c.x, c.eps));
cover("rmsNorm", (c) => core.rmsNorm(c.x, c.eps));
cover("silu", (c) => core.silu(c.z));
cover("swiGLU", (c) => core.swiGLU(c.x, c.Wg, c.Wu, c.Wd));
cover("rope", (c) => core.rope(c.x, c.pos, c.base));
cover("ropeScore", (c) => core.ropeScore(c.q, c.k, c.m, c.n));

// ---- family toy ----
cover("famForward", (c) => {
  const r = core.famForward(c.kind, c.tokens);
  return { headRow: r.headRow, n: r.n, hidden: r.hidden, logits: r.logits, probs: r.probs, best: r.best };
});

// ---- problem bank (notes/problem-bank.md): exam numbers at the bank's own precision ----
test("problem bank: LoRA 1024 x 1024, r = 4 gives 8,192 parameters and 0.78% of the matrix", () => {
  assert.equal(core.loraParams(1024, 1024, 4), 8192);
  assert.equal(Number(core.loraSummary({ d: 1024, k: 1024, r: 4 }).fraction.toFixed(4)), 0.0078);
  assert.equal(core.loraParams(4096, 4096, 16), 131072);
});

test("problem bank: LoRA 4096 x 4096, r = 8 gives 65,536 trainable and 0.39%", () => {
  const s = core.loraSummary({ d: 4096, k: 4096, r: 8 });
  assert.equal(s.frozen, 16777216);
  assert.equal(s.perMatrix, 65536);
  assert.equal(Number(s.fraction.toFixed(4)), 0.0039);
});

// ---- properties ----
test("LoRA: B = 0 at init gives a zero update; delta is (alpha/r) B A", () => {
  const zero = core.loraDelta([[0, 0], [0, 0]], [[1, 2], [3, 4]], 16, 4);
  assert.deepEqual(zero, [[0, 0], [0, 0]]);
  const d = core.loraDelta([[1, 0], [2, 1]], [[1, 2], [0, 1]], 4, 2);
  assertClose(d, [[2, 4], [4, 10]], TOL, "delta");
});

test("LoRA: the summary matches the per-matrix formula and the frozen count", () => {
  for (const [d, k, r] of [[64, 96, 4], [512, 512, 1], [1000, 7, 3]]) {
    const s = core.loraSummary({ d, k, r });
    assert.equal(s.perMatrix, core.loraParams(d, k, r));
    assert.equal(s.perMatrix, r * (d + k));
    assert.equal(s.frozen, d * k);
  }
});

test("matrixRank: rank never exceeds min(rows, cols) and is invariant to row order", () => {
  const M = [[1, 0, 2, 1], [0, 1, 1, 3], [1, 1, 3, 4], [2, -1, 3, -1]];
  assert.equal(core.matrixRank(M), 2);
  assert.equal(core.matrixRank([...M].reverse()), 2);
  assert.ok(core.matrixRank(M) <= Math.min(M.length, M[0].length));
});

test("RMSNorm: with eps = 0 the mean square of the output is 1", () => {
  for (const x of [[3, 4], [1, -2, 0.5, 7], [-0.2, 0.9, 1.4]]) {
    const y = core.rmsNorm(x, 0);
    assertClose([sum(y.map((v) => v * v)) / y.length], [1], 1e-12, "mean square");
  }
});

test("RMSNorm: scale invariant when eps = 0 (no mean subtraction, gain 1)", () => {
  const x = [6, -8, 0, 2];
  assertClose(core.rmsNorm(x.map((v) => 3 * v), 0), core.rmsNorm(x, 0), 1e-12, "scaled");
});

test("RoPE: pos 0 is the identity, and every 2-D pair keeps its norm", () => {
  const x = [0.3, -1.2, 2.5, 0.7, -0.4, 1.1];
  assertClose(core.rope(x, 0), x, 1e-12, "pos0");
  const norm = (v) => Math.hypot(...v);
  for (const pos of [1, 5, 17, 100]) {
    assertClose([norm(core.rope(x, pos))], [norm(x)], 1e-9, `norm at pos ${pos}`);
  }
});

test("RoPE: the rotated dot product depends only on the position offset m - n", () => {
  const q = [1, 0.5, -1, 2];
  const k = [0.3, 1, 2, -0.7];
  const base = core.ropeScore(q, k, 5, 2);
  for (const [m, n] of [[9, 6], [105, 102], [3, 0]]) {
    assertClose([core.ropeScore(q, k, m, n)], [base], 1e-9, `m=${m} n=${n}`);
  }
  assert.notEqual(core.ropeScore(q, k, 6, 2).toFixed(9), base.toFixed(9), "offset 4 must differ from offset 3");
});

test("SwiGLU: the gate is silu of the first matrix's product, and the output is (silu(xWg) * xWu) Wd", () => {
  const x = [1, 2];
  const Wg = [[1, 0, -1], [0.5, 1, 0]];
  const Wu = [[0, 1, 2], [1, -1, 0.5]];
  const Wd = [[1, 0], [0, 1], [1, 1]];
  const r = core.swiGLU(x, Wg, Wu, Wd);
  const g = [1 * 1 + 2 * 0.5, 1 * 0 + 2 * 1, 1 * -1 + 2 * 0];
  assertClose(r.g, g, TOL, "g");
  assertClose(r.gate, g.map((z) => z / (1 + Math.exp(-z))), TOL, "gate");
  assertClose(r.hidden, r.gate.map((v, i) => v * r.u[i]), TOL, "hidden");
  assertClose(r.output, [r.hidden[0] + r.hidden[2], r.hidden[1] + r.hidden[2]], TOL, "output");
});

test("silu(0) = 0 and silu(z) approaches z for large z", () => {
  assert.equal(core.silu(0), 0);
  assertClose([core.silu(40) / 40], [1], 1e-9, "large z");
});

test("predictAR: each distribution sums to 1 and is sorted best first", () => {
  const model = core.trainBigram();
  for (const left of ["<s>", "the", "cat", "fish", "zebra", "."]) {
    const d = core.predictAR(model, left);
    assertClose([sum(d.map((x) => x.p))], [1], 1e-12, `sum for ${left}`);
    for (let i = 1; i < d.length; i++) assert.ok(d[i - 1].p >= d[i].p, `sorted for ${left}`);
  }
});

test("predictMLM: sums to 1, and with no right context equals predictAR to float precision", () => {
  const model = core.trainBigram();
  for (const [left, right] of [["the", "cat"], ["bank", "rate"], ["sat", "zebra"]]) {
    assertClose([sum(core.predictMLM(model, left, right).map((x) => x.p))], [1], 1e-12, `sum ${left} ${right}`);
  }
  // The header says "exactly"; the renormalisation by sum(s) leaves a ~1e-16 rounding gap, so compare at 1e-12.
  const ar = core.predictAR(model, "the");
  const mlm = core.predictMLM(model, "the", null);
  assert.deepEqual(mlm.map((x) => x.word), ar.map((x) => x.word));
  assertClose(mlm.map((x) => x.p), ar.map((x) => x.p), 1e-12, "mask-last p");
});

test("maskDemo: a truth word outside the toy vocabulary gives NaN probability and loss", () => {
  const r = core.maskDemo(core.trainBigram(), ["the", "dragon", "sat"], 1);
  assert.ok(Number.isNaN(r.pAR));
  assert.ok(Number.isNaN(r.lossMLM));
});

test("contextRow: MLM sees n - 1 positions, AR sees exactly the t positions before the target", () => {
  for (let n = 1; n <= 6; n++) {
    for (let t = 0; t < n; t++) {
      assert.equal(core.contextRow(n, t, "mlm").filter(Boolean).length, n - 1);
      assert.equal(core.contextRow(n, t, "ar").filter(Boolean).length, t);
    }
  }
});

test("promptLogits: class probabilities sum to 1 for every demo and cot setting", () => {
  for (const cot of [false, true]) {
    for (const demos of [[], [0], [0, 2, 2], [1, 1, 2, 0]]) {
      const r = core.promptLogits("It works, but the case arrived broken.", { demos, cot });
      assertClose([sum(r.probs)], [1], 1e-12, `probs ${demos} ${cot}`);
    }
  }
});

test("famForward: GPT and LLaMA attention weights are causal (no weight on future tokens)", () => {
  const tokens = ["the", "cat", "sat", "on", "the", "mat"];
  for (const kind of ["gpt", "llama"]) {
    const w = core.famForward(kind, tokens).att.weights;
    for (let i = 0; i < tokens.length; i++) {
      for (let j = i + 1; j < tokens.length; j++) assert.equal(w[i][j], 0, `${kind} weight ${i},${j}`);
      assertClose([sum(w[i])], [1], 1e-12, `${kind} row ${i} sums`);
    }
  }
});

test("famForward and trainBigram are deterministic: two calls give the same numbers", () => {
  const tokens = ["the", "dog", "sat", "on", "the", "mat"];
  for (const kind of ["bert", "gpt", "t5", "llama"]) {
    assert.deepEqual(core.famForward(kind, tokens).probs, core.famForward(kind, tokens).probs, kind);
  }
  assert.deepEqual(core.trainBigram(), core.trainBigram());
});

test("buildPrompt: the query is the last review and the label cue matches cot", () => {
  const plain = core.buildPrompt("A tram passed the station.", { demos: [0] });
  assert.ok(plain.endsWith("Label:"));
  const cot = core.buildPrompt("A tram passed the station.", { demos: [], cot: true });
  assert.ok(cot.endsWith("Think step by step, then give the label."));
});
