// Unit 8 plain arithmetic with no js/core home. Pure, no DOM. Metric math stays in core/evaluation.js, core/ethics.js, core/heatmaps.js, core/shapley.js.

export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// comprehensiveness = p(x) - p(x without r); sufficiency = p(x) - p(r alone)
export const deletion = ({ full, withoutTop, onlyTop }) => ({ comprehensiveness: full - withoutTop, sufficiency: full - onlyTop });

// weighted sum of value rows: weights[i] on rows[i] -> output vector
export const mixRows = (weights, rows) => rows[0].map((_, j) => weights.reduce((s, w, i) => s + w * rows[i][j], 0));

// logit of a linear model; present[i] false drops word i (occlusion), bias stays
export const logit = ({ weights, bias }, present = weights.map(() => true)) => bias + weights.reduce((s, w, i) => s + (present[i] ? w : 0), 0);

// LIME kernel exp(-d^2 / sigma^2)
export const limeWeight = (d, sigma) => Math.exp(-(d * d) / (sigma * sigma));

export const subsetCount = (n) => 2 ** n;

// accuracy drop under a harmless change: absolute and share of the clean score
export const dropStats = ({ clean, perturbed }) => ({ absolute: clean - perturbed, relative: (clean - perturbed) / clean });

// case-weighted accuracy over slices [{ cases, accuracy }]
export const overallAccuracy = (slices) => slices.reduce((s, x) => s + x.cases * x.accuracy, 0) / slices.reduce((s, x) => s + x.cases, 0);

// value function for a two-word review game: members [] -> baseline, one word -> its solo value, both -> both
export const pairGame = ({ words, baseline, solo, both }) => (members) => (members.length === 0 ? baseline : members.length === 2 ? both : solo[words.indexOf(members[0])]);

// simple sharing: x / total of a list, as shares of one whole
export const shares = (xs) => {
  const t = xs.reduce((a, b) => a + b, 0);
  return xs.map((x) => (t === 0 ? 0 : x / t));
};

// 0.5 -> "50%"; shares and rates quoted as percent in prose
export const pct = (x, d = 0) => `${(x * 100).toFixed(d)}%`;
