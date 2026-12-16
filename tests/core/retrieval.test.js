// node:test for js/core/retrieval.js (Unit 6, 6.2 retrieval arithmetic). Expected values are hand-written; the golden rows owned by rag.js and tfidf.js sit at the bottom.
// Golden rows are printed to 4 decimals, so they are checked at tolerance 5e-5.
import assert from "node:assert/strict";
import { test } from "node:test";
import * as core from "../../js/core/retrieval.js";
import * as rag from "../../js/core/rag.js";
import { cosine } from "../../js/core/tfidf.js";

const DP4 = 5e-5;
const near = (actual, expected, tol = 1e-12) => assert.ok(Math.abs(actual - expected) <= tol, `${actual} is not ${expected} (tol ${tol})`);

test("chunkSpans golden: 1,000 words, chunk 200, overlap 50 gives 7 windows", () => {
  const s = core.chunkSpans(1000, 200, 50);
  assert.equal(s.length, 7);
  assert.deepEqual(s[1], { index: 1, start: 150, end: 350 });
  assert.deepEqual(s[6], { index: 6, start: 900, end: 1000 });
  for (let i = 1; i < s.length; i++) assert.equal(s[i - 1].end - s[i].start, 50, `overlap before window ${i}`);
});

test("chunkSpans clips the last window to the text length", () => {
  assert.deepEqual(core.chunkSpans(10, 4, 0), [
    { index: 0, start: 0, end: 4 },
    { index: 1, start: 4, end: 8 },
    { index: 2, start: 8, end: 10 },
  ]);
});

test("chunkSpans gives one window when the text fits, and one at an exact fit", () => {
  assert.deepEqual(core.chunkSpans(150, 200, 50), [{ index: 0, start: 0, end: 150 }]);
  assert.deepEqual(core.chunkSpans(200, 200, 50), [{ index: 0, start: 0, end: 200 }]);
});

test("chunkSpans gives [] for a non-positive or non-finite size or length", () => {
  for (const size of [0, -3, NaN, Infinity]) assert.deepEqual(core.chunkSpans(100, size, 10), [], `size ${size}`);
  for (const len of [-1, NaN, Infinity]) assert.deepEqual(core.chunkSpans(len, 10, 2), [], `len ${len}`);
});

test("chunkSpans clamps overlap: >= size gives stride 1, negative gives stride = size", () => {
  // overlap 3 clamps to 2 for size 3: stride 1, windows start at 0, 1, 2 (text of 5)
  assert.deepEqual(
    core.chunkSpans(5, 3, 3).map((s) => s.start),
    [0, 1, 2],
  );
  // overlap -2 clamps to 0 for size 4: stride 4, windows start at 0, 4, 8 (text of 10)
  assert.deepEqual(
    core.chunkSpans(10, 4, -2).map((s) => s.start),
    [0, 4, 8],
  );
});

test("chunkSpans length equals chunkCount for every grid input with len >= 1", () => {
  for (let len = 1; len <= 60; len++)
    for (let size = 1; size <= 14; size++)
      for (let overlap = -1; overlap <= size + 2; overlap++)
        assert.equal(core.chunkSpans(len, size, overlap).length, rag.chunkCount(len, size, overlap), `len ${len} size ${size} overlap ${overlap}`);
});

test("chunkSpans windows start inside the text and the last one reaches its end", () => {
  for (let len = 1; len <= 60; len++)
    for (let size = 1; size <= 14; size++)
      for (let overlap = 0; overlap < size; overlap++) {
        const s = core.chunkSpans(len, size, overlap);
        assert.ok(s.every((w) => w.start < len && w.end <= len && w.end > w.start), `len ${len} size ${size} overlap ${overlap}`);
        assert.equal(s.at(-1).end, len, `len ${len} size ${size} overlap ${overlap}`);
      }
});

test.todo("chunkSpans(0, size, overlap) should have length chunkCount(0, size, overlap) = 1; it returns [] (defect, see report)");

test("metricsSweep matches the rag.js functions at every K (binary relevance, total 2)", () => {
  const rels = [1, 0, 1, 0, 0];
  const total = 2;
  const sweep = core.metricsSweep(rels, total);
  assert.deepEqual(
    sweep.map((m) => m.K),
    [1, 2, 3, 4, 5],
  );
  for (const m of sweep) {
    const K = m.K;
    assert.equal(m.found, rag.relevantIn(rels, K), `found K=${K}`);
    near(m.recall, rag.recallAtK(rels, K, total), 1e-12);
    near(m.precision, rag.precisionAtK(rels, K), 1e-12);
    assert.equal(m.hit, rag.hitRateAtK(rels, K), `hit K=${K}`);
    near(m.dcg, rag.dcgAt(rels, K), 1e-12);
    near(m.idcg, rag.idcgAt(rels, K), 1e-12);
    near(m.ndcg, rag.ndcgAt(rels, K), 1e-12);
  }
});

