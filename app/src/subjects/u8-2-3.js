// 8.2.3 bind. Raw numbers top level; values.f 4dp, values.n trimmed, values.t strings. Numbers from core.
import { limeWeight, logit, sigmoid, subsetCount } from "../../../js/core/interpretability.js";
import { fmtTree } from "./fmt-tree.js";
import { near, trim4, twoWordGame } from "./u8-shared.js";

// signed term after the first: "0.3 - 0.35"
const signedTerm = (x) => `${x < 0 ? "-" : "+"} ${trim4(Math.abs(x))}`;
const add = (a, b) => `${trim4(a)} ${signedTerm(b)}`;
const sumText = (xs) => xs.map((x, i) => (i === 0 ? trim4(x) : signedTerm(x))).join(" ");

// two-word game from data: soloKeys name the two solo scores. bad data throws here, not in figure
function game(g, soloKeys) {
  const { words, baseline, both } = g;
  const solo = soloKeys.map((k) => g[k]);
  const run = twoWordGame(words, { baseline, solo, both });
  if (!near(run.phiSum, run.shift)) throw new Error("u8-2-3: Shapley values must add up to the shift");
  const orders = run.shap.orders;
  const gains = words.map((w) => orders.map((o) => o.steps.find((s) => s.player === w).gain));
  return {
    words,
    baseline,
    solo,
    both,
    shift: run.shift,
    occ: run.occ,
    occSum: run.occSum,
    shap: run.shap.phi,
    phiSum: run.phiSum,
    orders,
    orderCount: orders.length,
    gainSum: gains.map((x) => x.reduce((a, b) => a + b, 0)),
    gains,
  };
}

export function bind(subject) {
  const D = subject.data;
  const nb = game(D.reviewNotBad, ["notAlone", "badAlone"]);
  const two = game(D.shapleyTwo, ["aAlone", "bAlone"]);

  // linear score: the first word is the one removed
  const L = D.linearLogit;
  const z = logit(L);
  const zWithout = logit(L, L.words.map((_, i) => i !== 0));
  const lin = { words: L.words, weights: L.weights, bias: L.bias, z, expNeg: Math.exp(-z), denom: 1 + Math.exp(-z), p: sigmoid(z), zWithout, pWithout: sigmoid(zWithout), occl: sigmoid(z) - sigmoid(zWithout) };

  const lime = {
    sigma: D.lime.sigma,
    sigma2: D.lime.sigma * D.lime.sigma,
    distances: D.lime.distances,
    sq: D.lime.distances.map((d) => d * d),
    weights: D.lime.distances.map((d) => limeWeight(d, D.lime.sigma)),
  };

  // compute question: alt scores for words a, b; one mistake per wrong option
  const A = D.alt;
  const run = game({ words: D.shapleyTwo.words, ...A }, ["aAlone", "bAlone"]);
  const alt = { ...A, orders: run.orders, phiA: run.shap[0], phiB: run.shap[1], occA: run.occ[0], oneOrder: run.orders[0].steps[0].gain, shift: run.shift };
  const keyed = { right: alt.phiA, occlusion: alt.occA, oneOrder: alt.oneOrder, whole: alt.shift };

  const raw = {
    words: nb.words,
    nb,
    two,
    lin,
    lime,
    subsets: { words: D.subsetCount.words, count: subsetCount(D.subsetCount.words) },
    sliders: D.sliders,
    alt,
    cites: D.cites,
    // exam check keys, label order
    exOcc: two.occ,
    exShap: two.shap,
    exSums: [two.phiSum, two.occSum],
    exLin: [lin.z, lin.p],
    exWithout: [lin.pWithout, lin.occl],
    exLime: lime.weights,
  };

  const t = {
    nb: { gain: nb.gains.map((g) => add(g[0], g[1])), phiAdd: add(nb.shap[0], nb.shap[1]), occAdd: add(nb.occ[0], nb.occ[1]) },
    lin: {
      sum: sumText([...lin.weights, lin.bias]),
      without: sumText([...lin.weights.slice(1), lin.bias]),
      names: `${lin.words.slice(0, -1).join(", ")} and ${lin.words[lin.words.length - 1]}`,
      ws: `${lin.weights.slice(0, -1).map(trim4).join(", ")} and ${trim4(lin.weights[lin.weights.length - 1])}`,
    },
    lime: { d: `${lime.distances.slice(0, -1).map(trim4).join(", ")} and ${trim4(lime.distances[lime.distances.length - 1])}` },
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { baseline: A.baseline, aAlone: A.aAlone, bAlone: A.bAlone, both: A.both },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { baseline: "score with neither word", aAlone: "score with only a", bAlone: "score with only b", both: "score with both words" },
    },
  };
}
