// node:test for js/core/num.js. Plain asserts. The 200k cases would overflow Math.max(...arr) with a stack error.
import assert from "node:assert/strict";
import { test } from "node:test";
import { maxOf, minMax, minOf } from "../../js/core/num.js";

const N = 200000;
const up = Array.from({ length: N }, (_, i) => i);
const down = Array.from({ length: N }, (_, i) => 0 - i); // 0 - i, not -i: the first entry must be +0, not -0

test("maxOf and minOf match Math.max and Math.min on small arrays", () => {
  assert.equal(maxOf([3, 9, -2]), 9);
  assert.equal(minOf([3, 9, -2]), -2);
});

test("maxOf and minOf propagate NaN", () => {
  assert.ok(Number.isNaN(maxOf([1, NaN, 3])));
  assert.ok(Number.isNaN(minOf([1, NaN, 3])));
});

test("maxOf and minOf on empty arrays give the infinities", () => {
  assert.equal(maxOf([]), -Infinity);
  assert.equal(minOf([]), Infinity);
});

test("maxOf and minOf work on 200k elements (no spread, no stack overflow)", () => {
  assert.equal(maxOf(up), N - 1);
  assert.equal(minOf(up), 0);
  assert.equal(maxOf(down), 0);
  assert.equal(minOf(down), -(N - 1));
});

test("minMax skips non-finite entries", () => {
  assert.deepEqual(minMax([3, NaN, -1, Infinity, 7, -Infinity]), { min: -1, max: 7 });
  assert.deepEqual(minMax([5]), { min: 5, max: 5 });
});

test("minMax with no finite entry gives NaN for both sides", () => {
  for (const arr of [[], [NaN], [Infinity, -Infinity]]) {
    const { min, max } = minMax(arr);
    assert.ok(Number.isNaN(min) && Number.isNaN(max), JSON.stringify(arr));
  }
});

test("minMax on 200k elements (no spread, no stack overflow)", () => {
  assert.deepEqual(minMax(up), { min: 0, max: N - 1 });
  assert.deepEqual(minMax(down), { min: -(N - 1), max: 0 });
});
