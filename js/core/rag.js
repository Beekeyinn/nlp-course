// RAG, retrieval metrics, vector search, agent gate (Units 5-6). Pure, no DOM. Reuses tfidf.js for toy embeddings.
// Exports below: signature -> meaning. Everything is a TOY: bag-of-words vectors, extractive "generation", seeded points.

// STOPWORDS: Set<string>. Function words dropped by contentTokens.
// contentTokens(text) -> string[]. tokenize(text) from tfidf.js minus stopwords; numbers kept.

// parseDocs(text) -> [{id:"D1", text}]. Documents are separated by blank lines; empty blocks skipped.

// chunkCount(len, size, overlap) -> integer. len <= size: 1; else 1 + ceil((len - size) / (size - overlap)).

// chunkWords(words, size, overlap) -> string[][]. Windows of size words, stride size - overlap, last reaches the end.
// size floored; non-finite or < 1 gives [] (chunkCount 0). overlap clamped to 0..size-1; stride >= 1.

// chunkDocs(docs, size, overlap) -> [{id:"C1", doc, start, end, overlap, words, text}]. start/end = word range [start, end) in its doc.
// overlap = words shared with the previous chunk of the same doc. Chunk ids run C1, C2, .. across all docs.

// retrieve(chunks, query, { k = 3, variant = "lecturer" }) -> { model, tokens, unknown, queryVector, scores, order, top, anyHit }.
// Embeds chunk texts with tfidf() (lecturer: idf = log10(N/df); sklearn: smoothed, L2).

// scores = cosine; NaN (zero vector) becomes 0. top = [{rank, index, id, score}], ties by chunk order.
// anyHit = some score > 0.

// rerank(chunks, retrieved, query) -> [{rank, newRank, index, id, score, coverage, rerankScore}].
// Toy cross-encoder: rerankScore = 0.5 cosine + 0.5 coverage.

// coverage = share of distinct query content words found in the chunk.
// Reorders retrieved.top only; ties keep the old rank.

// splitSentences(text) -> string[]. Cuts after . ! ? followed by space.

// groundedAnswer(chunks, ranked, query, maxSentences = 2) -> { abstain, sentences, text, cites }.
// Extractive toy: best-overlap sentences from the ranked chunks, each followed by its chunk id like [C2].

// No overlap anywhere: abstain = true and a fixed "context does not contain the answer" text.

// PARAMETRIC_MEMORY: string[]. Fixed sentences standing in for what a model "remembers" from pretraining (may be wrong for this handbook).
// closedBookAnswer(query) -> { text, overlap }. Best-overlap memory sentence, or a vague fallback when none overlaps.

// groundedness(answer, chunks, threshold = 0.6) -> { sentences, supportedCount, scoredCount, fraction, threshold }.
// support = max over chunks of (content words found in the chunk / content words in the sentence).

// sentences[i] = { sentence, tokens, support, chunk, supported, missing, noContent }. Citations like [C1] are removed first.
// A sentence with no content words has noContent = true, support NaN, supported null; it is left out of scoredCount and fraction.

// fraction = supportedCount / scoredCount; NaN when no sentence is scored.

// buildRagPrompt(query, chunks, ranked) -> string. System rule, context blocks [C#], then the question.

// relevantIn(rels, K) -> count of rel > 0 in the first K. recallAtK(rels, K, total) -> relevantIn / total (NaN if total = 0).
// precisionAtK(rels, K) -> relevantIn / K. hitRateAtK(rels, K) -> 1 if any relevant in top K else 0 (Variant: RAG deck "Recall@k").

// reciprocalRank(rels) -> 1 / rank of first rel > 0, or 0. mrr(ranks) -> mean of 1 / rank; rank 0 or null counts 0.

// dcgTerms(rels, K) -> [{rank, rel, gain, discount, term}]. gain = 2^rel - 1, discount = log2(rank + 1), term = gain / discount.

// dcgAt(rels, K) -> sum of terms. idealRels(rels) -> rels sorted descending.
// idcgAt(rels, K, allRels = rels) -> dcgAt(idealRels(allRels), K). Default = lecturer form: ideal order of the retrieved list only.

// ndcgAt(rels, K, allRels = rels) -> dcg / idcg; NaN when idcg = 0 (no relevant result).
// Variant: pass allRels = retrieved grades plus every relevant chunk that was missed (textbook IDCG); it can only lower nDCG.

// denseRetrieval(q, C, k) -> { dots, norms, qNorm, cosines, order, top }. Rows of C are chunk vectors; cosine NaN becomes 0 in order.
// rankOf(scores) -> number[]. Rank of each score, 1 = largest, ties by index.

