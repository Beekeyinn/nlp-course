// 5.1.2 bind: raw numbers top level, 4-dp strings in values.f, all numbers from js/core.
// values.s = display words from data.tokens (strings, tests skip). values.facts = data.facts passthrough, cite never printed.
import { visiblePairs } from "../../../js/core/attention.js";
import { maskRecipe, nll } from "../../../js/core/foundation.js";
import { LM_CORPUS, maskDemo, trainBigram } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";

// Share -> whole percent. Round: float noise.
const pct = (x) => Math.round(x * 100);
// Hand policy: p to 4 dp first, loss = -ln of printed p, gap = difference of printed losses (same as 5.2.2).
const r4 = (x) => Number(x.toFixed(4));
const hand = (d) => {
  const [pMLM, pAR] = [r4(d.pMLM), r4(d.pAR)];
  const [lossMLM, lossAR] = [nll(pMLM), nll(pAR)];
  return { pMLM, pAR, lossMLM, lossAR, lossGap: r4(lossAR) - r4(lossMLM) };
};
// "." unreadable as label.
const said = (w) => (w === "." ? "full stop" : w);
// No space before full stop.
const prose = (words) => words.join(" ").replace(" .", ".");

export function bind(subject) {
  const D = subject.data;
  const { tokens, maskedIndex: t, smoothing, nForMask, nForExam, examples, facts } = D;
  const share = facts.maskShare.value;
  const split = facts.maskSplit.value;

  const model = trainBigram(LM_CORPUS);
  // Each word hidden in turn: Intuition radio picks. Entry t = worked example.
  const demos = tokens.map((_, i) => maskDemo(model, tokens, i, smoothing));
  const d = hand(demos[t]);
  const [full4, causal4] = [visiblePairs(nForMask, "full"), visiblePairs(nForMask, "causal")];
  const [full6, causal6] = [visiblePairs(nForExam, "full"), visiblePairs(nForExam, "causal")];

  const recipe = maskRecipe(examples.recipe.tokens, share, split);
  const altRecipe = maskRecipe(examples.compute.tokens, share, split);
  const p = examples.lossCase.p;
  // Compute facts. other = chosen but not [MASK]; whole = [MASK] share on all tokens (a mistake).
  const alt = {
    tokens: examples.compute.tokens,
    chosen: altRecipe.chosen,
    mask: altRecipe.mask,
    other: altRecipe.random + altRecipe.keep,
    whole: examples.compute.tokens * split[0],
  };

  const raw = {
    nMask: nForMask,
    nExam: nForExam,
    hiddenNo: t + 1,
    leftCount: t, // words before hidden one
    ctxM: t + 1 < tokens.length ? 2 : 1, // neighbours read, masked lane
    ctxA: 1, // left only
    pairs4: [full4, causal4],
    pairs6: [full6, causal6],
    pairs6Share: [full6, causal6, causal6 / full6],
    strictPairs6: (nForExam * (nForExam - 1)) / 2, // triangle, no diagonal (a mistake)
    pMLM: d.pMLM,
    pAR: d.pAR,
    lossMLM: d.lossMLM,
    lossAR: d.lossAR,
    lossPair: [d.lossMLM, d.lossAR],
    lossGap: d.lossGap,
    // Exact (unrounded) values, printed beside the hand ones in the step why.
    exact: { lossMLM: demos[t].lossMLM, lossAR: demos[t].lossAR, lossGap: demos[t].lossAR - demos[t].lossMLM },
    byWord: demos.map((x) => {
      const h = hand(x);
      return { pMLM: h.pMLM, pAR: h.pAR, lossMLM: h.lossMLM, lossAR: h.lossAR };
    }),
    maskShare: share,
    maskPct: pct(share),
    splitPct: split.map(pct),
    recipeTokens: examples.recipe.tokens,
    recipe,
    alt,
    lossQ: { p, ln: nll(p), log10: -Math.log10(p), recip: 1 / p },
  };

  const s = {
    sentence: prose(tokens),
    masked: prose(tokens.map((w, i) => (i === t ? "[MASK]" : w))),
    cut: `${prose(tokens.slice(0, t))} ?`.trim(),
    truth: tokens[t],
    left: t > 0 ? said(tokens[t - 1]) : "the start symbol",
    right: t + 1 < tokens.length ? said(tokens[t + 1]) : "nothing",
    tokens: [...tokens],
    said: tokens.map(said),
    names: tokens.map((w, i) => `${i + 1}. ${said(w)}`),
  };

  // Right + three mistakes, ascending. Text option/why order = this key order.
  const keyed = { other: alt.other, right: alt.mask, chosen: alt.chosen, whole: alt.whole };

  return {
    values: { ...raw, s, facts, f: fmtTree(raw) },
    compute: {
      input: { tokens: examples.compute.tokens },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { tokens: "tokens in the text" },
    },
  };
}
