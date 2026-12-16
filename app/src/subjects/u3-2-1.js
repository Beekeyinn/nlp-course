// 3.2.1 binding: bind(subject) -> raw values, values.f 4-dp strings, values.c thousands strings, compute data.
// Recomputes from subject.data with js/core/lstm.js: u3/calc.js imports all nine text files, so it stays out.
import { ffnWindowParams } from "../../../js/core/ffn.js";
import { rnnForward, rnnParams, scalarRnn, sigmoid } from "../../../js/core/lstm.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
/** Scalar RNN run: one row per step with plain numbers (core rows hold 1-vectors). Intuition figure shares it. */
export function rnnRun(p, xs, h0) {
  return rnnForward(
    scalarRnn(p),
    xs.map((x) => [x]),
    [h0],
  ).map((s) => ({ x: s.x[0], hPrev: s.hPrev[0], a: s.a[0], h: s.h[0], slope: s.slope[0] }));
}

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { whh: 0.5, wxh: 2, b: 0.1, hPrev: 0.4, x: 0.3 };
// Old Check question: nn.RNN-style count for a small layer.
const SMALL = { nx: 3, nh: 4 };
// A value tanh can never give: the "impossible hidden state" question.
const IMPOSSIBLE = 1.3;

export function bind(subject) {
  const { rnn, memory, count, window: win } = subject.data;
  const { nx, nh, wide } = count;
  const { whh, wxh, b } = rnn.p;
  const run = rnnRun(rnn.p, rnn.xs, rnn.h0);
  const mem = rnnRun(memory.p, memory.xs, memory.h0);

  const altStep = rnnRun({ whh: ALT.whh, wxh: ALT.wxh, b: ALT.b }, [ALT.x], ALT.hPrev)[0];
  const altNoBias = Math.tanh(altStep.a - ALT.b);

  // Window network, same hidden size and word size: smallest window with more parameters than the RNN.
  const winParams = win.sizes.map((w) => ffnWindowParams(nh, nx, w));
  const rnnCount = rnnParams(nh, nx, 1);
  let cross = 1;
  while (ffnWindowParams(nh, nx, cross) <= rnnCount) cross += 1;

  const raw = {
    whh,
    wxh,
    b,
    h0: rnn.h0,
    xs: rnn.xs,
    // Worked run, one entry per step.
    a: run.map((s) => s.a),
    h: run.map((s) => s.h),
    slope: run.map((s) => s.slope),
    fromX: run.map((s) => wxh * s.x), // input term of the sum
    fromH: run.map((s) => whh * s.hPrev), // memory term of the sum
    // Memory example (weights 1, 1, 0; inputs 1, 0, 0): old Check question and the exam.
    memory: { whh: memory.p.whh, wxh: memory.p.wxh, b: memory.p.b, xs: memory.xs },
    memA: mem.map((s) => s.a),
    memH: mem.map((s) => s.h),
    memNoTanh: mem[1].a,
    memSigmoid: sigmoid(mem[1].a),
    zeroState: 0,
    // Exam checker keys.
    h1: mem[0].h,
    h2h3: [mem[1].h, mem[2].h],
    impossible: IMPOSSIBLE,
    // Window network against the RNN (exam item 3 and the comparison table).
    window: { sizes: win.sizes, inputs: win.sizes.map((w) => w * nx), params: winParams, perWord: nh * nx, ratio: (rnnCount - nh) / (nh * nx), cross, crossParams: ffnWindowParams(nh, nx, cross) },
    windowParams: winParams,
    windowCross: cross,
    // Parameter counts.
    nx,
    nh,
    wide,
    paramsWhh: nh * nh,
    paramsWxh: nh * nx,
    paramsBias: nh,
    paramsOne: rnnParams(nh, nx, 1),
    paramsTorch: rnnParams(nh, nx, 2),
    wideWhh: wide * wide,
    wideWxh: wide * nx,
    paramsWide: rnnParams(wide, nx, 1),
    small: {
      nx: SMALL.nx,
      nh: SMALL.nh,
      params: rnnParams(SMALL.nh, SMALL.nx, 1),
      torch: rnnParams(SMALL.nh, SMALL.nx, 2),
      weightsOnly: rnnParams(SMALL.nh, SMALL.nx, 0),
      recurrent: SMALL.nh * SMALL.nh,
      inputWeights: SMALL.nh * SMALL.nx,
    },
    // Compute-question explanations.
    alt: { a: altStep.a, right: altStep.h, noBias: altNoBias, sigmoid: sigmoid(altStep.a), noTanh: altStep.a },
  };

  // Counts print with thousands separators (4,096 and up); raw numbers stay at top level.
  const c = Object.fromEntries(
    ["paramsWhh", "paramsWxh", "paramsBias", "paramsOne", "paramsTorch", "wideWhh", "wideWxh", "paramsWide"].map((k) => [k, raw[k].toLocaleString("en-US")]),
  );
  c.window = { params: winParams.map((n) => n.toLocaleString("en-US")), crossParams: raw.window.crossParams.toLocaleString("en-US") };

  // Right value plus three real mistakes (skip tanh, sigmoid, bias left out), ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    noBias: raw.alt.noBias,
    sigmoid: raw.alt.sigmoid,
    right: raw.alt.right,
    noTanh: raw.alt.noTanh,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c }, compute: { input: { ...ALT }, options, optionKeys, labels: { whh: "recurrent weight", wxh: "input weight", b: "bias", hPrev: "old memory", x: "new input" } } };
}
