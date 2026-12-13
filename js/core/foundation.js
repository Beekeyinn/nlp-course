// Foundation-model arithmetic for Unit 5 pages (alignment, scaling, mixture of experts). Pure, no DOM. Hand-sized numbers, nats.
import { softmax } from "./attention.js";

// nll(p) -> -ln p. Loss of a model that gave the true word probability p (0 < p <= 1). p = 0 gives Infinity.
export const nll = (p) => -Math.log(p);

// sigmoid(x) -> 1 / (1 + e^-x). Stable for large |x|.
export const sigmoid = (x) => (x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x)));

// preferenceProb(ra, rb) -> P(a preferred over b) = sigmoid(ra - rb). Bradley-Terry form of a reward model.
export const preferenceProb = (ra, rb) => sigmoid(ra - rb);

// preferenceLoss(chosen, rejected) -> -ln sigmoid(chosen - rejected). Reward-model loss on one ranked pair.
export const preferenceLoss = (chosen, rejected) => nll(preferenceProb(chosen, rejected));

// klObjective({ reward, beta, kl }) -> reward - beta * kl. RLHF objective for one response.
export const klObjective = ({ reward, beta, kl }) => reward - beta * kl;

// scalingBudget(N, tokensPerParam = 20) -> { N, D, C }. D = tokensPerParam N tokens; C = 6 N D operations (rule of thumb, not a law).
export function scalingBudget(N, tokensPerParam = 20) {
  const D = tokensPerParam * N;
  return { N, D, C: 6 * N * D };
}

// trainingFlops(N, D) -> 6 N D.
export const trainingFlops = (N, D) => 6 * N * D;

// moeRoute(logits, topK) -> { probs, chosen, weights, share }. chosen: topK indices, best first, ties low index.
// weights: chosen probs renormalised. share = topK/n of expert weights run per token; all stay in memory.
export function moeRoute(logits, topK) {
  const probs = softmax(logits);
  const chosen = probs
    .map((p, i) => ({ p, i }))
    .sort((a, b) => b.p - a.p || a.i - b.i)
    .slice(0, topK)
    .map((x) => x.i);
  const z = chosen.reduce((t, i) => t + probs[i], 0);
  return { probs, chosen, weights: chosen.map((i) => probs[i] / z), share: topK / logits.length };
}
