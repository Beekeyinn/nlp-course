// Unit 8 interpretability + slice maths. Pure, no DOM, no imports.
// Moved unchanged from js/units/u8/calc.js. Signature -> meaning above each export.

// sigmoid(z) -> 1 / (1 + e^-z)
export const sigmoid = (z) => 1 / (1 + Math.exp(-z));

// deletion({ full, withoutTop, onlyTop }) -> { comprehensiveness, sufficiency }; comp = full - withoutTop, suff = full - onlyTop
export const deletion = ({ full, withoutTop, onlyTop }) => ({ comprehensiveness: full - withoutTop, sufficiency: full - onlyTop });

// mixRows(weights, rows) -> vector; weighted sum of rows, weights[i] on rows[i]
export const mixRows = (weights, rows) => rows[0].map((_, j) => weights.reduce((s, w, i) => s + w * rows[i][j], 0));

// logit({ weights, bias }, present?) -> bias + present weights; present[i] false drops word i, bias stays
export const logit = ({ weights, bias }, present = weights.map(() => true)) => bias + weights.reduce((s, w, i) => s + (present[i] ? w : 0), 0);

// limeWeight(d, sigma) -> exp(-d^2 / sigma^2), LIME kernel
export const limeWeight = (d, sigma) => Math.exp(-(d * d) / (sigma * sigma));

// subsetCount(n) -> 2^n
export const subsetCount = (n) => 2 ** n;

// dropStats({ clean, perturbed }) -> { absolute, relative }; relative = absolute / clean, non-finite when clean is 0
export const dropStats = ({ clean, perturbed }) => ({ absolute: clean - perturbed, relative: (clean - perturbed) / clean });

// overallAccuracy([{ cases, accuracy }]) -> sum(cases * accuracy) / sum(cases); NaN with no cases
export const overallAccuracy = (slices) => slices.reduce((s, x) => s + x.cases * x.accuracy, 0) / slices.reduce((s, x) => s + x.cases, 0);

// pairGame({ words, baseline, solo, both }) -> (members) => number; [] baseline, two words both, one word its solo value
export const pairGame = ({ words, baseline, solo, both }) => (members) => (members.length === 0 ? baseline : members.length === 2 ? both : solo[words.indexOf(members[0])]);

// shares(xs) -> each x over the total; all 0 when total is 0
export const shares = (xs) => {
  const t = xs.reduce((a, b) => a + b, 0);
  return xs.map((x) => (t === 0 ? 0 : x / t));
};
