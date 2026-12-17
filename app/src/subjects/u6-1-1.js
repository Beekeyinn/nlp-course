// 6.1.1 bind: raw numbers top level, 4-dp strings in values.f, display words in values.s. Every number from js/core.
// Temperature runs use tempSoftmax; cuts use topK/topP; entropy and loss come from generation.js.
import { tempSoftmax, topK, topP } from "../../../js/core/genai.js";
import { entropy, tokenLoss } from "../../../js/core/generation.js";
import { fmtTree } from "./fmt-tree.js";

const imax = (a) => a.indexOf(Math.max(...a));
// Logit style: 2 -> "2.0", 0.05 -> "0.05".
const one = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(+x.toFixed(4)));
const four = (x) => x.toFixed(4);
const list = (a, show) => `[${a.map(show).join(", ")}]`;

// One temperature run on a logit vector. exps and sum are the hand-calculation steps; probs come from tempSoftmax.
function run(z, T) {
  const scaled = z.map((x) => x / T);
  const exps = scaled.map(Math.exp);
  const sum = exps.reduce((a, b) => a + b, 0);
  // The sum a student gets by adding the exponentials as printed (4 dp); it can differ from the exact sum in the last digit.
  const handSum = exps.map((x) => Number(x.toFixed(4))).reduce((a, b) => a + b, 0);
  const probs = tempSoftmax(z, T);
  probs.forEach((p, i) => {
    if (Math.abs(p - exps[i] / sum) > 1e-9) throw new Error(`u6-1-1: hand softmax differs from tempSoftmax at T ${T}`);
  });
  const top = imax(probs);
  // The terms -p ln p behind the entropy, each shown at 4 dp.
  const entTerms = probs.map((p) => -p * Math.log(p));
  return { T, scaled, exps, sum, handSum, probs, top: probs[top], topIndex: top, entropy: entropy(probs), entTerms, loss: tokenLoss(probs[top]) };
}

const strings = (r) => ({ T: String(r.T), scaled: list(r.scaled, one), exps: list(r.exps, four), probs: list(r.probs, four) });

export function bind(subject) {
  const D = subject.data;
  const z = D.logits;
  const byT = D.temperatures.map((T) => run(z, T));
  const at = (T) => {
    const r = byT.find((x) => x.T === T);
    if (!r) throw new Error(`u6-1-1: no run at T ${T}`);
    return r;
  };
  const t05 = at(0.5);
  const t1 = at(1);
  const t2 = at(2);

  // Cuts on the T = 1 distribution.
  const kCut = topK(t1.probs, D.decode.k);
  const pCut = topP(t1.probs, D.decode.p);
  const kTop = imax(kCut.probs);

  // Training example: the next-token data of the Theory text.
  const nextProbs = D.nextToken.probs.map((x) => x[1]);
  const nextWords = D.nextToken.probs.map((x) => x[0]);
  const trueLoss = tokenLoss(nextProbs[0]);

  // Compute question: a fixed alternative input; each wrong option is a real slip.
  const A = D.examples.compute;
  const aZ = [A.z1, A.z2, A.z3];
  const aRight = tempSoftmax(aZ, A.T)[0];
  const alt = {
    right: aRight,
    noT: tempSoftmax(aZ, 1)[0],
    mult: tempSoftmax(aZ.map((x) => x * A.T), 1)[0],
    raw: A.z1 / aZ.reduce((a, b) => a + b, 0),
    scaled: aZ.map((x) => x / A.T),
  };

  const raw = {
    z,
    tokens: D.tokenNames,
    n: z.length,
    t05,
    t1,
    t2,
    k: D.decode.k,
    p: D.decode.p,
    kKeep: kCut.keep,
    kMass: kCut.mass,
    kProbs: kCut.probs,
    kDropped: z.length - kCut.keep.length,
    pKeep: pCut.keep,
    pMass: pCut.mass,
    pProbs: pCut.probs,
    pCount: pCut.keep.length,
    kTopProb: kCut.probs[kTop],
    maxEntropy: entropy(z.map(() => 1 / z.length)),
    next: { probs: nextProbs, sum: nextProbs.reduce((a, b) => a + b, 0), total: Math.round(nextProbs.reduce((a, b) => a + b, 0) * 100), trueProb: nextProbs[0], trueLoss, entropy: entropy(nextProbs) },
    alt,
    // Exam checker keys.
    top1: t1.top,
    top05: t05.top,
    // Intuition start.
    startT: 1,
  };

  const s = {
    z: list(z, one),
    ctx: D.nextToken.context,
    ctxCount: D.nextToken.context.split(/\s+/).length,
    ctxTokens: D.nextToken.context.split(/\s+/).join(" | "),
    t05: strings(t05),
    t1: strings(t1),
    t2: strings(t2),
    kProbs: list(kCut.probs.filter((_, i) => kCut.keep.includes(i)).sort((a, b) => b - a), four),
    kKeepNames: kCut.keep.map((i) => D.tokenNames[i]).join(" and "),
    kDropNames: D.tokenNames.filter((_, i) => !kCut.keep.includes(i)).join(", "),
    pKeepNames: pCut.keep.map((i) => D.tokenNames[i]).join(" and "),
    topName: D.tokenNames[t1.topIndex],
    nextWords: nextWords.join(", "),
    p: String(D.decode.p),
    trueWord: nextWords[0],
    altScaled: list(alt.scaled, one),
  };

  return {
    values: { ...raw, f: fmtTree(raw), s },
    compute: {
      input: { ...A },
      // Right answer second; then the T = 1 slip, the raw share and the multiplied slip. Option text order = this key order.
      options: [alt.mult, alt.right, alt.raw, alt.noT],
      optionKeys: ["mult", "right", "raw", "noT"],
      labels: { z1: "first logit", z2: "second logit", z3: "third logit", T: "temperature" },
    },
  };
}
