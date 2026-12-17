// 2.4.3 binding: bind(subject) -> raw values, values.f 4-dp strings, values.c count strings, compute data.
// Reads subject.data; numbers from js/core/embeddings.js. Own helpers only.
import { scaleVec, sgnsCost, sgnsGrad, sgnsUpdate, sigmoid, softplus, unigramProbs } from "../../../js/core/embeddings.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape; integers stay plain. fill() prints numbers raw, so display needs this.
const thousands = (n) => n.toLocaleString("en-US");

// Exponent the theory teaches (same as the core default); explicit so the wrong powers below read clearly.
const POWER = 0.75;
const ROOT = 0.5; // distractor: square root instead of 3/4

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { e1: 1, e2: 2, u1: 0.5, u2: 0.5 };

export function bind(subject) {
  const d = subject.data;
  const { e, uPos, uNeg, lr } = d.update;
  const r = sgnsUpdate(e, uPos, [uNeg], lr);
  const after = sgnsGrad(r.e, r.uPos, r.uNegs);
  const g = r.probs.map((p, i) => p - r.labels[i]);
  const cost = sgnsCost(d.cost.V, d.cost.d, d.cost.k);
  const kPlus1 = d.cost.k + 1;
  const counts = d.samplerCounts;
  const powered = counts.map((x) => x ** POWER);

  // Compute question: one real pair, so the only score is e.u.
  const alt = sgnsGrad([ALT.e1, ALT.e2], [ALT.u1, ALT.u2], []);
  const altScore = alt.scores[0];
  const altProb = alt.probs[0];

  const raw = {
    e,
    uPos,
    uNeg,
    lr,
    scores: r.scores,
    probs: r.probs,
    terms: [softplus(-r.scores[0]), softplus(r.scores[1])], // -ln p+ and -ln(1 - p-)
    loss: r.loss,
    // Sum of the two loss terms as printed at four decimals: can differ from the exact loss in the last digit.
    lnPrinted0: -Math.log(Number(fmt(r.probs[0]))), // -ln of the printed probability: a hand reader's first term
    termsSum: Number(fmt(softplus(-r.scores[0]))) + Number(fmt(softplus(r.scores[1]))),
    g,
    gradParts: [scaleVec(uPos, g[0]), scaleVec(uNeg, g[1])],
    gE: r.gE,
    newE: r.e,
    newUPos: r.uPos,
    newUNeg: r.uNegs[0],
    newScores: after.scores,
    lossAfter: after.loss,
    cost: d.cost,
    kPlus1,
    kd: d.cost.k * d.cost.d, // mistake: forgot the real word
    kPlus1V: kPlus1 * d.cost.V, // mistake: V where d belongs
    fullSoftmax: cost.fullSoftmax,
    sgnsMults: cost.sgns,
    samplerCounts: counts,
    power: POWER,
    powered,
    poweredSum: powered.reduce((t, x) => t + x, 0),
    sampler: unigramProbs(counts, POWER),
    samplerRaw: unigramProbs(counts, 1),
    samplerRoot: unigramProbs(counts, ROOT),
    uniform: 1 / counts.length,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    scoresProbs: [r.scores, r.probs],
    updateAnswer: [r.gE, r.e],
    costAnswer: [cost.fullSoftmax, cost.sgns],
    samplerAnswer: unigramProbs(counts, POWER),
    // Compute-question explanations.
    alt: { score: altScore, prob: altProb, negProb: sigmoid(-altScore), loss: alt.loss },
  };

  // Counts of 10000 or more print with a thousands separator.
  const c = { V: thousands(d.cost.V), fullSoftmax: thousands(cost.fullSoftmax), kPlus1V: thousands(raw.kPlus1V) };

  // Ascending, so the position gives nothing away: [sigmoid(-s), loss, sigmoid(s), raw score].
  const options = [raw.alt.negProb, raw.alt.loss, altProb, altScore].sort((a, b) => a - b);

  // Scores print at 4 dp even when whole (1 -> 1.0000), like the probabilities beside them.
  const f = { ...fmtTree(raw), scores: raw.scores.map((x) => fmt(x)) };

  // Display string: first centre entry from the printed gradient entry, at five decimals (a tie at four).
  const s = { eTie: fmt(e[0] - lr * Number(fmt(r.gE[0])), 5) };

  return { values: { ...raw, f, c, s }, compute: { input: { ...ALT }, labels: { e1: "centre vector entry 1", e2: "centre vector entry 2", u1: "word vector entry 1", u2: "word vector entry 2" }, options } };
}