// makePoints(n = 60, { clusters = 6, seed = 7, spread = 0.6 }) -> number[][]. Points near cluster centres on a ring of radius 3.
// kmeans(points, c, { iters = 10 }) -> { centroids, assign }. Farthest-first start from point 0, so it is deterministic.

// exactSearch(points, q, k) -> [{i, d}]. Brute force: Euclidean distance to all points, nearest first, ties by index.

// ivfSearch(points, index, q, k, nprobe) -> { probed, candidates, scanned, top }. Rank cells by centre distance, scan nprobe cells.

// recallOf(approx, exact) -> share of the exact ids found by approx.
// probeCurve(points, index, q, k) -> [{nprobe, recall, scanned}] for nprobe = 1..cells.

// deadlineCheck({ release, today, window, threshold }) -> { deadline, remaining, open, urgent, draft, action, needsApproval }.
// deadline = release + window; remaining = deadline - today; urgent = open and remaining <= threshold.

// action: "draft" when urgent, "report" when open but not urgent, "closed" otherwise. A drafted email is only sent after approval, so needsApproval = (action === "draft").

// indexMemory({ n, dim, pqBytes }) -> { flat, pq, ratio }. flat = n * dim * 4 bytes (float32); pq = n * pqBytes; ratio = flat / pq.

import { cosine, tokenize, tfidf, rankDocuments } from "./tfidf.js";
import { gaussian, makeRng } from "./attention.js";
import { maxOf, minOf } from "./num.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);

export const STOPWORDS = new Set(
  "a an the of to in on at by for with and or is are was were be been do does did i my me you your we it its this that these those how what when which who can may will have has had as from after about than then so if".split(" "),
);
export const contentTokens = (text) => tokenize(text).filter((w) => !STOPWORDS.has(w));

// ---- documents and chunks ----

export const parseDocs = (text) =>
  String(text)
    .split(/\n\s*\n/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t, i) => ({ id: `D${i + 1}`, text: t }));

const validSize = (size) => Number.isFinite(size) && size >= 1;
const fixSize = (size) => Math.max(1, Math.floor(size));
const fixOverlap = (size, overlap) => Math.min(Math.max(0, Math.floor(overlap)), fixSize(size) - 1);

export function chunkCount(len, size, overlap) {
  if (!validSize(size)) return 0;
  const s = fixSize(size);
  if (len <= s) return 1;
  return 1 + Math.ceil((len - s) / Math.max(1, s - fixOverlap(s, overlap)));
}

export function chunkWords(words, size, overlap) {
  if (!validSize(size)) return [];
  const s = fixSize(size);
  const stride = Math.max(1, s - fixOverlap(s, overlap));
  const out = [];
  for (let start = 0; ; start += stride) {
    out.push(words.slice(start, start + s));
    if (start + s >= words.length) break;
  }
  return out;
}

export function chunkDocs(docs, size, overlap) {
  if (!validSize(size)) return [];
  const s = fixSize(size);
  const o = fixOverlap(s, overlap);
  const out = [];
  for (const d of docs) {
    const words = d.text.trim().split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    chunkWords(words, s, o).forEach((w, i) => {
      const start = i * (s - o);
      out.push({ id: `C${out.length + 1}`, doc: d.id, start, end: start + w.length, overlap: i === 0 ? 0 : o, words: w, text: w.join(" ") });
    });
  }
  return out;
}

// ---- retrieval ----

export function retrieve(chunks, query, { k = 3, variant = "lecturer" } = {}) {
  if (!chunks.length) return { model: null, tokens: [], unknown: [], queryVector: [], scores: [], order: [], top: [], anyHit: false };
  const model = tfidf(chunks.map((c) => c.text), { variant });
  const r = rankDocuments(model, query);
  const scores = r.scores.map((s) => (Number.isNaN(s) ? 0 : s));
  const order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a] || a - b);
  const top = order.slice(0, k).map((i, j) => ({ rank: j + 1, index: i, id: chunks[i].id, score: scores[i] }));
  return { model, tokens: r.tokens, unknown: r.unknown, queryVector: r.vector, scores, order, top, anyHit: scores.some((s) => s > 0) };
}

export function rerank(chunks, retrieved, query) {
  const q = [...new Set(contentTokens(query))];
  return retrieved.top
    .map((t) => {
      const words = new Set(tokenize(chunks[t.index].text));
      const coverage = q.length ? q.filter((w) => words.has(w)).length / q.length : 0;
      return { ...t, coverage, rerankScore: 0.5 * t.score + 0.5 * coverage };
    })
    .sort((a, b) => b.rerankScore - a.rerankScore || a.rank - b.rank)
    .map((r, i) => ({ ...r, newRank: i + 1 }));
}

