// node:test for js/core/rag.js. Expected values come from tests/fixtures/reference/rag.json (NumPy), one entry per case in
// tests/cases/rag.json. Tolerance 1e-9. Property, NaN-edge and problem-bank checks sit below the reference cover.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/rag.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const { fixtures, ...fns } = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/rag.json"), "utf8"));
const refP = runReference("rag");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

const check = async (fn, id, actual) => assertClose(actual, (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of fns[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};
const sum = (xs) => xs.reduce((a, b) => a + b, 0);
const r4 = (x) => Math.round(x * 1e4) / 1e4;
const points = (make) => core.makePoints(make.n, make);

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(fns).sort(), exported);
});

test("constants match the reference", async () => {
  const ref = (await refP).constants;
  assert.deepEqual([...core.STOPWORDS].sort(), ref.STOPWORDS);
  assert.deepEqual(core.PARAMETRIC_MEMORY, ref.PARAMETRIC_MEMORY);
});

// ---- documents and chunks ----
cover("contentTokens", (c) => core.contentTokens(c.text));
cover("parseDocs", (c) => core.parseDocs(c.text));
cover("chunkCount", (c) => core.chunkCount(c.len, c.size, c.overlap));
cover("chunkWords", (c) => core.chunkWords(c.words, c.size, c.overlap));
cover("chunkDocs", (c) => core.chunkDocs(fixtures.docs, c.size, c.overlap));

// ---- retrieval ----
cover("retrieve", (c) => {
  const r = core.retrieve(fixtures.chunks, c.query, { k: c.k, variant: c.variant });
  return { tokens: r.tokens, unknown: r.unknown, scores: r.scores, order: r.order, top: r.top, anyHit: r.anyHit };
});
cover("rerank", (c) => core.rerank(fixtures.chunks, { top: c.top }, c.query));
cover("splitSentences", (c) => core.splitSentences(c.text));

// ---- generation and grounding ----
cover("groundedAnswer", (c) => core.groundedAnswer(fixtures.chunks, c.ranked, c.query, c.maxSentences));
cover("closedBookAnswer", (c) => core.closedBookAnswer(c.query));
// The reference writes NaN as "NaN" (JSON has no NaN); map the same way here.
const nanStr = (x) =>
  typeof x === "number" && Number.isNaN(x) ? "NaN" : Array.isArray(x) ? x.map(nanStr) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nanStr(v)])) : x;
cover("groundedness", (c) => nanStr(core.groundedness(c.answer, c.chunks ?? fixtures.chunks, c.threshold)));
cover("buildRagPrompt", (c) => core.buildRagPrompt(c.query, fixtures.chunks, c.ranked));

// ---- retrieval metrics ----
cover("relevantIn", (c) => core.relevantIn(c.rels, c.K));
cover("recallAtK", (c) => core.recallAtK(c.rels, c.K, c.total));
cover("precisionAtK", (c) => core.precisionAtK(c.rels, c.K));
cover("hitRateAtK", (c) => core.hitRateAtK(c.rels, c.K));
cover("reciprocalRank", (c) => core.reciprocalRank(c.rels));
cover("mrr", (c) => core.mrr(c.ranks));
cover("dcgTerms", (c) => core.dcgTerms(c.rels, c.K));
cover("dcgAt", (c) => core.dcgAt(c.rels, c.K));
cover("idealRels", (c) => core.idealRels(c.rels));
cover("idcgAt", (c) => core.idcgAt(c.rels, c.K, c.allRels));
cover("ndcgAt", (c) => core.ndcgAt(c.rels, c.K, c.allRels));

// ---- dense retrieval and vector search ----
cover("denseRetrieval", (c) => {
  const r = core.denseRetrieval(c.q, c.C, c.k);
  return { dots: r.dots, norms: r.norms, qNorm: r.qNorm, cosines: r.cosines, order: r.order, top: r.top };
});
cover("rankOf", (c) => core.rankOf(c.scores));
cover("makePoints", (c) => core.makePoints(c.n, { clusters: c.clusters, seed: c.seed, spread: c.spread }));
cover("kmeans", (c) => core.kmeans(points(c.make), c.c, { iters: c.iters }));
cover("exactSearch", (c) => core.exactSearch(points(c.make), c.q, c.k));
cover("ivfSearch", (c) => {
  const pts = points(c.make);
  return core.ivfSearch(pts, core.kmeans(pts, c.c), c.q, c.k, c.nprobe);
});
cover("recallOf", (c) => core.recallOf(c.approx, c.exact));
cover("probeCurve", (c) => {
  const pts = points(c.make);
  return core.probeCurve(pts, core.kmeans(pts, c.c), c.q, c.k);
});

