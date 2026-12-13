// node:test for js/core/parsing.js: bracket parser shape rules and dependency validity (reachability from the root).
import assert from "node:assert/strict";
import { test } from "node:test";
import { bracket, dependencyStats, leaves, parseBracketed } from "../../js/core/parsing.js";

test("a well-formed tree round-trips and reads its words left to right", () => {
  const src = "(S (NP (DT the) (NN cat)) (VP (VBD sat)))";
  const t = parseBracketed(src);
  assert.equal(bracket(t), src);
  assert.deepEqual(leaves(t), ["the", "cat", "sat"]);
});

test("a node holds child nodes or exactly one word, never both, never none", () => {
  assert.throws(() => parseBracketed("(NP (DT the) cat)"), /either child nodes or exactly one word/);
  assert.throws(() => parseBracketed("(NN the cat)"), /either child nodes or exactly one word/);
  assert.throws(() => parseBracketed("(NP)"), /is empty/);
  assert.throws(() => parseBracketed("(S (NP))"), /"NP" is empty/);
});

test("a missing label, an unclosed node and trailing text are errors", () => {
  assert.throws(() => parseBracketed("( (NN cat))"), /no label/);
  assert.throws(() => parseBracketed("()"), /no label/);
  assert.throws(() => parseBracketed("(S (NN cat)"), /missing '\)'/);
  assert.throws(() => parseBracketed("(NN cat) extra"), /text after the tree/);
});

const arc = (head, dep) => ({ head, dep, rel: "x" });

test("dependencyStats: a valid tree is reachable, with n - 1 arcs", () => {
  const s = dependencyStats({ root: 2, arcs: [arc(2, 1), arc(2, 3)] }, 3);
  assert.deepEqual(s, { arcs: 2, expected: 2, rootOk: true, headsOk: true, reachable: true });
});

test("dependencyStats: a two-word cycle gives each word one head yet is not reachable from the root", () => {
  const s = dependencyStats({ root: 1, arcs: [arc(2, 3), arc(3, 2)] }, 3);
  assert.equal(s.headsOk, true);
  assert.equal(s.reachable, false);
});

test("dependencyStats: a self-loop is reported as unreachable", () => {
  const s = dependencyStats({ root: 1, arcs: [arc(1, 2), arc(3, 3)] }, 3);
  assert.equal(s.reachable, false);
});

test("dependencyStats: a root with a head and a word with two heads are still reported", () => {
  assert.equal(dependencyStats({ root: 1, arcs: [arc(2, 1), arc(1, 2)] }, 2).rootOk, false);
  assert.equal(dependencyStats({ root: 1, arcs: [arc(1, 2), arc(1, 3), arc(2, 3)] }, 3).headsOk, false);
});
