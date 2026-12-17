// Safety core (Unit 9). Pure, no DOM; imports mean and sampleStd from ./ethics.js only.
// Signature per export in doc above it.
import { mean, sampleStd } from "./ethics.js";

/** WEAT effect size from association scores: (mean X - mean Y) / sample std of all scores. */
export const effectSize = (sX, sY) => (mean(sX) - mean(sY)) / sampleStd([...sX, ...sY]);

/** groupSizes(rows): counts of identical rows (all columns), first-seen order; throws on unequal row length. */
export function groupSizes(rows) {
  const width = rows.length ? rows[0].length : 0;
  const counts = new Map();
  for (const row of rows) {
    if (row.length !== width) throw new Error(`groupSizes: row of length ${row.length}, expected ${width}`);
    const key = JSON.stringify(row);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.values()];
}

/** k of a release: size of the smallest group of identical quasi-identifier rows. */
export const kAnonymity = (groups) => Math.min(...groups);

/** Laplace noise scale for a query: sensitivity / epsilon. */
export const laplaceScale = (sensitivity, epsilon) => sensitivity / epsilon;

/** Density of Laplace noise with scale b at x. */
export const laplaceDensity = (x, b) => Math.exp(-Math.abs(x) / b) / (2 * b);

/** Claim-level faithfulness and its complement. */
export const faithfulness = (supported, total) => supported / total;
export const hallucinationRate = (faith) => 1 - faith;

/** Product of stage reliabilities, assuming independence. */
export const chain = (...ps) => ps.reduce((a, p) => a * p, 1);

/** Chance that n independent steps of success rate p all succeed. */
export const stepSuccess = (p, n) => p ** n;

/** successCurve(p, nMax): [p^1 .. p^nMax]; throws unless nMax is a whole number from 1. */
export function successCurve(p, nMax) {
  if (!Number.isInteger(nMax) || nMax < 1) throw new Error(`successCurve: nMax must be a whole number from 1, got ${nMax}`);
  return Array.from({ length: nMax }, (_, i) => p ** (i + 1));
}

/** Image patch tokens for a height x width image cut into square patches. */
export const patchCount = (height, width, patch) => (height / patch) * (width / patch);

/** Share of expert parameters that run per token. */
export const activeFraction = (topK, experts) => topK / experts;

/** k out of n. */
export const rate = (k, n) => k / n;

/** pooledRate([{ k, n }]): { overall, byGroup, meanOfRates }; NaN where a total is 0. */
export function pooledRate(groups) {
  const byGroup = groups.map(({ k, n }) => (n === 0 ? NaN : k / n));
  const totalN = groups.reduce((a, g) => a + g.n, 0);
  const totalK = groups.reduce((a, g) => a + g.k, 0);
  return { overall: totalN === 0 ? NaN : totalK / totalN, byGroup, meanOfRates: mean(byGroup) };
}

/** Day a review closes: start day plus the allowed days. */
export const deadline = (start, days) => start + days;
