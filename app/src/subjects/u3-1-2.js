// 3.1.2 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core; formulas mirror js/units/u3/calc.js (ffnFacts), which bind modules must not import.
import { matmul, softmax } from "../../../js/core/attention.js";
import { ffnBackward, ffnForward, ffnStep } from "../../../js/core/ffn.js";
import { matVec, sigmoid, tanhPrime, vecAdd } from "../../../js/core/lstm.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> strings, same shape. fill() prints numbers raw, so display needs this. Integers print plain.
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);

// Compute-question input: not the worked example. Sum without bias is exactly 0, with bias 0.5.
const ALT = { x: [2, -1], w: [0.5, 1], b: 0.5 };
// Cross-entropy question: probability the model gives the correct class.
const CE_P = 0.25;

export function bind(subject) {
  const D = subject.data;
  const { x: nx, w: nw, b: nb } = D.neuron;
  const nz = dot(nw, nx) + nb;

  const { x, W1, b1, W2, b2, label } = D.ffn;
  const pre1 = matVec(W1, x);
  const a1 = vecAdd(pre1, b1);
  const h1 = a1.map(Math.tanh);
  const zOut = vecAdd(matVec(W2, h1), b2)[0];
  const y = sigmoid(zOut);
  // Label 1 = the output unit is the correct class; otherwise the correct class has 1 - y.
  const loss = -Math.log(label === 1 ? y : 1 - y);

  // Backward pass on the same net: one gradient step of size eta, then a second forward pass.
  const P = { W1, b1, W2, b2 };
  const g = ffnBackward(P, x, label);
  const stepped = ffnStep(P, g, D.ffn.eta);
  const after = ffnForward(stepped, x);
  const back = {
    d2: g.d2,
    gW2: g.gW2[0],
    gb2: g.gb2[0],
    dh: g.dh,
    slope: g.slope,
    d1: g.d1,
    gW1: g.gW1,
    gb1: g.gb1,
    next: { W2: stepped.W2[0], b2: stepped.b2[0], W1: stepped.W1, b1: stepped.b1 },
    yAfter: after.y,
    lossAfter: -Math.log(label === 1 ? after.y : 1 - after.y),
  };

  // Train: repeat the step. Every array is indexed by updates applied (0 = start): the See it plot and the network's later steps.
  // ponytail: the last pass also steps once, unused; cheaper than a special case.
  const train = { steps: D.train.steps, losses: [], ys: [], a1: [], h1: [], zOut: [], d2: [], d1: [], b1: [], b2: [], W1: [], W2: [] };
  let Q = P;
  for (let i = 0; i <= D.train.steps + 1; i += 1) {
    const gi = ffnBackward(Q, x, label);
    train.losses.push(gi.loss);
    train.ys.push(gi.y);
    train.a1.push(gi.a1);
    train.h1.push(gi.h);
    train.zOut.push(gi.z);
    train.d2.push(gi.d2);
    train.d1.push(gi.d1);
    train.b1.push(Q.b1);
    train.b2.push(Q.b2[0]);
    train.W1.push(Q.W1);
    train.W2.push(Q.W2[0]);
    Q = ffnStep(Q, gi, D.ffn.eta);
  }

  const C = D.collapse;
  const folded = matVec(C.W1, C.x);
  const combined = matmul(C.W2, C.W1);

  const probs = softmax(D.softmax.logits);
  const probLoss = probs.map((p) => -Math.log(p));

  const altDot = dot(ALT.w, ALT.x);
  const altZ = altDot + ALT.b;
  const alt = {
    dot: altDot,
    z: altZ,
    tanh: Math.tanh(altZ),
    noBias: Math.tanh(altDot), // forgot the bias
    sigmoid: sigmoid(altZ), // wrong activation
  };

  const raw = {
    nx,
    nw,
    nb,
    nz,
    nTanh: Math.tanh(nz),
    nSig: sigmoid(nz),
    x,
    W1,
    b1,
    W2,
    b2,
    label,
    eta: D.ffn.eta,
    back,
    train,
    // Exam checker keys, in the order each part asks.
    backOut: [g.d2, ...g.gW2[0], g.gb2[0]],
    backHidden: g.d1,
    backW1: g.gW1.flat(),
    nIn: x.length,
    nHidden: W1.length,
    nOut: W2.length,
    layerParams: W1.flat().length + b1.length,
    pre1,
    a1,
    h1,
    zOut,
    negZ: -zOut,
    expNegZ: Math.exp(-zOut),
    y,
    loss,
    cx: C.x,
    combined,
    twoLayers: matVec(C.W2, folded)[0],
    oneLayer: matVec(combined, C.x)[0],
    withTanh: matVec(C.W2, folded.map(Math.tanh))[0],
    logits: D.softmax.logits,
    probs,
    lossClass1: probLoss[0],
    lossClass3: probLoss[2],
    sigSlope: sigmoid(0) * (1 - sigmoid(0)),
    tanhSlope: tanhPrime(Math.tanh(0)),
    alt,
    ce: { p: CE_P, loss: -Math.log(CE_P), oneMinus: 1 - CE_P, log10: -Math.log10(CE_P) },
  };

  // Right value plus three common slips, ordered like the text's options and why (ascending here); each key keeps its own why.
  // Ascending order here is [noBias, tanh, z, sigmoid]: the text's options and why entries follow it.
  const keyed = {
    noBias: alt.noBias,
    tanh: alt.tanh,
    z: alt.z,
    sigmoid: alt.sigmoid,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw) }, compute: { input: { x: ALT.x, w: ALT.w, b: ALT.b }, options, optionKeys, labels: { x: "inputs", w: "weights", b: "bias" } } };
}