// ---- approval gate and index memory ----
cover("deadlineCheck", (c) => core.deadlineCheck({ release: c.release, today: c.today, window: c.window, threshold: c.threshold }));
cover("indexMemory", (c) => core.indexMemory({ n: c.n, dim: c.dim, pqBytes: c.pqBytes }));

// ---- problem bank (notes/problem-bank.md), checked at the bank's own precision ----
test("problem bank VAR-evaluation-3: Recall@5 0.75, Precision@5 0.6, RR 0.5, nDCG@5 0.7123, MRR 0.5667", () => {
  const rels = [0, 1, 1, 0, 1];
  assert.equal(core.recallAtK(rels, 5, 4), 0.75);
  assert.equal(core.precisionAtK(rels, 5), 0.6);
  assert.equal(core.reciprocalRank(rels), 0.5);
  assert.equal(r4(core.ndcgAt(rels, 5)), 0.7123);
  assert.equal(r4(core.mrr([2, 1, 5])), 0.5667);
});

test("problem bank PB-evaluation-06: Recall@5 1.0 and Precision@5 0.40 for relevant ranks 1 and 3 of 2 relevant", () => {
  const rels = [1, 0, 1, 0, 0];
  assert.equal(core.recallAtK(rels, 5, 2), 1);
  assert.equal(r4(core.precisionAtK(rels, 5)), 0.4);
});

test("problem bank PB-evaluation-07: MRR for first relevant ranks 1, 2, 4 is 0.5833", () => {
  assert.equal(r4(core.mrr([1, 2, 4])), 0.5833);
});

test("problem bank PB-evaluation-08: DCG@4 8.9307, IDCG@4 9.3928, nDCG@4 0.9508 (gain 2^rel - 1)", () => {
  const rels = [3, 0, 2, 1];
  assert.equal(r4(core.dcgAt(rels, 4)), 8.9307);
  assert.equal(r4(core.idcgAt(rels, 4)), 9.3928);
  assert.equal(r4(core.ndcgAt(rels, 4)), 0.9508);
});

test("problem bank VAR-foundation-rag-1: cosines 0.9487, 0.7071, 0 and top-2 are c1, c2", () => {
  const r = core.denseRetrieval([1, 1], [[2, 1], [0, 3], [-1, 1]], 2);
  assert.deepEqual(r.cosines.map(r4), [0.9487, 0.7071, 0]);
  assert.deepEqual(r.top, [0, 1]);
});

test("problem bank VAR-foundation-rag-3: 1,000 tokens with 200/50 chunks gives 7 chunks, last one 100 tokens", () => {
  const words = Array.from({ length: 1000 }, (_, i) => `t${i}`);
  const chunks = core.chunkWords(words, 200, 50);
  assert.equal(chunks.length, 7);
  assert.equal(chunks.at(-1).length, 100);
  assert.equal(chunks.at(-1).at(-1), "t999");
  assert.equal(core.chunkCount(1000, 200, 50), 7);
});

test("problem bank VAR-foundation-rag-4: release 12, today 20, 10-day window, 3-day threshold drafts and needs approval", () => {
  const r = core.deadlineCheck({ release: 12, today: 20, window: 10, threshold: 3 });
  assert.equal(r.deadline, 22);
  assert.equal(r.remaining, 2);
  assert.equal(r.draft, true);
  assert.equal(r.action, "draft");
  assert.equal(r.needsApproval, true);
});

test("deadlineCheck: action is draft, report or closed, and needsApproval only for draft", () => {
  const base = { release: 12, window: 10, threshold: 3 };
  assert.equal(core.deadlineCheck({ ...base, today: 14 }).action, "report");
  assert.equal(core.deadlineCheck({ ...base, today: 14 }).needsApproval, false);
  assert.equal(core.deadlineCheck({ ...base, today: 23 }).action, "closed");
  assert.equal(core.deadlineCheck({ ...base, today: 23 }).needsApproval, false);
  assert.equal(core.deadlineCheck({ ...base, today: 20 }).needsApproval, true);
});

