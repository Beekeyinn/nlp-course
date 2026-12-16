// Generation maths (Unit 6). Pure, no DOM. No imports needed.
// Note: default base is e here; ngram.js entropy is base 2.
// Signatures:
//   entropy(probs, base = Math.E) -> number   // -sum p log p; 0 log 0 = 0; NaN on bad probs
//   tokenLoss(p) -> number                    // -ln p; local copy, no foundation.js import
//   contextBudget({ window, system, query, chunk, reserve }) -> { fit, used }
//     fit = max(0, floor((window - system - query - reserve) / chunk)); used = system+query+reserve+fit*chunk

export function entropy(probs, base = Math.E) {
  if (!(base > 0) || base === 1 || probs.length === 0 || probs.some((p) => !Number.isFinite(p) || p < 0 || p > 1)) return NaN;
  const h = -probs.reduce((s, p) => (p === 0 ? s : s + p * Math.log(p)), 0);
  return (h === 0 ? 0 : h) / Math.log(base); // avoid -0
}

export function tokenLoss(p) {
  if (!(p >= 0 && p <= 1)) return NaN;
  return p === 1 ? 0 : -Math.log(p);
}

export function contextBudget({ window, system, query, chunk, reserve }) {
  const nums = [window, system, query, chunk, reserve];
  if (nums.some((x) => !Number.isFinite(x)) || chunk <= 0) return { fit: NaN, used: NaN };
  const fit = Math.max(0, Math.floor((window - system - query - reserve) / chunk));
  return { fit, used: system + query + reserve + fit * chunk };
}
