// node:test for js/core/wsd.js: BIO counts and error reporting, simplified Lesk ties and zero overlap.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bioEntities, lesk } from "../../js/core/wsd.js";

test("bioEntities counts a clean tagging and builds entity text", () => {
  const r = bioEntities(["Steve", "Jobs", "left", "Apple"], ["B-PER", "I-PER", "O", "B-ORG"]);
  assert.deepEqual(r.counts, { B: 2, I: 1, O: 1 });
  assert.deepEqual(r.entities.map((e) => [e.text, e.type]), [["Steve Jobs", "PER"], ["Apple", "ORG"]]);
  assert.deepEqual(r.invalid, []);
  assert.equal(r.lengthMismatch, false);
});

test("bioEntities reports a stray I (after O, or another type) and keeps the token", () => {
  const r = bioEntities(["a", "b", "c"], ["O", "I-PER", "I-ORG"]);
  assert.deepEqual(r.invalid, [1, 2]);
  assert.equal(r.entities.length, 2);
});

test("bioEntities reports lowercase and malformed tags instead of reading them as O", () => {
  const r = bioEntities(["a", "b", "c", "d"], ["b-PER", "O", "o", "B"]);
  assert.deepEqual(r.invalid, [0, 2, 3]);
  assert.deepEqual(r.counts, { B: 0, I: 0, O: 1 }); // malformed tags are not counted
  assert.equal(r.entities.length, 0);
});

test("bioEntities reports tokens and tags of different length", () => {
  assert.equal(bioEntities(["a", "b"], ["O"]).lengthMismatch, true);
  assert.equal(bioEntities(["a"], ["O", "O"]).lengthMismatch, true);
  assert.equal(bioEntities([], []).lengthMismatch, false);
});

const senses = [
  { id: "s1", content: ["money", "lender"] },
  { id: "s2", content: ["river", "edge"] },
];

test("lesk picks the larger overlap", () => {
  const r = lesk(["money", "river", "lender"], senses);
  assert.equal(r.chosen, "s1");
  assert.equal(r.tie, false);
});

test("lesk with equal non-zero overlap reports a tie and does not throw", () => {
  const r = lesk(["money", "river"], senses);
  assert.equal(r.tie, true);
  assert.equal(r.chosen, "s1"); // first top id, flagged as a tie
});

test("lesk with zero overlap chooses nothing and is not a tie", () => {
  const r = lesk(["cloud"], senses);
  assert.equal(r.chosen, null);
  assert.equal(r.tie, false);
  assert.deepEqual(r.scores, { s1: 0, s2: 0 });
});