// ---- generation, hallucination, grounding ----

export const splitSentences = (text) =>
  String(text)
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

export function groundedAnswer(chunks, ranked, query, maxSentences = 2) {
  const q = [...new Set(contentTokens(query))];
  const cands = [];
  const seen = new Set();
  ranked.forEach((r, ri) =>
    splitSentences(chunks[r.index].text).forEach((s, si) => {
      const toks = new Set(tokenize(s));
      const overlap = q.filter((w) => toks.has(w)).length;
      if (overlap > 0 && !seen.has(s)) {
        seen.add(s);
        cands.push({ text: s, cite: chunks[r.index].id, overlap, complete: /[.!?]$/.test(s), ri, si });
      }
    }),
  );
  // Ties on overlap: whole sentences beat chunk-cut fragments.
  cands.sort((a, b) => b.overlap - a.overlap || b.complete - a.complete || a.ri - b.ri || a.si - b.si);
  const sentences = cands.slice(0, maxSentences);
  if (!sentences.length) return { abstain: true, sentences: [], text: "The retrieved context does not contain the answer.", cites: [] };
  return { abstain: false, sentences, text: sentences.map((s) => `${s.text} [${s.cite}]`).join(" "), cites: [...new Set(sentences.map((s) => s.cite))] };
}

export const PARAMETRIC_MEMORY = [
  "Most universities allow a grade review within 14 days of the result.",
  "Parking permits are usually renewed every year.",
  "Exam results are normally released two weeks after the exam.",
];

export function closedBookAnswer(query) {
  const q = new Set(contentTokens(query));
  const scored = PARAMETRIC_MEMORY.map((text) => ({ text, overlap: contentTokens(text).filter((w) => q.has(w)).length }));
  const best = scored.reduce((a, b) => (b.overlap > a.overlap ? b : a));
  return best.overlap > 0 ? best : { text: "I am not sure, but I think it depends on the university.", overlap: 0 };
}

export function groundedness(answer, chunks, threshold = 0.6) {
  const sets = chunks.map((c) => new Set(contentTokens(c.text)));
  const sentences = splitSentences(String(answer).replace(/\[[^\]]*\]/g, "")).map((sentence) => {
    const tokens = [...new Set(contentTokens(sentence))];
    if (!tokens.length) return { sentence, tokens, support: NaN, chunk: null, supported: null, missing: [], noContent: true };
    const scores = sets.map((s) => tokens.filter((w) => s.has(w)).length / tokens.length);
    const support = scores.length ? maxOf(scores) : 0;
    const bi = scores.indexOf(support);
    return { sentence, tokens, support, chunk: bi >= 0 ? chunks[bi].id : null, supported: support >= threshold, missing: bi >= 0 ? tokens.filter((w) => !sets[bi].has(w)) : tokens, noContent: false };
  });
  const scored = sentences.filter((s) => !s.noContent);
  const supportedCount = scored.filter((s) => s.supported).length;
  return { sentences, supportedCount, scoredCount: scored.length, fraction: scored.length ? supportedCount / scored.length : NaN, threshold };
}

export function buildRagPrompt(query, chunks, ranked) {
  const ctx = ranked.map((r) => `[${chunks[r.index].id}] ${chunks[r.index].text}`);
  return ["Answer only from the context. If it is not there, say the context is insufficient.", "", "Context:", ...ctx, "", `Question: ${query}`].join("\n");
}

// ---- retrieval metrics, lecturer forms ----

export const relevantIn = (rels, K) => rels.slice(0, K).filter((r) => r > 0).length;
export const recallAtK = (rels, K, total) => (total > 0 ? relevantIn(rels, K) / total : NaN);
export const precisionAtK = (rels, K) => relevantIn(rels, K) / K;
export const hitRateAtK = (rels, K) => (relevantIn(rels, K) > 0 ? 1 : 0);

export const reciprocalRank = (rels) => {
  const i = rels.findIndex((r) => r > 0);
  return i < 0 ? 0 : 1 / (i + 1);
};
export const mrr = (ranks) => sum(ranks.map((r) => (r > 0 ? 1 / r : 0))) / ranks.length;

export const dcgTerms = (rels, K) =>
  rels.slice(0, K).map((rel, i) => {
    const gain = 2 ** rel - 1;
    const discount = Math.log2(i + 2);
    return { rank: i + 1, rel, gain, discount, term: gain / discount };
  });
