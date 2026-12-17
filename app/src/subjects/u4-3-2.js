// 4.3.2 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core. tokens holds names (strings, not numbers). No -Infinity is bound: blocked scores stay out of values (triScaledFree is the unmasked scaled grid).
import { attention, causalMask, kvCache, scoresToWeights, softmaxParts, visiblePairs } from "../../../js/core/attention.js";
import { crossEntropy, perplexity } from "../../../js/core/ngram.js";
import { fmt } from "../../../js/ui/format.js";
import { c432 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: another sentence's second token, not the worked example.
const ALT = { scores: [4, 2, 6], dk: 4 };
const ALT_ROW = 1;

// Worked example and figures start on the middle token.
const ASK = 1;

// One matrix as text, entries as given: [[1, 0], [0, 1]].
const mat = (M) => `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`;

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c432(ex);
  const { tri, edit, count } = ex;
  const n = tri.Q.length;
  const dk = tri.Q[0].length;
  const free = attention(tri.Q, tri.K, tri.V);
  const hand = attention(tri.Q, tri.K, tri.V, { mask: causalMask(n), roundDigits: 4 });
  const kv = kvCache(count.cache, count.dk);
  // Visible part of the asked row: softmax over the open keys only.
  const parts = softmaxParts(c.triScaled[ASK].slice(0, ASK + 1));
  const sum = (v) => v.reduce((t, x) => t + x, 0);

  const altMask = causalMask(ALT.scores.length)[ALT_ROW];
  const altRight = scoresToWeights(ALT.scores, ALT.dk, { mask: altMask });
  const altNoMask = scoresToWeights(ALT.scores, ALT.dk);
  const altNoScale = scoresToWeights(ALT.scores, ALT.dk, { mask: altMask, scale: false });
  const altByDk = scoresToWeights(ALT.scores, ALT.dk, { mask: altMask, scale: false, temperature: ALT.dk });

  // O4 examples: a text scored token by token, and the KV cache step by step.
  const { lm, kv: kvIn } = ex;
  const lmNll = lm.probs.map((p) => crossEntropy([p], Math.E)); // one token: -ln p
  const lmTotal = lmNll.reduce((t, x) => t + x, 0);
  const lmProb = lm.probs.reduce((t, p) => t * p, 1);
  const lmMean = crossEntropy(lm.probs, Math.E);
  const lmPp = perplexity(lm.probs);
  const kvSteps = Array.from({ length: kvIn.steps }, (_, i) => kvCache(i + 1, kvIn.dk));
  const kvLast = kvSteps[kvSteps.length - 1];
  const kvTotalWith = kvSteps.reduce((t, k) => t + k.withCache, 0);
  const kvTotalWithout = kvSteps.reduce((t, k) => t + k.withoutCache, 0);

  const raw = {
    tokens: tri.tokens,
    n,
    askIndex: ASK,
    Q: tri.Q,
    K: tri.K,
    V: tri.V,
    dk,
    sqrtDk: Math.sqrt(dk),
    triScores: c.triScores,
    triScaledFree: free.scaled,
    triWeights: c.triWeights,
    triWeightsFree: free.weights,
    rowSums: c.triWeights.map(sum),
    row2Exps: parts.exps,
    row2ExpSum: parts.sum,
    triOutput: c.triOutput,
    triOutputHand: hand.output,
    triFreeOutput: c.triFreeOutput,
    editedCausalOutput: c.editedCausalOutput,
    editedFreeOutput: c.editedFreeOutput,
    editQ3: edit.Q[2],
    editV3: edit.V[2],
    // Pair counts: 3-token grid, 4-token theory grid, and the 5-token exam count.
    visible3: visiblePairs(n, "causal"),
    full3: visiblePairs(n, "full"),
    blocked3: visiblePairs(n, "full") - visiblePairs(n, "causal"),
    pairs4: c.pairs4,
    pairs4Full: c.pairs4Full,
    countN: count.n,
    pairsVisible: c.pairs5,
    pairsBlocked: c.blocked5,
    pairsFull: count.n * count.n,
    pairsOffDiagonal: count.n * (count.n - 1),
    // KV cache at the asked step.
    cacheStep: count.cache,
    cacheWith: kv.withCache,
    cacheWithout: kv.withoutCache,
    cachedFloats: kv.cachedFloats,
    // Alice example (two tokens, causal).
    aliceWeights: c.aliceMasked.weights,
    aliceOut: c.aliceMasked.output,
    aliceFreeOut: c.aliceFree.output,
    // Exam checker keys: one answer per part, in the order the part asks.
    rows23Weights: [c.triWeights[1].slice(0, 2), c.triWeights[2]],
    triOutputRow2: c.triOutput[1],
    pairsPair: [c.pairs5, c.blocked5],
    lm: { probs: lm.probs, prob: lmProb, nll: lmNll, total: lmTotal, mean: lmMean, pp: lmPp },
    lmProb,
    lmLosses: [...lmNll, lmTotal],
    lmMeanPp: [lmMean, lmPp],
    kv: { steps: kvIn.steps, dk: kvIn.dk, last: kvLast, perStep: kvSteps, totalWith: kvTotalWith, totalWithout: kvTotalWithout },
    kvLast: [kvLast.withCache, kvLast.withoutCache],
    kvTotals: [kvTotalWith, kvTotalWithout],
    kvFloats: kvLast.cachedFloats,
    // Compute-question explanations.
    alt: {
      sqrtDk: Math.sqrt(ALT.dk),
      scaled: altRight.scaled.slice(0, ALT_ROW + 1),
      right: altRight.weights[0],
      noMask: altNoMask.weights[0],
      byDk: altByDk.weights[0],
      noScale: altNoScale.weights[0],
    },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    noMask: raw.alt.noMask,
    byDk: raw.alt.byDk,
    right: raw.alt.right,
    noScale: raw.alt.noScale,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m: { lmProbs: `[${lm.probs.map((p) => fmt(p)).join(", ")}]`, Q: mat(tri.Q), V: mat(tri.V) } }, compute: { input: { scores: [...ALT.scores], dk: ALT.dk }, options, optionKeys, labels: { scores: "scores", dk: "key size" } } };
}
