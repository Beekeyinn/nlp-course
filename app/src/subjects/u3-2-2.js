// 3.2.2 binding: bind(subject) -> raw values, values.f 4-dp strings, compute data.
// Recomputes from subject.data with the core; never imports calc.js (it pulls in all nine u3 text files).
import { cumProd, rnnBptt, scalarRnn, tanhPrime } from "../../../js/core/lstm.js";
import { rnnSeqBptt } from "../../../js/core/rnn-seq.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: a last state and a target, not the worked example.
const ALT = { h: 0.5, y: 0.2 };

// One scalar BPTT run; +0 turns the -0 of an h0 = 0 term into 0.
function run(p, c) {
  const r = rnnBptt(scalarRnn(p), c.xs.map((x) => [x]), [c.h0], [c.y]);
  const steps = r.steps.map((st) => ({ h: st.h[0], slope: st.slope[0] }));
  return {
    loss: r.loss,
    h: steps.map((s) => s.h),
    slopes: steps.map((s) => s.slope),
    dh: r.dh.map((v) => v[0] + 0), // dL/dh_t for t = 0..T
    delta: r.da.slice(1).map((v) => v[0] + 0), // delta_t for t = 1..T (da[0] is null)
    terms: r.terms.map((m) => m[0][0] + 0), // terms[k-1] = delta_k h_(k-1)
    gW: r.gWhh[0][0] + 0,
    gWxh: r.gWxh[0][0] + 0,
    gb: r.gb[0] + 0,
  };
}

// Same scalar net with a loss at every step. Arrays hold steps 1..T (index 0 = step 1); +0 turns -0 into 0.
function runSeq(p, c) {
  const r = rnnSeqBptt(scalarRnn(p), c.xs.map((x) => [x]), [c.h0], c.ys.map((y) => [y]));
  const one = (v) => v[0] + 0;
  return {
    ys: c.ys,
    h: r.steps.map((s) => s.h[0]),
    losses: r.losses,
    loss: r.loss,
    own: r.own.slice(1).map(one),
    dh: r.dh.slice(1).map(one), // gradient at h_t, own error plus the error sent back
    da: r.da.slice(1).map(one),
    back: r.da.slice(1).map((_, k, a) => (k < a.length - 1 ? p.whh * one(r.da[k + 2]) : 0)), // error returned from the next step
    gWhh: r.gWhh[0][0] + 0,
    gWxh: r.gWxh[0][0] + 0,
    gb: r.gb[0] + 0,
  };
}

export function bind(subject) {
  const { rnn, exam, truncated, seq, examSeq } = subject.data;
  const m = run(rnn.p, rnn);
  const e = run(exam.p, exam);
  const sq = runSeq(rnn.p, { ...rnn, ys: seq.ys });
  const es = runSeq(examSeq.p, examSeq);

  // All three parameters step together; the loss is read back from a second run.
  const all = {
    whh: rnn.p.whh - rnn.eta * m.gW,
    wxh: rnn.p.wxh - rnn.eta * m.gWxh,
    b: rnn.p.b - rnn.eta * m.gb,
  };
  all.lossAfter = run(all, rnn).loss;

  // Update only w_hh so the printed loss matches the text (it moves w_hh alone).
  const after = (gW) => {
    const next = rnn.p.whh - rnn.eta * gW;
    return { gW, next, lossAfter: run({ ...rnn.p, whh: next }, rnn).loss };
  };
  const allSteps = after(m.gW);
  const onlyLast = after(m.terms.at(-1));

  const factors = m.slopes.map((s) => rnn.p.whh * s);

  const err = ALT.h - ALT.y;
  const slope = tanhPrime(ALT.h);
  const delta = err * slope;

  const raw = {
    p: rnn.p,
    xs: rnn.xs,
    h0: rnn.h0,
    y: rnn.y,
    eta: rnn.eta,
    h: m.h,
    slopes: m.slopes,
    loss: m.loss,
    dh: m.dh,
    delta: m.delta,
    terms: m.terms,
    // Weight gradient as the backward sweep adds it: step 3 first, then 2, then 1 (last entry = gW).
    running: [m.terms[2], m.terms[2] + m.terms[1], m.terms[2] + m.terms[1] + m.terms[0]],
    gW: m.gW,
    gWxh: m.gWxh,
    gb: m.gb,
    all,
    seq: sq,
    next: allSteps.next,
    lossAfter: allSteps.lossAfter,
    allSteps,
    onlyLast,
    factors,
    product: cumProd(factors).at(-1),
    truncSteps: truncated.steps,
    truncSegment: truncated.segment,
    truncSegments: truncated.steps / truncated.segment,
    truncRest: truncated.steps - truncated.segment,
    // Exam item: w_hh = 1, two steps, target 0.
    examH: e.h,
    examLoss: e.loss,
    examGrad: e.gW,
    examNext: exam.p.whh - exam.eta * e.gW,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    examForward: [e.h, e.loss],
    examBackward: [e.dh[2], e.delta[1], e.dh[1], e.delta[0]],
    // Exam item 3: a loss at every step, w_hh = 1, two steps, targets 0.
    examSeq: { xs: examSeq.xs, h: es.h, losses: es.losses, loss: es.loss },
    examSeqLoss: [...es.losses, es.loss],
    examSeqBackward: [es.dh[1], es.da[1], es.dh[0], es.da[0]],
    examSeqInput: [es.gWxh, es.gb],
    // Compute-question explanations.
    alt: { err, slope, delta, oneMinusH: 1 - ALT.h, hSquared: ALT.h * ALT.h },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    errTimesHSquared: err * ALT.h * ALT.h,
    errTimesOneMinusH: err * (1 - ALT.h),
    delta: delta,
    err: err,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }) }, compute: { input: { ...ALT }, options, optionKeys, labels: { h: "last hidden state", y: "target" } } };
}
