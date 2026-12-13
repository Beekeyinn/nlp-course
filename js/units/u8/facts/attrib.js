// 8.2.3 feature attribution: occlusion, gradient, LIME and Shapley numbers and the prose that quotes them. Pure (no DOM); math from core/shapley.js and ../calc.js.
import { occlusion, shapley } from "../../../core/shapley.js";
import { fmt } from "../../../ui/format.js";
import { join, plain } from "../../u1/kit.js";
import { limeWeight, logit, pairGame, sigmoid, subsetCount } from "../calc.js";
import { subject } from "../text/u8-2-3.js";

export const D = subject.data;
const d2 = (x) => fmt(x, 2);
const d3 = (x) => fmt(x, 3);
const d4 = (x) => fmt(x, 4);
const grp = (x) => x.toLocaleString("en-US"); // fixed locale: Node and browser agree

/** A two-word game: baseline, each word alone, both. Returns the core Shapley run, the leave-one-out scores and the game itself. */
function twoWords(words, g) {
  const v = pairGame({ words, baseline: g.baseline, solo: [g.notAlone ?? g.aAlone, g.badAlone ?? g.bAlone], both: g.both });
  return { words, v, sh: shapley(words, v), occ: occlusion(words, v), sum: occlusion(words, v).reduce((a, b) => a + b, 0) };
}

export function attribFacts() {
  const nb = { ...D.reviewNotBad, ...twoWords(["not", "bad"], D.reviewNotBad) };
  const two = { ...D.shapleyTwo, ...twoWords(["a", "b"], D.shapleyTwo) };
  const { words, weights, bias } = D.linearLogit;
  const z = logit({ weights, bias });
  const without = logit({ weights, bias }, words.map((_, i) => i !== 0)); // great removed
  const lin = { words, weights, bias, z, p: sigmoid(z), zWithout: without, pWithout: sigmoid(without), occl: sigmoid(z) - sigmoid(without) };
  const lime = { sigma: D.lime.sigma, distances: D.lime.distances, weights: D.lime.distances.map((d) => limeWeight(d, D.lime.sigma)) };
  return { nb, two, lin, lime, subsets: { words: D.subsetCount.words, count: subsetCount(D.subsetCount.words) } };
}

