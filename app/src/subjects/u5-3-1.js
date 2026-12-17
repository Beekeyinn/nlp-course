// 5.3.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, display strings under values.s. Every number comes from js/core.
import { maskedNll, nll } from "../../../js/core/foundation.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Compute input: not the worked pair. Instruction tokens are masked, response tokens scored.
const ALT = { promptProbs: [0.2, 0.1], responseProbs: [0.5, 0.25, 0.125] };

const r4 = (x) => Number(x.toFixed(4));
const mean = (v) => v.reduce((t, x) => t + x, 0) / v.length;

// maskedNll mean is NaN at count 0: never bound, so a mask with no ones throws here.
function scored(probs, mask, what) {
  const r = maskedNll(probs, mask);
  if (r.count === 0) throw new Error(`u5-3-1: ${what} scores no token (mean would be NaN)`);
  return r;
}

export function bind(subject) {
  const { prompt, response, special } = subject.data.examples;
  if (prompt.tokens.length !== prompt.probs.length || response.tokens.length !== response.probs.length) {
    throw new Error("u5-3-1: every token needs one probability");
  }

  // One row per token. Instruction side first, response side after; the mask is 1 on the response side.
  const nPrompt = prompt.tokens.length;
  const nResp = response.tokens.length;
  const tokens = [...prompt.tokens, ...response.tokens];
  const probs = [...prompt.probs, ...response.probs];
  const nAll = tokens.length;
  const mask = tokens.map((_, i) => (i < nPrompt ? 0 : 1));
  const rows = tokens.map((word, i) => ({ word, side: i < nPrompt ? "instruction" : "response", mask: mask[i], p: probs[i], loss: nll(probs[i]) }));
  const resp = rows.slice(nPrompt);

  const onResp = scored(probs, mask, "response mask");
  const onAll = scored(probs, undefined, "full mask");
  const onPrompt = scored(probs, mask.map((m) => 1 - m), "instruction mask");

  // Compute question: response-only mean and the three common slips (probabilities not logs, masked tokens included, sum not mean).
  const altProbs = [...ALT.promptProbs, ...ALT.responseProbs];
  const altMask = altProbs.map((_, i) => (i < ALT.promptProbs.length ? 0 : 1));
  const aResp = scored(altProbs, altMask, "compute mask");
  const aAll = scored(altProbs, undefined, "compute full mask");
  const alt = {
    l: ALT.responseProbs.map(nll),
    pl: ALT.promptProbs.map(nll),
    sumResp: aResp.sum,
    mean: aResp.mean,
    meanP: mean(ALT.responseProbs), // mean of the probabilities, not of their logs
    meanAll: aAll.mean, // masked tokens counted
    count: aResp.count,
    countAll: aAll.count,
  };

  // rows[].word and rows[].side are labels (strings among the raw values), not numbers; values.s holds display strings.
  const raw = {
    rows,
    resp,
    mask,
    nPrompt,
    nResp,
    nAll,
    nWords: tokens.filter((w) => !special.includes(w)).length,
    sumResp: onResp.sum,
    meanResp: onResp.mean,
    sumAll: onAll.sum,
    meanAll: onAll.mean,
    sumPrompt: onPrompt.sum,
    // Hand sums: a student adds the printed (4 dp) losses, so the last digit can differ from the exact sums above.
    sumRespHand: resp.reduce((t, r) => t + r4(r.loss), 0),
    sumPromptHand: rows.slice(0, nPrompt).reduce((t, r) => t + r4(r.loss), 0),
    sumAllHand: rows.reduce((t, r) => t + r4(r.loss), 0), // all printed losses added by hand
    alt,
  };

  const words = (list) => list.filter((w) => !special.includes(w)).join(" ");
  const withP = (list) => list.map((r) => `${r.word} ${fmt(r.p)}`).join(", ");
  const s = {
    instruction: words(prompt.tokens),
    response: words(response.tokens),
    template: tokens.join(" "),
    maskRow: mask.join(" "),
    maskSum: mask.join(" + "),
    promptLosses: rows.slice(0, nPrompt).map((r) => `${r.word} ${fmt(r.loss)}`).join(", "),
    maskPairs: rows.map((r) => `${r.word} ${r.mask}`).join(", "),
    promptProbs: withP(rows.slice(0, nPrompt)),
    respProbs: withP(resp),
  };

  // Ascending, like the text's options and why: mean of probabilities, right, masked included, sum.
  const options = [alt.meanP, alt.mean, alt.meanAll, alt.sumResp];

  return {
    values: { ...raw, f: fmtTree(raw), s },
    compute: { input: { promptProbs: [...ALT.promptProbs], responseProbs: [...ALT.responseProbs] }, options, labels: { promptProbs: "instruction token probabilities", responseProbs: "response token probabilities" } },
  };
}
