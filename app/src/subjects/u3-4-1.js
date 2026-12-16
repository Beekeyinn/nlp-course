// 3.4.1 bind: raw numbers top level, display strings in values.f. No calc.js (imports all nine text files).
// Raw strings on purpose: inputs, targets = teacher-forcing token names; tests skip strings.
import { crossEntropy, perplexity } from "../../../js/core/ngram.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> display strings, same shape. Integers stay plain ("3"), others get 4 decimals; strings pass through.
const nll = (p) => -Math.log(p);
const sum = (v) => v.reduce((t, x) => t + x, 0);
const prod = (v) => v.reduce((t, x) => t * x, 1);
const round4 = (x) => Number(x.toFixed(4)); // what a reader adds when the costs are printed to 4 dp

// Loss facts for one list of correct-token probabilities.
const lossOf = (probs) => {
  const losses = probs.map(nll);
  const total = sum(losses);
  return { probs, n: probs.length, losses, sum: total, mean: total / probs.length, pp: Math.exp(total / probs.length), product: prod(probs), meanProb: sum(probs) / probs.length, firstLoss: losses[0] };
};

// Second worked example for the Check (old question: four tokens), fixed here: not in the text data.
const QUAD = [0.5, 0.5, 0.25, 0.25];
// Perplexity exam: a model that gave every token 0.5.
const UNIFORM = [0.5, 0.5, 0.5, 0.5];

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { probs: [0.4, 0.3] };

export function bind(subject) {
  const { lm, ce, teacher } = subject.data;
  const main = lossOf(ce.probs);
  const big = main.losses.indexOf(Math.max(...main.losses)); // least likely word
  const high = ce.probs.indexOf(Math.max(...ce.probs)); // most likely word
  const alt = lossOf(ALT.probs);
  const quad = lossOf(QUAD);
  const uniform = lossOf(UNIFORM);

  const raw = {
    n: main.n,
    probs: ce.probs,
    lmProbs: lm.probs,
    lmProduct: prod(lm.probs),
    product: main.product,
    losses: main.losses,
    runSum: main.losses.map((_, i) => sum(main.losses.slice(0, i + 1))), // cost added up after each step; last = lossSum
    lossSum: main.sum,
    lossRoundedSum: sum(main.losses.map(round4)),
    lossMean: main.mean,
    // Perplexity: e to the mean cost, the product form from the core, and 2 to the bits per word. All equal.
    pp: main.pp,
    ppProduct: perplexity(ce.probs),
    bits: crossEntropy(ce.probs, 2),
    ppBits: 2 ** crossEntropy(ce.probs, 2),
    nllProduct: nll(main.product), // equals lossSum: minus ln of a product is the sum of minus ln
    bigWord: big + 1, // 1-based, as the text counts words
    bigP: ce.probs[big],
    bigLoss: main.losses[big],
    highWord: high + 1,
    highP: ce.probs[high],
    highLoss: main.losses[high],
    inputs: teacher.inputs,
    targets: teacher.target,
    quad,
    uniform,
    quadSum: quad.sum,
    quadMean: quad.mean,
    quadPP: quad.pp,
    uniformPP: uniform.pp,
    // Compute-question explanations.
    alt,
  };

  // Right value plus three common mistakes (product, base-ten log, mean), ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    product: alt.product,
    log10Product: -Math.log10(alt.product),
    mean: alt.mean,
    sum: alt.sum,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw) }, compute: { input: { probs: [...ALT.probs] }, options, optionKeys, labels: { probs: "probabilities" } } };
}