test("nDCG invariant: adding a missed relevant item to allRels never raises nDCG", () => {
  const cases = [
    { rels: [1, 0, 0], K: 3 },
    { rels: [0, 2, 0, 1], K: 4 },
    { rels: [3, 0, 2, 1], K: 4 },
    { rels: [0, 1, 1, 0, 1], K: 5 },
  ];
  for (const { rels, K } of cases) {
    const base = core.ndcgAt(rels, K);
    for (const extra of [[1], [2], [1, 3], [3, 3, 1]]) {
      const all = [...rels, ...extra];
      const lowered = core.ndcgAt(rels, K, all);
      assert.ok(lowered <= base + 1e-12, `rels ${rels} K ${K} extra ${extra}: ${lowered} > ${base}`);
    }
  }
});

// ---- NaN edges (the reference cannot emit NaN, so these are asserted here) ----
test("NaN edges: no relevant result, empty totals, empty answer, zero-vector cosine, zero PQ bytes", () => {
  assert.ok(Number.isNaN(core.recallAtK([0, 1], 2, 0)));
  assert.ok(Number.isNaN(core.ndcgAt([0, 0, 0], 3)));
  assert.ok(Number.isNaN(core.mrr([])));
  assert.ok(Number.isNaN(core.groundedness("", fixtures.chunks).fraction));
  assert.ok(Number.isNaN(core.indexMemory({ n: 10, dim: 4, pqBytes: 0 }).ratio));
  const r = core.denseRetrieval([1, 1], [[0, 0], [1, 0]], 2);
  assert.ok(Number.isNaN(r.cosines[0]));
  assert.deepEqual(r.order, [1, 0], "zero vector scores 0 in the order");
});

test("empty inputs: no chunks, no docs, no ranked context", () => {
  assert.deepEqual(core.retrieve([], "anything"), { model: null, tokens: [], unknown: [], queryVector: [], scores: [], order: [], top: [], anyHit: false });
  assert.deepEqual(core.chunkDocs([{ id: "D1", text: "   " }], 3, 1), []);
  assert.equal(core.groundedAnswer(fixtures.chunks, [], "review").abstain, true);
});

// ---- retrieval properties ----
test("retrieve: top-k is sorted by score with ties by chunk order, and anyHit matches the scores", () => {
  const r = core.retrieve(fixtures.chunks, "review request results period");
  for (let i = 1; i < r.order.length; i++) {
    const a = r.order[i - 1];
    const b = r.order[i];
    assert.ok(r.scores[a] > r.scores[b] || (r.scores[a] === r.scores[b] && a < b), "order");
  }
  assert.equal(r.anyHit, r.scores.some((s) => s > 0));
  assert.deepEqual(r.top.map((t) => t.rank), [1, 2, 3].slice(0, r.top.length));
});

test("rerank: rerankScore is 0.5 cosine + 0.5 coverage, newRank is a permutation of 1..n", () => {
  const top = [
    { rank: 1, index: 0, id: "C1", score: 0.4 },
    { rank: 2, index: 2, id: "C3", score: 0.3 },
    { rank: 3, index: 3, id: "C4", score: 0.9 },
  ];
  const out = core.rerank(fixtures.chunks, { top }, "review request");
  for (const r of out) assertClose([r.rerankScore], [0.5 * r.score + 0.5 * r.coverage], TOL, "blend");
  assert.deepEqual(out.map((r) => r.newRank).sort(), [1, 2, 3]);
});

test("groundedness: supported flags follow the threshold and the fraction stays in [0, 1]", () => {
  const answer = "The review must be requested within 10 working days [C1]. Parking is free on Sundays.";
  for (const threshold of [0, 0.3, 0.6, 0.9, 1]) {
    const g = core.groundedness(answer, fixtures.chunks, threshold);
    for (const s of g.sentences) {
      assert.equal(s.noContent, false);
      assert.equal(s.supported, s.support >= threshold);
    }
    assert.ok(g.fraction >= 0 && g.fraction <= 1);
    assert.equal(g.scoredCount, g.sentences.length);
    assert.equal(g.supportedCount, g.sentences.filter((s) => s.supported).length);
  }
});

