// node:test for js/core/clipping.js. Expected values derived by hand.
import assert from "node:assert/strict";
import { test } from "node:test";
import { clipByNorm, clipByValue, l2Norm } from "../../js/core/clipping.js";

const close = (a, b, tol = 1e-12) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);

test("l2Norm: [3, 4] has length 5 (3-4-5 triangle)", () => {
  assert.equal(l2Norm([3, 4]), 5);
  assert.equal(l2Norm([]), 0);
});

test("clipByNorm [3, 4] to threshold 1: scale 1/5 = 0.2, clipped [0.6, 0.8], new length 1", () => {
  const r = clipByNorm([3, 4], 1);
  assert.equal(r.norm, 5);
  assert.equal(r.didClip, true);
  close(r.scale, 0.2);
  close(r.clipped[0], 0.6);
  close(r.clipped[1], 0.8);
  close(l2Norm(r.clipped), 1);
});

test("clipByNorm keeps the direction: the ratio of the entries is unchanged", () => {
  const r = clipByNorm([-1.2, 1.6], 1.5);
  close(r.norm, 2);
  close(r.scale, 0.75);
  close(r.clipped[0], -0.9);
  close(r.clipped[1], 1.2);
  close(r.clipped[0] / r.clipped[1], -1.2 / 1.6);
});

test("clipByNorm leaves a gradient at or below the threshold alone (scale 1)", () => {
  const below = clipByNorm([3, 4], 10);
  assert.equal(below.didClip, false);
  assert.equal(below.scale, 1);
  assert.deepEqual(below.clipped, [3, 4]);
  const edge = clipByNorm([3, 4], 5);
  assert.equal(edge.didClip, false);
  assert.deepEqual(edge.clipped, [3, 4]);
});

test("clipByValue [3, 4] at 1 gives [1, 1]: the direction changes, unlike norm clipping", () => {
  assert.deepEqual(clipByValue([3, 4], 1), [1, 1]);
  assert.deepEqual(clipByValue([-3, 0.5], 1), [-1, 0.5]);
});
