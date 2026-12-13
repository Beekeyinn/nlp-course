// Prompting maths. Pure, no DOM.
import { softmax } from "./attention.js";

/** softmax(logits / T). T <= 0 or non-finite: NaN row, never throws. T = 1 is plain softmax. */
export function softmaxT(logits, T = 1) {
  if (!(T > 0) || !Number.isFinite(T)) return logits.map(() => NaN);
  return softmax(logits.map((z) => z / T));
}

/** P(majority of n independent votes right) = sum over k > n/2 of C(n,k) p^k (1-p)^(n-k); even n: exact tie earns `tie` credit (0.5 coin flip). */
// NaN when p outside [0,1], n not whole >= 1, tie outside [0,1].
export function majorityVoteProb(p, n, { tie = 0.5 } = {}) {
  if (!(p >= 0 && p <= 1) || !Number.isInteger(n) || n < 1 || !(tie >= 0 && tie <= 1)) return NaN;
  let coef = 1; // C(n,0)
  let total = 0;
  for (let k = 0; k <= n; k++) {
    if (k > 0) coef = (coef * (n - k + 1)) / k;
    const mass = coef * p ** k * (1 - p) ** (n - k);
    if (2 * k > n) total += mass;
    else if (2 * k === n) total += tie * mass;
  }
  return total;
}
