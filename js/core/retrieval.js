// Retrieval arithmetic for the 6.2 pages (Unit 6). Pure, no DOM. Builds on rag.js; no new maths, only the per-K and per-window views the figures need.
// Exports below: signature -> meaning.

// chunkSpans(len, size, overlap) -> [{ index, start, end }]. Word windows [start, end) as chunkWords cuts them: stride = size - overlap, last window clipped to len.
// Same inputs as chunkCount, and chunkSpans(...).length === chunkCount(...). Invalid size gives []. overlap is clamped to 0..size-1.

// metricsSweep(rels, total, allRels = rels) -> [{ K, found, recall, precision, hit, dcg, idcg, ndcg }], K = 1..rels.length.
// recall = found / total (coverage, NaN when total = 0); hit = RAG-deck "Recall@k".

// idcg: ideal order of the retrieved list (lecturer) unless allRels is given (textbook: every relevant chunk). ndcg NaN when idcg = 0.

// ivfWork({ n, cells, nprobe }) -> comparisons for one IVF query: nprobe * (n / cells) + cells (probed cells assumed equal in size, plus the cell centres).

// cosineAngle(a, b) -> degrees between two vectors, 0..180. NaN when either has zero length.

import { cosine } from "./tfidf.js";
import { dcgAt, hitRateAtK, idcgAt, ndcgAt, precisionAtK, recallAtK, relevantIn } from "./rag.js";

export function chunkSpans(len, size, overlap) {
  if (!Number.isFinite(size) || size < 1 || !Number.isFinite(len) || len < 1) return [];
  const s = Math.floor(size);
  const stride = Math.max(1, s - Math.min(Math.max(0, Math.floor(overlap)), s - 1));
  const out = [];
  for (let start = 0; ; start += stride) {
    out.push({ index: out.length, start, end: Math.min(start + s, len) });
    if (start + s >= len) break;
  }
  return out;
}

export const metricsSweep = (rels, total, allRels = rels) =>
  rels.map((_, i) => {
    const K = i + 1;
    return { K, found: relevantIn(rels, K), recall: recallAtK(rels, K, total), precision: precisionAtK(rels, K), hit: hitRateAtK(rels, K), dcg: dcgAt(rels, K), idcg: idcgAt(rels, K, allRels), ndcg: ndcgAt(rels, K, allRels) };
  });

export const ivfWork = ({ n, cells, nprobe }) => nprobe * (n / cells) + cells;

export const cosineAngle = (a, b) => {
  const c = cosine(a, b);
  return Number.isNaN(c) ? NaN : (Math.acos(Math.max(-1, Math.min(1, c))) * 180) / Math.PI;
};