test("groundedness: a sentence with no content words is not scored and stays out of scoredCount and fraction", () => {
  const g = core.groundedness("The of and. Parking is free on Sundays.", fixtures.chunks);
  const [stop, parking] = g.sentences;
  assert.deepEqual(stop, { sentence: "The of and.", tokens: [], support: NaN, chunk: null, supported: null, missing: [], noContent: true });
  assert.ok(Number.isNaN(stop.support));
  assert.equal(stop.supported, null);
  assert.equal(parking.noContent, false);
  assert.equal(g.scoredCount, 1);
  assert.equal(g.supportedCount, 0);
  assert.equal(g.fraction, 0);
});

test("groundedness: when every sentence is no-content, scoredCount is 0 and fraction is NaN", () => {
  const g = core.groundedness("The of and. A an the.", fixtures.chunks);
  assert.equal(g.scoredCount, 0);
  assert.equal(g.supportedCount, 0);
  assert.ok(Number.isNaN(g.fraction));
});

test("groundedAnswer: every cited id is a chunk that was ranked, and cites are unique", () => {
  const ranked = [{ index: 0 }, { index: 2 }, { index: 1 }];
  const a = core.groundedAnswer(fixtures.chunks, ranked, "review request results parking", 5);
  const ids = new Set(ranked.map((r) => fixtures.chunks[r.index].id));
  for (const c of a.cites) assert.ok(ids.has(c), c);
  assert.equal(new Set(a.cites).size, a.cites.length);
});

test("chunkWords: window count matches chunkCount, windows cover every word, and starts step by the stride", () => {
  for (const [n, size, overlap] of [[1, 3, 1], [5, 3, 1], [10, 4, 2], [17, 5, 0], [9, 4, 3], [30, 7, 6]]) {
    const words = Array.from({ length: n }, (_, i) => i);
    const wins = core.chunkWords(words, size, overlap);
    assert.equal(wins.length, core.chunkCount(n, size, overlap), `count ${n}/${size}/${overlap}`);
    assert.equal(wins.at(-1).at(-1), n - 1, "last word covered");
    const stride = size - Math.min(overlap, size - 1);
    wins.forEach((w, i) => {
      assert.ok(w.length <= size);
      assert.equal(w[0], i * stride, "start");
    });
  }
});

test("chunkDocs: ids run C1..Cn across documents, text is the joined words, and overlap is the words shared with the previous chunk", () => {
  const out = core.chunkDocs(fixtures.docs, 4, 2);
  assert.deepEqual(out.map((c) => c.id), out.map((_, i) => `C${i + 1}`));
  for (const c of out) assert.equal(c.text, c.words.join(" "));
  assert.equal(out[0].overlap, 0);
  assert.equal(out[1].overlap, 2);
  assert.equal(out.filter((c) => c.doc === "D2").length, 0, "blank doc skipped");
});

// ---- k-means and IVF ----
test("makePoints and kmeans are deterministic: two calls give the same numbers", () => {
  assert.deepEqual(core.makePoints(60), core.makePoints(60));
  const pts = core.makePoints(60);
  assert.deepEqual(core.kmeans(pts, 6), core.kmeans(pts, 6));
});

test("kmeans: every point is assigned to its nearest final centroid", () => {
  const pts = core.makePoints(60, { clusters: 6, seed: 7, spread: 0.6 });
  const { centroids, assign } = core.kmeans(pts, 6);
  pts.forEach((p, i) => {
    const d = (c) => Math.hypot(p[0] - c[0], p[1] - c[1]);
    const best = centroids.reduce((b, c, j) => (d(c) < d(centroids[b]) ? j : b), 0);
    assert.equal(assign[i], best, `point ${i}`);
  });
});

