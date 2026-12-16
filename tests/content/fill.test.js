// node:test for js/shared/fill.js.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fill, placeholders } from "../../js/shared/fill.js";

test("fill: keys and dotted paths", () => {
  assert.equal(fill("{{a}} and {{b.1}}", { a: 2, b: [0, 1.4142] }), "2 and 1.4142");
  assert.equal(fill("{{ a }}|{{m.0.1}}|{{o.x}}", { a: "s", m: [[1, 2]], o: { x: 0 } }), "s|2|0");
});

test("fill: missing key throws with key and string start", () => {
  assert.throws(() => fill("pre {{c}} post", { a: 1 }), (e) => e instanceof Error && e.message === "missing value for {{c}} in: pre {{c}} post");
  assert.throws(() => fill("x".repeat(60) + "{{c}}", {}), (e) => e.message === `missing value for {{c}} in: ${"x".repeat(40)}`);
});

test("fill: undefined, null, NaN, Infinity throw", () => {
  for (const v of [undefined, null, NaN, Infinity, -Infinity]) {
    assert.throws(() => fill("{{a}}", { a: v }), /missing value for \{\{a\}\}/);
  }
  assert.throws(() => fill("{{b.5}}", { b: [1] }), /missing value for \{\{b\.5\}\}/);
});

test("fill: array or object end value throws", () => {
  assert.throws(() => fill("{{a}}", { a: [1] }), /missing value for \{\{a\}\}/);
  assert.throws(() => fill("{{a}}", { a: {} }), /missing value for \{\{a\}\}/);
});

test("placeholders: trimmed paths in order, duplicates kept", () => {
  assert.deepEqual(placeholders("x {{a.b}} y {{c}}"), ["a.b", "c"]);
  assert.deepEqual(placeholders("{{ a }}{{a}}"), ["a", "a"]);
  assert.deepEqual(placeholders("none"), []);
});
