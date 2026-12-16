// Foundation-model arithmetic for Unit 5 pages (alignment, scaling, mixture of experts, fine-tuning, masking, LoRA). Pure, no DOM. Hand-sized numbers, nats.
import { add, matmul, softmax } from "./attention.js";
import { loraDelta } from "./lm.js";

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

// sgdStep(theta, grad, lr) -> theta - lr * grad. Number, or elementwise over equal-length arrays.
export const sgdStep = (theta, grad, lr) => (Array.isArray(theta) ? theta.map((t, i) => t - lr * grad[i]) : theta - lr * grad);

// headParams(dIn, classes) -> dIn * classes + classes. Linear classification head with bias.
export const headParams = (dIn, classes) => dIn * classes + classes;

// maskRecipe(n, share = 0.15, split = [0.8, 0.1, 0.1]) -> { chosen, mask, random, keep }.
// Expected counts, unrounded: BERT draws tokens at random, so real runs vary. chosen = share n; split = [[MASK], random word, unchanged].
export function maskRecipe(n, share = 0.15, split = [0.8, 0.1, 0.1]) {
  const chosen = share * n;
  return { chosen, mask: split[0] * chosen, random: split[1] * chosen, keep: split[2] * chosen };
}

// spanCorrupt(tokens, spans, sentinels = ["<X>", "<Y>", "<Z>"]) -> { input, target }. T5 span corruption.
// spans: ascending, non-overlapping half-open [start, end). input: unmasked tokens, one sentinel per span.
// target: each sentinel then its span, then one final sentinel. Throws if sentinels run out.
export function spanCorrupt(tokens, spans, sentinels = ["<X>", "<Y>", "<Z>"]) {
  if (spans.length >= sentinels.length) throw new RangeError("spanCorrupt: need more sentinels than spans");
  const input = [];
  const target = [];
  let at = 0;
  spans.forEach(([start, end], i) => {
    input.push(...tokens.slice(at, start), sentinels[i]);
    target.push(sentinels[i], ...tokens.slice(start, end));
    at = end;
  });
  input.push(...tokens.slice(at));
  target.push(sentinels[spans.length]);
  return { input, target };
}

// maskedNll(probs, mask) -> { sum, count, mean }. Sum of -ln p where mask[i] is 1; mask omitted = all ones.
// mean = sum / count; count 0 gives NaN (no tokens scored).
export function maskedNll(probs, mask = probs.map(() => 1)) {
  let sum = 0;
  let count = 0;
  probs.forEach((p, i) => {
    if (mask[i] === 1) {
      sum += nll(p);
      count += 1;
    }
  });
  return { sum, count, mean: sum / count };
}

// loraForward(x, W0, B, A, alpha, r) -> { delta, merged, base, update, h, hMerged }. x: k x 1 column.
// delta = (alpha / r) B A; merged = W0 + delta; base = W0 x; update = delta x; h = base + update; hMerged = merged x (equals h).
export function loraForward(x, W0, B, A, alpha, r) {
  const delta = loraDelta(B, A, alpha, r);
  const merged = add(W0, delta);
  const base = matmul(W0, x);
  const update = matmul(delta, x);
  return { delta, merged, base, update, h: add(base, update), hMerged: matmul(merged, x) };
}
