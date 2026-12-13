// Unit 9 arithmetic: plain formulas the u9 text files print. Pure, DOM-free, Node imports it. Vectors and training cost live in js/core/ethics.js.
import { mean, sampleStd } from "../../core/ethics.js";

/** WEAT effect size from association scores: (mean X - mean Y) / sample std of all scores. */
export const effectSize = (sX, sY) => (mean(sX) - mean(sY)) / sampleStd([...sX, ...sY]);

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

/** Image patch tokens for a height x width image cut into square patches. */
export const patchCount = (height, width, patch) => (height / patch) * (width / patch);

/** Share of expert parameters that run per token. */
export const activeFraction = (topK, experts) => topK / experts;

/** k out of n. */
export const rate = (k, n) => k / n;

/** Day a review closes: start day plus the allowed days. */
export const deadline = (start, days) => start + days;
