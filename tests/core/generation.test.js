// node:test for js/core/generation.js. Hand-checked values; arithmetic in each test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { contextBudget, entropy, tokenLoss } from "../../js/core/generation.js";

const near = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) < t, `${a} vs ${b}`);

test("entropy: [0.5,0.5] = ln 2; [1,0] = 0 (0 log 0 = 0)", () => {
  near(entropy([0.5, 0.5]), Math.LN2);
  assert.equal(entropy([1, 0]), 0);
});
test("entropy: base 2 gives 1 bit; uniform 4 gives 2 bits", () => {
  near(entropy([0.5, 0.5], 2), 1);
  near(entropy([0.25, 0.25, 0.25, 0.25], 2), 2);
});
test("entropy: NaN edges", () => {
  assert.ok(Number.isNaN(entropy([])));
  assert.ok(Number.isNaN(entropy([0.5, NaN])));
  assert.ok(Number.isNaN(entropy([-0.1, 1.1])));
});
test("tokenLoss: p=1 -> 0; p=0.5 -> ln 2; p=0 -> Infinity", () => {
  assert.equal(tokenLoss(1), 0);
  near(tokenLoss(0.5), Math.LN2);
  assert.equal(tokenLoss(0), Infinity);
  assert.ok(Number.isNaN(tokenLoss(NaN)));
  assert.ok(Number.isNaN(tokenLoss(1.5)));
});
test("contextBudget: (4096-200-50-512)/300 = 11.11 -> fit 11, used 762+3300", () => {
  assert.deepEqual(contextBudget({ window: 4096, system: 200, query: 50, chunk: 300, reserve: 512 }), { fit: 11, used: 4062 });
});
test("contextBudget: overflow gives fit 0; bad chunk gives NaN", () => {
  const r = contextBudget({ window: 100, system: 80, query: 30, chunk: 10, reserve: 0 });
  assert.equal(r.fit, 0); assert.equal(r.used, 110);
  assert.ok(Number.isNaN(contextBudget({ window: 100, system: 0, query: 0, chunk: 0, reserve: 0 }).fit));
  assert.ok(Number.isNaN(contextBudget({ window: NaN, system: 0, query: 0, chunk: 10, reserve: 0 }).fit));
});
test("contextBudget: window 4296 -> 3834/300 = 12.78?? no: (4296-762)/300 = 11.78 -> fit 11 (floor, not round)", () => {
  assert.equal(contextBudget({ window: 4296, system: 200, query: 50, chunk: 300, reserve: 512 }).fit, 11);
});
test("entropy: base <=0 or 1 -> NaN; p<0 and p>1 each NaN", () => {
  for (const b of [0, 1, -2]) assert.ok(Number.isNaN(entropy([0.5, 0.5], b)));
  assert.ok(Number.isNaN(entropy([-0.1, 1])));
  assert.ok(Number.isNaN(entropy([1.1])));
});