/** Theory points with live numbers: item index -> () => string[]. */
export function attribTheoryText(f) {
  const { nb, lin, lime, subsets } = f;
  const [n, b] = nb.words;
  const shift = nb.both - nb.baseline;
  return {
    0: () => [
      "Feature attribution scores every input word for one prediction.",
      `A review ${n} ${b} gets P(positive) = ${d2(nb.both)}, while a blank input gets ${d2(nb.baseline)}.`,
      `Attribution splits that ${d2(shift)} shift between ${n} and ${b}.`,
      "Positive scores push toward the predicted class, negative scores push away.",
    ],
    1: () => [
      "Remove a word, re-run the model and record the drop.",
      `For ${n} ${b}: with ${n} removed the score is ${d2(nb.badAlone)}, so ${n} scores ${d2(nb.both)} - ${d2(nb.badAlone)} = ${d2(nb.occ[0])}.`,
      `With ${b} removed it is ${d2(nb.notAlone)}, so ${b} scores ${d2(nb.occ[1])}.`,
      "It is simple and model-agnostic, but each word is tested alone, so interactions are missed.",
    ],
    2: () => [
      "Gradient times input multiplies a word's input by the slope of the output with respect to it.",
      `A linear score has weights ${join(lin.weights.map((w) => fmt(w, 1)))} for ${join(lin.words)}, and bias ${fmt(lin.bias, 1)}.`,
      `Its contributions are ${join(lin.weights.map((w) => fmt(w, 1)))}, so z = ${fmt(lin.z, 1)}.`,
      "Integrated gradients average the slope along a path from a baseline.",
    ],
    3: () => [
      "LIME explains one prediction by dropping random words and asking the model about each variant.",
      "It weights each sample by closeness to the original and fits a simple weighted linear model whose coefficients are the explanation.",
      `The weight is a kernel such as exp(-d²/σ²): with σ = ${fmt(lime.sigma, 1)}, distances ${join(lime.distances.map((d) => plain(d)))} give ${join(lime.weights.map(d4))}.`,
    ],
    4: () => [
      "A Shapley value shares the total shift among the words as fairly as possible.",
      "It averages a word's marginal contribution over all orders in which words could be added.",
      `With v(none) = ${d2(nb.baseline)}, v(${n}) = ${d2(nb.notAlone)}, v(${b}) = ${d2(nb.badAlone)} and v(${n} ${b}) = ${d2(nb.both)}, ${n} gets ${d3(nb.sh.phi[0])} and ${b} gets ${d3(nb.sh.phi[1])}.`,
      `Together they add to ${d2(nb.sh.sum)}.`,
    ],
    5: () => [
      `Occlusion gave ${n} ${d2(nb.occ[0])} and ${b} ${d2(nb.occ[1])}, which sum to ${d2(nb.sum)}, yet the whole shift is only ${d2(shift)}.`,
      `Shapley values sum exactly to v(all) - v(none) = ${d2(nb.sh.shift)}.`,
      "This efficiency property, plus symmetry and zero for a word with no effect, is why Shapley scores are preferred when interactions exist.",
    ],
    6: () => [
      `Exact Shapley values need $2^n$ model calls: ${subsets.words} words need ${grp(subsets.count)}.`,
      "SHAP (Lundberg and Lee 2017) uses approximations, such as a weighted regression like LIME, and masks tokens to mean absent.",
      "It gives one consistent framework with local scores that can be summed into a global picture.",
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function attribPitfallText(f) {
  const { nb } = f;
  return { 5: { 0: () => `${d2(nb.occ[0])} + ${d2(nb.occ[1])} = ${d2(nb.sum)} although the prediction moved by only ${d2(nb.sh.shift)}. Shapley values do add up to the shift.` } };
}

/** Exam overrides: [item][part] = { answer, check? }, same order as subject.exam. */
export function attribExam(f) {
  const { two, lin, lime } = f;
  const [a, b] = two.words;
  const [oa, ob] = two.occ;
  const [pa, pb] = two.sh.phi;
  const order = (first) => two.sh.orders.find((o) => o.order[0] === first).steps;
  const [aFirst, bFirst] = [order(a), order(b)];
  const gain = (steps, w) => steps.find((s) => s.player === w).gain;
  const terms = lin.weights.map((w, i) => (i === 0 ? fmt(w, 1) : `${w < 0 ? "-" : "+"} ${fmt(Math.abs(w), 1)}`)).join(" "); // 2.0 - 1.5 + 0.0
  return [
    [
      { answer: `Occlusion for ${a} = ${d2(two.both)} - ${d2(two.bAlone)} = ${d2(oa)} (${b} alone remains). Occlusion for ${b} = ${d2(two.both)} - ${d2(two.aAlone)} = ${d2(ob)}. They sum to ${d2(two.occ[0] + two.occ[1])}.`, check: { label: "Occlusion of a and of b (2 numbers)", expected: [oa, ob], steps: ["Occlusion = the full-text value minus the value with that word removed.", "Removing a leaves b alone, and the other way round."] } },
      {
        answer: `For ${a}: orders (${a}, ${b}) gives ${d2(two.aAlone)} - ${d2(two.baseline)} = ${d2(gain(aFirst, a))}; (${b}, ${a}) gives ${d2(two.both)} - ${d2(two.bAlone)} = ${d2(gain(bFirst, a))}; average ${d2(pa)}. For ${b}: orders (${b}, ${a}) gives ${d2(two.bAlone)} - ${d2(two.baseline)} = ${d2(gain(bFirst, b))}; (${a}, ${b}) gives ${d2(two.both)} - ${d2(two.aAlone)} = ${d2(gain(aFirst, b))}; average ${d2(pb)}. So $\\phi_{${a}}$ = ${d2(pa)} and $\\phi_{${b}}$ = ${d2(pb)}.`,
        check: { label: "Shapley values of a and b (2 numbers)", expected: [pa, pb], steps: ["List both orders of arrival; each word's gain is the value after it arrives minus the value before.", "Average each word's two gains."] },
      },
      { answer: `$\\phi_{${a}}$ + $\\phi_{${b}}$ = ${d2(two.sh.sum)} = v(all) - v(none) = ${d2(two.both)} - ${d2(two.baseline)}, so efficiency holds. The occlusion scores sum to ${d2(oa + ob)}, not ${d2(two.sh.sum)}, because they ignore the interaction between ${a} and ${b}.`, check: { label: "Sum of the Shapley values, then sum of the occlusion scores (2 numbers)", expected: [two.sh.sum, oa + ob] } },
    ],
    [
      { answer: `z = ${terms} + ${fmt(lin.bias, 1)} = ${fmt(lin.z, 1)}. P(positive) = 1 / (1 + $e^{-${fmt(lin.z, 1)}}$) = ${d4(lin.p)}.`, check: { label: "z and P(positive) (2 numbers)", expected: [lin.z, lin.p], steps: ["Add the weights of the present words and the bias.", "Apply the sigmoid."] } },
      { answer: `For a linear score the contribution is the weight times the input, 1 for a present word: ${lin.words.map((w, i) => `${w} ${lin.weights[i] >= 0 ? "+" : ""}${fmt(lin.weights[i], 1)}`).join(", ")}. With the bias ${fmt(lin.bias, 1)} they sum to ${fmt(lin.z, 1)}.` },
      { answer: `Without ${lin.words[0]} z = ${fmt(lin.zWithout, 1)} and P = 1 / (1 + $e^{${fmt(-lin.zWithout, 1)}}$) = ${d4(lin.pWithout)}. Occlusion = ${d4(lin.p)} - ${d4(lin.pWithout)} = ${d4(lin.occl)}. ${lin.words[0]} is the main reason for the positive prediction.`, check: { label: `P without ${lin.words[0]}, then the occlusion attribution (2 numbers)`, expected: [lin.pWithout, lin.occl], steps: [`Drop ${lin.words[0]}'s weight from z and apply the sigmoid.`, "Subtract the new probability from the full-text probability."] } },
    ],
    [
      {},
      { answer: `d = ${plain(lime.distances[0])}: exp(-${plain(lime.distances[0] ** 2, 4)} / ${plain(lime.sigma ** 2, 4)}) = ${d4(lime.weights[0])}. d = ${plain(lime.distances[1])}: exp(-${plain(lime.distances[1] ** 2, 4)} / ${plain(lime.sigma ** 2, 4)}) = ${d4(lime.weights[1])}. d = ${plain(lime.distances[2])}: exp(-${plain(lime.distances[2] ** 2, 4)} / ${plain(lime.sigma ** 2, 4)}) = ${d4(lime.weights[2])}. Close samples count far more.`, check: { label: "The three sample weights (3 numbers)", expected: lime.weights, steps: ["Square the distance, divide by sigma squared, negate, exponentiate."] } },
    ],
  ];
}

export function attribTrainerText(f) {
  const { two } = f;
  const [a, b] = two.words;
  const [pa, pb] = two.sh.phi;
  return {
    3: () => `$\\phi_{${a}}$ = 1/2 [(${d2(two.aAlone)} - ${d2(two.baseline)}) + (${d2(two.both)} - ${d2(two.bAlone)})] = ${d2(pa)}. $\\phi_{${b}}$ = 1/2 [(${d2(two.bAlone)} - ${d2(two.baseline)}) + (${d2(two.both)} - ${d2(two.aAlone)})] = ${d2(pb)}. Sum ${d2(two.sh.sum)} = ${d2(two.both)} - ${d2(two.baseline)}.`,
  };
}
