// node:test for js/core/efficient.js. Expected values are worked by hand in the comment above each.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fullLayerCost, kvCacheBytes, windowGrid, windowPairs, windowRows } from "../../js/core/efficient.js";

// n = 8, w = 3: rows see min(i + 1, 3) = 1,2,3,3,3,3,3,3 -> 21. Full causal 8*9/2 = 36, full 64.
test("windowRows and windowPairs: n 8, w 3 gives 1,2,3,3,3,3,3,3 and 21", () => {
  assert.deepEqual(windowRows(8, 3), [1, 2, 3, 3, 3, 3, 3, 3]);
  assert.equal(windowPairs(8, 3), 21);
});

test("a window as wide as the text is the causal triangle, n(n+1)/2", () => {
  assert.equal(windowPairs(8, 8), 36);
  assert.equal(windowPairs(8, 100), 36);
  assert.equal(windowPairs(1, 3), 1);
});

test("windowGrid: cell [i][j] is 1 when j <= i and i - j < w; its sum equals windowPairs", () => {
  const g = windowGrid(5, 2);
  assert.deepEqual(g, [[1, 0, 0, 0, 0], [1, 1, 0, 0, 0], [0, 1, 1, 0, 0], [0, 0, 1, 1, 0], [0, 0, 0, 1, 1]]);
  assert.equal(g.flat().reduce((s, v) => s + v, 0), windowPairs(5, 2));
});

// n = 100, d = 512: 100*100*512 = 5,120,000; 100*512*512 = 26,214,400; total 31,334,400; share 5120000 / 31334400 = 100 / 612.
test("fullLayerCost at n 100, d 512", () => {
  const c = fullLayerCost(100, 512);
  assert.equal(c.attention, 5120000);
  assert.equal(c.dense, 26214400);
  assert.equal(c.total, 31334400);
  assert.ok(Math.abs(c.attentionShare - 100 / 612) < 1e-12);
});

// n = 4096, d = 512: 8,589,934,592 + 1,073,741,824 = 9,663,676,416; share 4096 / 4608 = 8 / 9.
test("fullLayerCost at n 4096, d 512: attention share is 8/9", () => {
  const c = fullLayerCost(4096, 512);
  assert.equal(c.total, 9663676416);
  assert.ok(Math.abs(c.attentionShare - 8 / 9) < 1e-12);
});

// n = 256, d = 64: 256*256*64 = 4,194,304; 256*64*64 = 1,048,576; total 5,242,880; share 256 / 320 = 0.8.
test("fullLayerCost at n 256, d 64: 4,194,304 + 1,048,576 = 5,242,880, share 0.8", () => {
  const c = fullLayerCost(256, 64);
  assert.equal(c.attention, 4194304);
  assert.equal(c.dense, 1048576);
  assert.equal(c.total, 5242880);
  assert.ok(Math.abs(c.attentionShare - 0.8) < 1e-12);
});

// Full multi-head, L 32, n 4096, 32 heads of 128, 2 bytes: 2*32*4096*32*128*2 = 2,147,483,648 = 2 GiB.
// Grouped (8 groups): a quarter, 536,870,912 = 0.5 GiB. Multi-query (1 group): 67,108,864 = 64 MiB.
test("kvCacheBytes: full, 8 groups and 1 group at L 32, n 4096, head width 128, 2 bytes", () => {
  const base = { layers: 32, n: 4096, headDim: 128, bytes: 2 };
  assert.equal(kvCacheBytes({ ...base, kvHeads: 32 }), 2147483648);
  assert.equal(kvCacheBytes({ ...base, kvHeads: 8 }), 536870912);
  assert.equal(kvCacheBytes({ ...base, kvHeads: 1 }), 67108864);
});

// L 4, n 1000, head width 64, 2 bytes: 8 heads 2*4*1000*8*64*2 = 8,192,000; 2 groups 2,048,000; 1 group 1,024,000.
test("kvCacheBytes: the hand-sized exam model, 8 heads, 2 groups, 1 group", () => {
  const base = { layers: 4, n: 1000, headDim: 64, bytes: 2 };
  assert.equal(kvCacheBytes({ ...base, kvHeads: 8 }), 8192000);
  assert.equal(kvCacheBytes({ ...base, kvHeads: 2 }), 2048000);
  assert.equal(kvCacheBytes({ ...base, kvHeads: 1 }), 1024000);
});