test("metricsSweep idcg and ndcg use the all-relevant ideal when allRels is given (textbook variant)", () => {
  const rels = [1, 0];
  const textbook = core.metricsSweep(rels, 3, [1, 1, 1]);
  // ideal of three relevant chunks at K = 2: 1 + 1/log2(3)
  near(textbook[1].idcg, 1 + 1 / Math.log2(3), 1e-12);
  near(textbook[1].dcg, 1, 1e-12);
  near(textbook[1].ndcg, 1 / (1 + 1 / Math.log2(3)), 1e-12);
  // lecturer form: ideal of the retrieved list only, so [1, 0] is already ideal
  near(core.metricsSweep(rels, 3)[1].ndcg, 1, 1e-12);
});

test("metricsSweep golden: graded [3, 0, 2, 1] at K = 4 gives DCG 8.9307, IDCG 9.3928, nDCG 0.9508", () => {
  // gains 7, 0, 3, 1 over discounts 1, log2 3, 2, log2 5; ideal order 3, 2, 1, 0
  const m = core.metricsSweep([3, 0, 2, 1], 3)[3];
  assert.ok(Math.abs(m.dcg - 8.9307) < DP4);
  assert.ok(Math.abs(m.idcg - 9.3928) < DP4);
  assert.ok(Math.abs(m.ndcg - 0.9508) < DP4);
});

test("metricsSweep: recall is NaN with no relevant total, nDCG is NaN with nothing relevant, an empty list gives []", () => {
  assert.ok(Number.isNaN(core.metricsSweep([1, 0], 0)[0].recall));
  assert.ok(Number.isNaN(core.metricsSweep([0, 0], 2)[0].ndcg));
  assert.equal(core.metricsSweep([0, 0], 2)[1].idcg, 0);
  assert.deepEqual(core.metricsSweep([], 0), []);
});

test("coverage recall and hit rate are different measures (one relevant of three total, K = 1)", () => {
  const m = core.metricsSweep([1, 0, 0], 3)[0];
  near(m.recall, 1 / 3, 1e-12);
  assert.equal(m.hit, 1);
});

test("ivfWork golden: 1e6 vectors, 1,000 cells, nprobe 10 gives 11,000 comparisons", () => {
  // 10 x (1e6 / 1000) + 1000 = 10,000 + 1,000
  assert.equal(core.ivfWork({ n: 1e6, cells: 1000, nprobe: 10 }), 11000);
});

test("ivfWork closed form: nprobe x (n / cells) + cells", () => {
  for (const nprobe of [1, 5, 50]) assert.equal(core.ivfWork({ n: 1200, cells: 40, nprobe }), nprobe * 30 + 40, `nprobe ${nprobe}`);
});

test("cosineAngle hand cases: perpendicular 90, parallel 0, opposite 180, [1, 1] against [1, 0] 45", () => {
  near(core.cosineAngle([1, 0], [0, 1]), 90, 1e-9);
  near(core.cosineAngle([1, 0], [1, 0]), 0, 1e-9);
  near(core.cosineAngle([1, 0], [-1, 0]), 180, 1e-9);
  near(core.cosineAngle([1, 1], [1, 0]), 45, 1e-9);
});

test("cosineAngle hand case: [1, 1] against [2, 1] is 45 minus atan(1/2) degrees, about 18.4349", () => {
  near(core.cosineAngle([1, 1], [2, 1]), 45 - (Math.atan2(1, 2) * 180) / Math.PI, 1e-9);
  near(core.cosineAngle([1, 1], [2, 1]), 18.4349, 1e-4);
});

test("cosineAngle is NaN when either vector has zero length", () => {
  assert.ok(Number.isNaN(core.cosineAngle([0, 0], [1, 1])));
  assert.ok(Number.isNaN(core.cosineAngle([1, 1], [0, 0])));
  assert.ok(Number.isNaN(core.cosineAngle([0, 0], [0, 0])));
});

test("golden rows owned by tfidf.js and rag.js (Unit 6 table)", () => {
  // cosine = 3 / (sqrt 2 x sqrt 5) = 0.9487
  assert.ok(Math.abs(cosine([1, 1], [2, 1]) - 0.9487) < DP4);
  assert.equal(rag.chunkCount(1000, 200, 50), 7);
  assert.ok(Math.abs(rag.mrr([1, 2, 4]) - 0.5833) < DP4);
  assert.ok(Math.abs(rag.dcgAt([3, 0, 2, 1], 4) - 8.9307) < DP4);
  assert.ok(Math.abs(rag.idcgAt([3, 0, 2, 1], 4) - 9.3928) < DP4);
  assert.ok(Math.abs(rag.ndcgAt([3, 0, 2, 1], 4) - 0.9508) < DP4);
  assert.equal(rag.recallAtK([1, 0, 1, 0, 0], 5, 2), 1);
  assert.equal(rag.precisionAtK([1, 0, 1, 0, 0], 5), 0.4);
  assert.deepEqual(rag.indexMemory({ n: 1e6, dim: 768, pqBytes: 64 }), { flat: 3072000000, pq: 64000000, ratio: 48 });
});
