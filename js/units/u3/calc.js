// Numbers every Unit 3 page quotes. Pure (js/core only, no DOM): Node and browser import it. Inputs come from the text files' data blocks.
import { matmul, softmax } from "../../core/attention.js";
import {
  cellPath, cumProd, forgetGate, gruParams, gruStep, hadamard, lstmParams, lstmScalarRun, matVec, rnnBptt, rnnForward, rnnParams, scalarGru, scalarRnn, sigmoid, stepsToFall, tanhPrime, vecAdd,
} from "../../core/lstm.js";
import { subject as s111 } from "./text/u3-1-1.js";
import { subject as s112 } from "./text/u3-1-2.js";
import { subject as s221 } from "./text/u3-2-1.js";
import { subject as s222 } from "./text/u3-2-2.js";
import { subject as s331 } from "./text/u3-3-1.js";
import { subject as s332 } from "./text/u3-3-2.js";
import { subject as s333 } from "./text/u3-3-3.js";
import { subject as s341 } from "./text/u3-4-1.js";
import { subject as s342 } from "./text/u3-4-2.js";

const col = (xs) => xs.map((x) => [x]);
const nll = (p) => -Math.log(p);

// ---- 3.1.1 ----
export function dlFacts() {
  const { logits } = s111.data.softmax;
  return { logits, probs: softmax(logits), vocab: s111.data.vocab };
}

// ---- 3.1.2 ----
export function ffnFacts() {
  const D = s112.data;
  const { x, w, b } = D.neuron;
  const z = w.reduce((t, wi, i) => t + wi * x[i], 0) + b;
  const n = D.ffn;
  const pre1 = matVec(n.W1, n.x);
  const a1 = vecAdd(pre1, n.b1);
  const h1 = a1.map(Math.tanh);
  const z2 = vecAdd(matVec(n.W2, h1), n.b2);
  const y = z2.map(sigmoid);
  const cx = D.collapse.x;
  const combined = matmul(D.collapse.W2, D.collapse.W1);
  const sm = softmax(D.softmax.logits);
  return {
    neuron: { x, w, b, z, tanh: Math.tanh(z), sig: sigmoid(z) },
    ffn: { ...n, pre1, a1, h1, z2, y, loss: nll(n.label === 1 ? y[0] : 1 - y[0]) },
    collapse: {
      x: cx,
      two: matVec(D.collapse.W2, matVec(D.collapse.W1, cx)),
      one: matVec(combined, cx),
      combined,
      withTanh: matVec(D.collapse.W2, matVec(D.collapse.W1, cx).map(Math.tanh)), // tanh between the layers: no fold
    },
    sm: { logits: D.softmax.logits, probs: sm, loss: sm.map(nll) },
    slope: { sigmoid: sigmoid(0) * (1 - sigmoid(0)), tanh: tanhPrime(Math.tanh(0)) },
  };
}

// ---- 3.2.1 ----
const scalarRun = (c) => rnnForward(scalarRnn(c.p), col(c.xs), [c.h0]).map((st) => ({ t: st.t, x: st.x[0], hPrev: st.hPrev[0], a: st.a[0], h: st.h[0], slope: st.slope[0] }));

export function rnnFacts() {
  const D = s221.data;
  const { nx, nh, wide } = D.count;
  return {
    rnn: { ...D.rnn, steps: scalarRun(D.rnn) },
    memory: { ...D.memory, steps: scalarRun(D.memory) },
    count: { nx, nh, wideH: wide, whh: nh * nh, wxh: nh * nx, b: nh, slide: rnnParams(nh, nx, 1), torch: rnnParams(nh, nx, 2), wide: rnnParams(wide, nx, 1) },
  };
}

// ---- 3.2.2 ----
const bptt = (p, c) => rnnBptt(scalarRnn(p), col(c.xs), [c.h0], [c.y]);

function bpttOf(c) {
  const r = bptt(c.p, c);
  const steps = r.steps.map((st) => ({ t: st.t, x: st.x[0], hPrev: st.hPrev[0], a: st.a[0], h: st.h[0], slope: st.slope[0] }));
  const gW = r.gWhh[0][0];
  const next = { whh: c.p.whh - c.eta * gW, wxh: c.p.wxh - c.eta * r.gWxh[0][0], b: c.p.b - c.eta * r.gb[0] };
  return {
    ...c,
    steps,
    loss: r.loss,
    dh: r.dh.map((v) => v[0]), // dL/dh_t, t = 0..T
    da: r.da.map((v) => (v ? v[0] : null)), // delta_t, t = 1..T (index 0 null)
    terms: r.terms.map((m) => m[0][0]), // terms[k-1]: effect of time k on dL/dW_hh
    gW,
    next,
    lossAfter: bptt(next, c).loss,
    factors: steps.map((st) => c.p.whh * st.slope),
  };
}

export function bpttFacts() {
  const D = s222.data;
  const main = bpttOf(D.rnn);
  return { main, exam: bpttOf(D.exam), product: main.factors.reduce((a, f) => a * f, 1), truncated: { ...D.truncated, segments: D.truncated.steps / D.truncated.segment } };
}

