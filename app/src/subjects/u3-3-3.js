// 3.3.3 bind: raw numbers top level, values.f 4-dp strings, values.c thousands strings. Core only; no text file or u3 calc.js import.
import { concat, gruParams, gruStep, lstmParams, matVec, rnnParams, scalarGru } from "../../../js/core/lstm.js";
import { attentionParams } from "../../../js/core/lstm-variants.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> 4-dp strings, same shape; fill() prints raw numbers.
// 4,800 style, like the theory prose.
const group = (n) => n.toLocaleString("en-US");

// Figure start gate. Intuition text says "halfway": true only at one half.
const Z_START = 0.5;

// Compute input: not the worked step.
const ALT = { z: 0.25, oldState: 0.8, candidate: 0.4 };

// Same blend as gruStep h; for triples with no weights behind them.
const blend = (z, old, cand) => (1 - z) * old + z * cand;

export function bind(subject) {
  const { gru, count, gru2, compare: cmpIn } = subject.data;
  const { p, x, h: hPrev } = gru;
  const { nx, nh } = count;

  const P = scalarGru(p);
  const s = gruStep(P, [x], [hPrev]);
  const z = s.zg[0];
  const r = s.r[0];
  const rh = s.rhPrev[0];
  const cand = s.cand[0];
  const h = s.h[0];
  // Pre-activations via core matVec: the sums sigmoid and tanh saw.
  const zPre = matVec(P.Wz, s.z)[0];
  const rPre = matVec(P.Wr, s.z)[0];
  const candPre = matVec(P.W, concat(s.rhPrev, [x]))[0];

  // Second exam step: a negative old state, from the same core.
  const P2 = scalarGru(gru2.p);
  const s2 = gruStep(P2, [gru2.x], [gru2.h]);
  const g2 = {
    p: gru2.p,
    x: gru2.x,
    hPrev: gru2.h,
    zPre: matVec(P2.Wz, s2.z)[0],
    rPre: matVec(P2.Wr, s2.z)[0],
    z: s2.zg[0],
    r: s2.r[0],
    rh: s2.rhPrev[0],
    candPre: matVec(P2.W, concat(s2.rhPrev, [gru2.x]))[0],
    cand: s2.cand[0],
    h: s2.h[0],
    keep: 1 - s2.zg[0],
    keepPart: (1 - s2.zg[0]) * gru2.h,
    writePart: s2.zg[0] * s2.cand[0],
  };

  const block = nh * (nh + nx) + nh;
  const attn = attentionParams(cmpIn.d);
  const counts = { rnn: rnnParams(nh, nx, 1), gru: gruParams(nh, nx, 1), lstm: lstmParams(nh, nx, 1) };

  const cmp = { n: cmpIn.n, d: cmpIn.d, path: cmpIn.n - 1, rnn: rnnParams(nh, nx, 1), gru: gruParams(nh, nx, 1), lstm: lstmParams(nh, nx, 1), attn };

  // Compute question: right value + three real mistakes.
  const altKeep = 1 - ALT.z;
  const altRight = blend(ALT.z, ALT.oldState, ALT.candidate);
  const altSwapped = blend(altKeep, ALT.oldState, ALT.candidate); // z weights the old state instead of the candidate
  const altOldOnly = altKeep * ALT.oldState; // candidate term dropped
  const altUnweighted = altKeep * ALT.oldState + ALT.candidate; // candidate added without z

  const raw = {
    p,
    x,
    hPrev,
    nx,
    nh,
    zPre,
    rPre,
    z,
    r,
    rh,
    candPre,
    cand,
    h,
    keep: 1 - z,
    keepPart: (1 - z) * hPrev,
    writePart: z * cand,
    block,
    rnnCount: counts.rnn,
    gruCount: counts.gru,
    lstmCount: counts.lstm,
    // Intuition figure start.
    zStart: Z_START,
    startH: blend(Z_START, hPrev, cand),
    // Exam checker keys: answers in part order.
    zr: [z, r],
    g2,
    zr2: [g2.z, g2.r],
    cand2: g2.cand,
    h2: g2.h,
    compare: cmp,
    // Compute explanations.
    alt: { keep: altKeep, keepPart: altOldOnly, writePart: ALT.z * ALT.candidate, h: altRight, swapped: altSwapped, unweighted: altUnweighted },
  };

  // Ascending; text-file option order must match.
  const keyed = {
    altSwapped: altSwapped,
    altOldOnly: altOldOnly,
    altRight: altRight,
    altUnweighted: altUnweighted,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), c: { block: group(block), rnn: group(counts.rnn), gru: group(counts.gru), lstm: group(counts.lstm), attn: group(attn) }, cmp: fmtTree(cmp) },
    compute: { input: { ...ALT }, options, optionKeys, labels: { z: "update gate", oldState: "old state", candidate: "candidate" } },
  };
}