export const dcgAt = (rels, K) => sum(dcgTerms(rels, K).map((t) => t.term));
export const idealRels = (rels) => rels.slice().sort((a, b) => b - a);
export const idcgAt = (rels, K, allRels = rels) => dcgAt(idealRels(allRels), K);
export function ndcgAt(rels, K, allRels = rels) {
  const ideal = idcgAt(rels, K, allRels);
  return ideal > 0 ? dcgAt(rels, K) / ideal : NaN;
}

// ---- dense retrieval by hand ----

export function denseRetrieval(q, C, k = 2) {
  const dots = C.map((c) => sum(c.map((x, i) => x * q[i])));
  const norms = C.map((c) => Math.sqrt(sum(c.map((x) => x * x))));
  const cosines = C.map((c) => cosine(q, c));
  const key = cosines.map((x) => (Number.isNaN(x) ? 0 : x));
  const order = key.map((_, i) => i).sort((a, b) => key[b] - key[a] || a - b);
  return { dots, norms, qNorm: Math.sqrt(sum(q.map((x) => x * x))), cosines, order, top: order.slice(0, k) };
}

export const rankOf = (scores) => {
  const order = scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a] || a - b);
  const ranks = scores.map(() => 0);
  order.forEach((i, r) => (ranks[i] = r + 1));
  return ranks;
};

// ---- vector search: exact vs inverted-file (IVF) ----

export function makePoints(n = 60, { clusters = 6, seed = 7, spread = 0.6 } = {}) {
  const rng = makeRng(seed);
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * (i % clusters)) / clusters;
    return [3 * Math.cos(a) + spread * gaussian(rng), 3 * Math.sin(a) + spread * gaussian(rng)];
  });
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const nearest = (p, cents) => cents.reduce((best, c, j) => (dist(p, c) < dist(p, cents[best]) ? j : best), 0);

export function kmeans(points, c, { iters = 10 } = {}) {
  const centroids = [points[0].slice()];
  while (centroids.length < c) {
    let pick = 0;
    let far = -1;
    points.forEach((p, i) => {
      const d = minOf(centroids.map((q) => dist(p, q)));
      if (d > far) [far, pick] = [d, i];
    });
    centroids.push(points[pick].slice());
  }
  for (let it = 0; it < iters; it++) {
    const assign = points.map((p) => nearest(p, centroids));
    centroids.forEach((_, j) => {
      const mem = points.filter((__, i) => assign[i] === j);
      if (mem.length) centroids[j] = [sum(mem.map((p) => p[0])) / mem.length, sum(mem.map((p) => p[1])) / mem.length];
    });
  }
  return { centroids, assign: points.map((p) => nearest(p, centroids)) };
}

const byDist = (points, ids, q) => ids.map((i) => ({ i, d: dist(points[i], q) })).sort((a, b) => a.d - b.d || a.i - b.i);

export const exactSearch = (points, q, k) => byDist(points, points.map((_, i) => i), q).slice(0, k);

export function ivfSearch(points, index, q, k, nprobe) {
  const cells = index.centroids.map((c, j) => ({ j, d: dist(c, q) })).sort((a, b) => a.d - b.d || a.j - b.j);
  const probed = cells.slice(0, nprobe).map((c) => c.j);
  const candidates = points.map((_, i) => i).filter((i) => probed.includes(index.assign[i]));
  return { probed, candidates, scanned: candidates.length, top: byDist(points, candidates, q).slice(0, k) };
}

export const recallOf = (approx, exact) => approx.filter((a) => exact.some((e) => e.i === a.i)).length / exact.length;

export const probeCurve = (points, index, q, k) => {
  const exact = exactSearch(points, q, k);
  return index.centroids.map((_, j) => {
    const r = ivfSearch(points, index, q, k, j + 1);
    return { nprobe: j + 1, recall: recallOf(r.top, exact), scanned: r.scanned };
  });
};

// ---- agent approval gate ----

export function deadlineCheck({ release, today, window, threshold }) {
  const deadline = release + window;
  const remaining = deadline - today;
  const open = remaining >= 0;
  const urgent = open && remaining <= threshold;
  const action = urgent ? "draft" : open ? "report" : "closed";
  return { deadline, remaining, open, urgent, draft: urgent, action, needsApproval: action === "draft" };
}

// ---- index memory (research depth) ----

export function indexMemory({ n, dim, pqBytes }) {
  const flat = n * dim * 4;
  const pq = n * pqBytes;
  return { flat, pq, ratio: pq > 0 ? flat / pq : NaN };
}