// ---- 3.3.1 ----
export function vanishFacts() {
  const D = s331.data;
  const { r, steps, threshold, explode, explodeSteps } = D.factors;
  const pow = (f, n) => cumProd(Array(n).fill(f)).at(-1);
  const slopes = D.rnnExam.hs.map(tanhPrime);
  const factors = slopes.map((sl) => D.rnnExam.whh * sl);
  const rnnF = D.path.ws.map((w, j) => w * D.path.slopes[j]);
  const g = D.gates;
  return {
    r,
    pow: Object.fromEntries(steps.map((n) => [n, pow(r, n)])),
    threshold,
    firstBelow: Math.ceil(stepsToFall(r, threshold)),
    atNine: r ** 9,
    explode: { f: explode, n: explodeSteps, value: pow(explode, explodeSteps) },
    exam: { whh: D.rnnExam.whh, hs: D.rnnExam.hs, slopes, factors, running: cumProd(factors) },
    path: { fs: D.path.fs, rnnF, lstm: cellPath(D.path.fs, 0, D.path.fs.length), rnn: cumProd(rnnF).at(-1), ws: D.path.ws, slopes: D.path.slopes },
    gates: { f1: g.f1, f2: g.f2, rnn: g.rnn, steps: g.steps, longSteps: g.longSteps, f1Short: pow(g.f1, g.steps), f2Long: pow(g.f2, g.longSteps), rnnShort: pow(g.rnn, g.steps) },
    curve: (f, n) => cumProd(Array(n).fill(f)),
  };
}

// ---- 3.3.2 ----
export function lstmFacts() {
  const D = s332.data;
  const run = (c, xs = c.xs) => lstmScalarRun(c.p, xs, c.h0 ?? 0, c.c0 ?? 0);
  const one = lstmScalarRun(D.step.p, [D.step.x], D.step.h, D.step.c)[0];
  const s27 = D.slide27;
  const fg = forgetGate(s27.Wf, s27.bf, s27.h, s27.x);
  const { fs, ws, slopes, longF, longSteps, rnnF } = D.path;
  const rnnFactors = ws.map((w, j) => w * slopes[j]);
  const { nx, nh } = D.count;
  const pow = (f, n) => cumProd(Array(n).fill(f)).at(-1);
  return {
    p: D.step.p,
    one,
    two: run(D.two),
    ex2: run(D.examTwo),
    slide27: { ...s27, z: fg.z, pre: fg.pre, f: fg.f, fc: hadamard(fg.f, s27.c), statedFc: hadamard(s27.statedF, s27.c) },
    swapped: sigmoid(D.step.p.fh * D.step.x + D.step.p.fx * D.step.h + D.step.p.fb), // stack order reversed
    path: { fs, rnnFactors, lstm: cellPath(fs, 0, fs.length), rnn: cumProd(rnnFactors).at(-1), longF, longSteps, rnnF, longLstm: pow(longF, longSteps), longRnn: pow(rnnF, longSteps), curveL: cumProd(Array(longSteps).fill(longF)), curveR: cumProd(Array(longSteps).fill(rnnF)) },
    count: { nx, nh, block: nh * (nh + nx) + nh, lstm: lstmParams(nh, nx, 1), lstm2: lstmParams(nh, nx, 2), rnn: rnnParams(nh, nx, 1) },
  };
}

// ---- 3.3.3 ----
export function gruFacts() {
  const D = s333.data;
  const r = gruStep(scalarGru(D.gru.p), [D.gru.x], [D.gru.h]);
  const { nx, nh } = D.count;
  return {
    p: D.gru.p,
    x: D.gru.x,
    hPrev: D.gru.h,
    z: r.zg[0],
    r: r.r[0],
    rh: r.rhPrev[0],
    cand: r.cand[0],
    h: r.h[0],
    count: { nx, nh, block: nh * (nh + nx) + nh, rnn: rnnParams(nh, nx, 1), gru: gruParams(nh, nx, 1), lstm: lstmParams(nh, nx, 1) },
  };
}

// ---- 3.4.1 ----
export function seqFacts() {
  const D = s341.data;
  const lm = D.lm.probs.reduce((a, p) => a * p, 1);
  const losses = D.ce.probs.map(nll);
  const sum = losses.reduce((a, v) => a + v, 0);
  const prod = D.ce.probs.reduce((a, p) => a * p, 1);
  return { lm: { probs: D.lm.probs, product: lm }, ce: { probs: D.ce.probs, losses, sum, mean: sum / losses.length, product: prod, nllProduct: nll(prod) }, teacher: D.teacher };
}

// ---- 3.4.2 ----
export function encdecFacts() {
  const D = s342.data;
  const enc = lstmScalarRun(D.encoder.p, D.encoder.xs, D.encoder.h0, D.encoder.c0);
  const ctx = { h: enc.at(-1).h, c: enc.at(-1).c };
  const dec = lstmScalarRun(D.encoder.p, D.decoder.xs, ctx.h, ctx.c);
  const { nh, shortInput, longInput } = D.context;
  return { p: D.encoder.p, xs: D.encoder.xs, enc, ctx, dec, decXs: D.decoder.xs, context: { nh, size: 2 * nh, shortInput, longInput } };
}
