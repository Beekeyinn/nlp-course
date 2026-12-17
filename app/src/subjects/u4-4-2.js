// 4.4.2 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core.
import { visibilityGrid, visiblePairs } from "../../../js/core/attention.js";
import { maskRecipe, maskedNll, nll, spanCorrupt } from "../../../js/core/foundation.js";
import { c442 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: unequal source and target lengths, not the worked example.
const ALT = { nSrc: 3, nTgt: 5 };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c442(ex);
  const { n, nSrc, nTgt } = ex.pairs;

  // Counts for the alternative input, with the three common slips.
  const enc = visiblePairs(ALT.nSrc, "full");
  const dec = visiblePairs(ALT.nTgt, "causal");
  const cross = ALT.nSrc * ALT.nTgt;
  const decFull = visiblePairs(ALT.nTgt, "full"); // decoder with no causal mask
  const decNoDiag = dec - ALT.nTgt; // triangle without the diagonal

  // Mask grids as 1 (can read) and 0 (blocked), for the See-it stacks. Cross grid: every target token reads every source token.
  const mask = (g) => g.map((r) => r.map((x) => (x === null ? 0 : 1)));
  const grids = {
    fullMask: mask(c.fullGrid),
    causalMask: mask(c.causalGrid),
    srcMask: mask(visibilityGrid(nSrc, "full")),
    tgtMask: mask(visibilityGrid(nTgt, "causal")),
    crossMask: Array.from({ length: nTgt }, () => Array.from({ length: nSrc }, () => 1)),
  };

  // Pretraining objectives on one ten-token sentence: BERT recipe, T5 span corruption, next-token loss.
  const ob = ex.objectives;
  const recipe = maskRecipe(ob.recipeTokens, ob.share, ob.split);
  const span = spanCorrupt(ob.words, ob.spans);
  const spanLens = ob.spans.map(([a, b]) => b - a);
  const spanCut = spanLens.reduce((a, b) => a + b, 0);
  const loss = maskedNll(ob.nextProbs);
  const mlmInput = ob.words.map((w, i) => (ob.maskedAt.includes(i) ? "[MASK]" : w));

  const raw = {
    ...grids,
    n,
    nSrc,
    nTgt,
    nPlus1: n + 1,
    fullPairs: c.fullPairs,
    causalPairs: c.causalPairs,
    blockedPairs: c.blockedPairs,
    crossPairs: c.crossPairs,
    allPairs: c.allPairs,
    // Encoder and decoder terms of allPairs, split so the sum can be shown (equal to fullPairs, causalPairs here).
    encPairs: visiblePairs(nSrc, "full"),
    decPairs: visiblePairs(nTgt, "causal"),
    // Visible cells per row of the causal grid.
    causalRows: c.causalGrid.map((r) => r.filter((x) => x !== null).length),
    // Exam checker keys: one answer per part, in the order the part asks.
    causalVisibleBlocked: [c.causalPairs, c.blockedPairs],
    layerPairs: [c.fullPairs, c.causalPairs, c.crossPairs, c.allPairs],
    // Masked language modelling: share and split as whole percents, the counts, and the exam key.
    mlmN: ob.recipeTokens,
    mlmShare: ob.share,
    mlmPct: Math.round(ob.share * 100),
    mlmSplit: ob.split.map((x) => Math.round(x * 100)),
    mlmChosen: recipe.chosen,
    mlmMask: recipe.mask,
    mlmRandom: recipe.random,
    mlmKeep: recipe.keep,
    mlmRecipe: [recipe.chosen, recipe.mask, recipe.random, recipe.keep],
    mlmAt: ob.maskedAt,
    // Span corruption: sizes of the corrupted input and the target.
    spans: ob.spans,
    spanTokens: ob.words.length,
    spanLens,
    spanCount: ob.spans.length,
    spanCut,
    spanInputLen: span.input.length,
    spanTargetLen: span.target.length,
    spanSizes: [span.input.length, span.target.length],
    // Causal language modelling: next-token probabilities, their -ln, the sum and the mean.
    nextProbs: ob.nextProbs,
    nextNll: ob.nextProbs.map(nll),
    clmCount: loss.count,
    clmSum: loss.sum,
    // The four-decimal terms as printed, added: 2.3025, where the exact sum prints 2.3026.
    clmRoundedSum: ob.nextProbs.map(nll).reduce((a, v) => a + Math.round(v * 1e4) / 1e4, 0),
    clmMean: loss.mean,
    clmLoss: [loss.sum, loss.mean],
    // Compute-question explanations.
    alt: {
      enc,
      dec,
      cross,
      total: enc + dec + cross,
      decFull,
      decNoDiag,
      noCross: enc + dec,
    },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    encDec: enc + dec,
    noDiagonal: enc + decNoDiag + cross,
    right: enc + dec + cross,
    fullDecoder: enc + decFull + cross,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  // Sentences are strings, so they live under f beside the display numbers.
  const f = {
    ...fmtTree(raw),
    words: ob.words,
    mlmInput: mlmInput.join(" "),
    mlmTarget: ob.maskedAt.map((i) => ob.words[i]).join(", "),
    clmInput: ob.words.join(" "),
    clmTarget: ob.words.slice(1).join(", "),
    spanInput: span.input.join(" "),
    spanTarget: span.target.join(" "),
  };

  return { values: { ...raw, f }, compute: { input: { ...ALT }, options, optionKeys, labels: { nSrc: "source tokens", nTgt: "target tokens" } } };
}
