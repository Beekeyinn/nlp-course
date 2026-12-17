// 5.2.2 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core.
import { maskedNll, nll } from "../../../js/core/foundation.js";
import { LM_CORPUS, MODEL_PRESETS, START, bigramProb, modelParams, predictAR, trainBigram } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";
import { familyData } from "./u5-family.js";

// Compute-question input: probability of the true next word; not the worked 0.62 or 0.04.
const ALT = { p: 0.3 };

const sum = (v) => v.reduce((t, x) => t + x, 0);
// Hand value: a student multiplies the printed 4-dp factors, so products use them (exact product differs in the 4th digit).
const r4 = (x) => Number(x.toFixed(4));
const product = (v) => v.reduce((t, x) => t * r4(x), 1);

// Three toys, three labels, never one "the model": bigram table (chain, greedy), illustrative distribution (next), hand-set network (fam).
export function bind(subject) {
  const { examples: ex, facts, nextToken, gpt2: presetKey } = subject.data;
  const model = trainBigram(LM_CORPUS);

  // Chain rule over the bigram toy: one factor per word given the word before; "start" before the first.
  // p rounded to 4 dp first, so loss, sum and mean reproduce on a calculator from the printed p.
  const words = ex.chain.tokens;
  const chain = words.map((word, i) => {
    const p = r4(bigramProb(model, i ? words[i - 1] : START, word));
    return { word, left: i ? words[i - 1] : "start", p, loss: nll(p) };
  });
  const forced = maskedNll(chain.map((c) => c.p)); // mask omitted: all words scored; count > 0 keeps mean finite
  if (forced.count === 0) throw new Error("u5-2-2: chain needs at least one word (mean would be NaN)");
  // Hand sum: add the printed (4 dp) losses, not forced.sum (differs in the last digit). forced.sum stays the unrounded check.
  const handSum = sum(chain.map((c) => r4(c.loss)));
  // Unrounded route, for the "how the exact value differs" notes: product of the table's own chances, and minus its log.
  const exactProduct = words.reduce((t, word, i) => t * bigramProb(model, i ? words[i - 1] : START, word), 1);

  // Greedy loop: top word, append, repeat. The toy sees only the last word.
  const greedy = [];
  let cur = ex.greedy.start;
  for (let i = 0; i < ex.greedy.steps; i++) {
    const top = predictAR(model, cur)[0];
    const next = predictAR(model, cur);
    greedy.push({ from: cur, word: top.word, p: top.p, second: next[1] }); // runner-up: the calc shows it beside the top word
    cur = top.word;
  }
  const greedyNext = predictAR(model, cur)[0].word;
  if (greedyNext !== greedy[0].word) throw new Error("u5-2-2: greedy example must come back to its first pick (text says the run repeats)");

  // Illustrative next-word distribution; logits = ln p, so tempSoftmax(logits, 1) returns p.
  const probs = nextToken.probs.map(([, p]) => p);
  const ctxWords = nextToken.context.split(" ");
  const topP = Math.max(...probs);

  // Compute question: right value plus three mistakes, ordered like the text's options (ascending).
  const alt = { p: ALT.p, log10: -Math.log10(ALT.p), oneMinus: 1 - ALT.p, right: nll(ALT.p) };

  // Check Q2: the first three chain factors combined four ways.
  const first3 = chain.slice(0, 3).map((c) => c.p);
  const q2 = { product: product(first3), sum: sum(first3), min: Math.min(...first3), mean: sum(first3) / first3.length };

  // GPT-2 small counted by the formula (preset in the text data).
  const preset = MODEL_PRESETS[presetKey];
  const gpt2 = { layers: preset.layers, dModel: preset.dModel, dff: preset.dff, vocab: preset.vocab, ...modelParams(preset) };

  // See-it: hand-set toy network, causal GPT stack. familyData throws on a token outside the toy vocabulary.
  const fam = familyData("gpt", ex.fam.tokens);

  const raw = {
    chain,
    chainSentence: words.join(" "),
    chainCount: forced.count,
    chainProduct: product(chain.map((c) => c.p)),
    chainProductLoss: nll(r4(product(chain.map((c) => c.p)))), // loss of the printed (4 dp) product, for the rounding note
    chainProductExact: exactProduct,
    chainLossSumExact: nll(exactProduct), // sum of the unrounded losses = minus ln of the unrounded product
    chainLossSum: handSum,
    chainLossMean: handSum / forced.count,
    greedy,
    greedyN: ex.greedy.steps,
    greedySentence: [ex.greedy.start, ...greedy.map((g) => g.word)].join(" "),
    greedyEnd: cur,
    greedyNext,
    next: { context: nextToken.context, words: nextToken.probs.map(([w]) => w), probs, logits: probs.map((p) => -nll(p)) },
    ctxWords,
    ctxLast: ctxWords[ctxWords.length - 1],
    topWord: nextToken.probs[probs.indexOf(topP)][0],
    topP,
    tempStart: 1, // temperature 1 leaves the distribution as written
    p: Object.fromEntries(nextToken.probs),
    loss: Object.fromEntries(nextToken.probs.map(([w, p]) => [w, nll(p)])),
    alt,
    q2,
    gpt2,
    fam,
    famN: fam.n,
    famN1: fam.n + 1,
    famDim: fam.X[0].length,
    famV: fam.words.length,
    famBest: fam.best,
    famBestP: Math.max(...fam.probs),
  };

  const f = fmtTree({
    chain: raw.chain,
    chainProduct: raw.chainProduct,
    chainProductLoss: raw.chainProductLoss,
    chainProductExact: raw.chainProductExact,
    chainLossSumExact: raw.chainLossSumExact,
    chainLossSum: raw.chainLossSum,
    chainLossMean: raw.chainLossMean,
    greedy: raw.greedy,
    topP,
    p: raw.p,
    loss: raw.loss,
    alt,
    q2,
    famBestP: raw.famBestP,
  });

  // Thousands separators for counts of 10,000 and up.
  const c = Object.fromEntries(
    Object.entries({ gpt2Attn: gpt2.attn, gpt2Ff: gpt2.ff, gpt2PerLayer: gpt2.perLayer, gpt2Body: gpt2.body, gpt2Emb: gpt2.emb, gpt2Total: gpt2.total, gpt2Vocab: gpt2.vocab }).map(([k, v]) => [k, v.toLocaleString("en-US")]),
  );

  // values.s display strings (4 dp would not fit): gpt2PubM "124" = facts value in millions; gpt2TotalM "123.5" = counted total in millions, 1 dp; gpt3B "175" = facts value in billions.
  const s = {
    gpt2PubM: String(facts.gpt2Published.value / 1e6),
    gpt2TotalM: (gpt2.total / 1e6).toFixed(1),
    gpt3B: String(facts.gpt3Params.value / 1e9),
  };

  const keyed = { rawP: alt.p, log10: alt.log10, oneMinus: alt.oneMinus, right: alt.right };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return {
    values: { ...raw, f, c, s, facts },
    compute: { input: { ...ALT }, options, optionKeys, labels: { p: "probability of the true next word" } },
  };
}
