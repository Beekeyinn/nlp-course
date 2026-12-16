// Grounding maths for RAG (Unit 6). Pure, no DOM. No imports needed.
// Signatures:
//   rrfFuse(rankings, k = 60) -> [{ id, score }]       // sum 1/(k+rank), rank 1-based; ties: first-seen first
//   hybridScore(dense, sparse, alpha) -> number[]      // alpha*dense + (1-alpha)*sparse; NaN if alpha not in 0..1
//   claimSupport(labels) -> { supported, total, rate } // rate NaN when total 0
//   citationScores({ cited, supporting }) -> { correct, precision, recall, f1 } // NaN-safe
//   abstain(scores, threshold) -> { best, bestIndex, answer } // answer iff best >= threshold

export function rrfFuse(rankings, k = 60) {
  const acc = new Map(); // id -> { id, score }; Map keeps first-seen order
  for (const ranking of rankings) {
    ranking.forEach((id, i) => {
      if (!acc.has(id)) acc.set(id, { id, score: 0 });
      acc.get(id).score += 1 / (k + i + 1);
    });
  }
  // stable sort: ties within 1e-12 (float noise) keep first-seen order
  return [...acc.values()].sort((a, b) => (Math.abs(b.score - a.score) > 1e-12 ? b.score - a.score : 0));
}

export function hybridScore(dense, sparse, alpha) {
  const ok = Number.isFinite(alpha) && alpha >= 0 && alpha <= 1;
  return dense.map((d, i) => (ok ? alpha * d + (1 - alpha) * sparse[i] : NaN));
}

export function claimSupport(labels) {
  const total = labels.length;
  const supported = labels.filter(Boolean).length;
  return { supported, total, rate: total === 0 ? NaN : supported / total };
}

export function citationScores({ cited, supporting }) {
  const sup = new Set(supporting);
  const uniq = new Set(cited); // dedupe cited
  const correct = [...uniq].filter((c) => sup.has(c)).length;
  const precision = uniq.size === 0 ? NaN : correct / uniq.size;
  const recall = sup.size === 0 ? NaN : correct / sup.size;
  const f1 = Number.isNaN(precision) || Number.isNaN(recall) ? NaN : precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { correct, precision, recall, f1 };
}

export function abstain(scores, threshold) {
  let bestIndex = -1; // NaN scores skipped; strict > keeps first on tie
  scores.forEach((s, i) => { if (!Number.isNaN(s) && (bestIndex < 0 || s > scores[bestIndex])) bestIndex = i; });
  if (bestIndex < 0) return { best: NaN, bestIndex: -1, answer: false };
  const best = scores[bestIndex];
  return { best, bestIndex, answer: best >= threshold };
}