test("IVF: probing every cell gives exact kNN, recall 1.0, for several seeds and cell counts", () => {
  for (const [seed, c] of [[7, 6], [3, 4], [11, 2], [42, 3]]) {
    const pts = core.makePoints(60, { clusters: 6, seed, spread: 0.6 });
    const index = core.kmeans(pts, c);
    for (const q of [[0, 3], [-2, 1], [3, -3]]) {
      const exact = core.exactSearch(pts, q, 5);
      const all = core.ivfSearch(pts, index, q, 5, c);
      assert.deepEqual(all.top, exact, `seed ${seed} c ${c} q ${q}`);
      assert.equal(core.recallOf(all.top, exact), 1);
      assert.equal(all.scanned, pts.length);
    }
    const curve = core.probeCurve(pts, index, [0, 3], 5);
    assert.equal(curve.at(-1).recall, 1);
  }
});

test("probeCurve: recall never falls as more cells are probed", () => {
  const pts = core.makePoints(60, { clusters: 6, seed: 7, spread: 0.6 });
  const curve = core.probeCurve(pts, core.kmeans(pts, 6), [0.5, 2.5], 5);
  for (let i = 1; i < curve.length; i++) assert.ok(curve[i].recall >= curve[i - 1].recall, `nprobe ${i + 1}`);
});

test("ivfSearch and exactSearch are deterministic and break distance ties by index", () => {
  const pts = [[0, 0], [1, 0], [0, 0]];
  assert.deepEqual(core.exactSearch(pts, [0, 0], 2), [{ i: 0, d: 0 }, { i: 2, d: 0 }]);
  const pts2 = core.makePoints(60);
  const idx = core.kmeans(pts2, 6);
  assert.deepEqual(core.ivfSearch(pts2, idx, [0, 3], 4, 2), core.ivfSearch(pts2, idx, [0, 3], 4, 2));
});

test("recallOf is the share of exact ids found, and ignores distances", () => {
  assert.equal(core.recallOf([{ i: 1, d: 99 }, { i: 2, d: 0 }], [{ i: 1, d: 0 }, { i: 2, d: 0 }]), 1);
});

// ---- metric properties ----
test("retrieval metrics: nDCG lies in [0, 1], is 1 for the ideal ordering, and recall never falls with K", () => {
  const rels = [0, 2, 1, 0, 3, 0, 1];
  for (let K = 1; K <= rels.length; K++) {
    const n = core.ndcgAt(rels, K);
    assert.ok(n >= 0 && n <= 1 + 1e-12, `ndcg K=${K}`);
    if (rels[0] > 0) assert.ok(n > 0, `ndcg positive when the top hit is relevant, K=${K}`);
    if (K > 1) assert.ok(core.recallAtK(rels, K, 4) >= core.recallAtK(rels, K - 1, 4));
    assert.equal(core.hitRateAtK(rels, K), core.relevantIn(rels, K) > 0 ? 1 : 0);
  }
  assertClose([core.ndcgAt([3, 2, 1, 0], 4)], [1], TOL, "ideal ordering");
  assertClose([core.precisionAtK(rels, 4) * 4], [core.relevantIn(rels, 4)], TOL, "precision * K");
});

test("dcg terms: gain is 2^rel - 1 and discount is log2(rank + 1), starting at rank 1", () => {
  const t = core.dcgTerms([2, 0, 1], 3);
  assert.deepEqual(t.map((x) => x.rank), [1, 2, 3]);
  assertClose([t[0].discount], [1], TOL, "rank 1 discount");
  assertClose([t[0].gain, t[2].gain], [3, 1], TOL, "gains");
  assertClose([sum(t.map((x) => x.term))], [core.dcgAt([2, 0, 1], 3)], TOL, "sum");
});

test("indexMemory: float32 flat size over PQ size, and 4 bytes per value", () => {
  const r = core.indexMemory({ n: 1000, dim: 768, pqBytes: 96 });
  assert.equal(r.flat, 1000 * 768 * 4);
  assertClose([r.ratio], [(4 * 768) / 96], TOL, "ratio");
});

test("parseDocs: one document per non-blank block, numbered D1.. in order", () => {
  const docs = core.parseDocs("alpha\n\n\n\nbeta\n\n   \n\ngamma");
  assert.deepEqual(docs.map((d) => d.id), ["D1", "D2", "D3"]);
  assert.deepEqual(docs.map((d) => d.text), ["alpha", "beta", "gamma"]);
});
