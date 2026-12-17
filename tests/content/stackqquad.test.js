// node:test for js/shared/mathtext-core.js stackQquad: top-level \qquad separators become one aligned line per equation.
import assert from "node:assert/strict";
import { test } from "node:test";
import { stackQquad } from "../../js/shared/mathtext-core.js";

test("a=1\\qquad b=2 stacks into an aligned block with a double-backslash row break", () => {
  assert.equal(stackQquad("a=1\\qquad b=2"), "\\begin{aligned}&a=1\\\\&b=2\\end{aligned}");
});

test("\\text{and} between two \\qquad separators stays intact as its own line", () => {
  const out = stackQquad("a=1\\qquad\\text{and}\\qquad b=2");
  assert.equal(out, "\\begin{aligned}&a=1\\\\&\\text{and}\\\\&b=2\\end{aligned}");
  assert.ok(out.includes("\\text{and}"), "\\text{and} must keep its backslash");
});

test("input without \\qquad is returned unchanged", () => {
  assert.equal(stackQquad("x=1"), "x=1");
  assert.equal(stackQquad("\\frac{a}{b}+c"), "\\frac{a}{b}+c");
});

test("\\qquad inside braces is not a top-level separator, so the input is unchanged", () => {
  assert.equal(stackQquad("\\text{x\\qquad y}"), "\\text{x\\qquad y}");
});

test("\\qquad inside an existing aligned environment is unchanged", () => {
  const src = "\\begin{aligned}a&=1\\qquad b\\end{aligned}";
  assert.equal(stackQquad(src), src);
});

test("a formula containing & or a row break is unchanged even with \\qquad", () => {
  assert.equal(stackQquad("a&=1\\qquad b"), "a&=1\\qquad b");
  assert.equal(stackQquad("a\\\\b\\qquad c"), "a\\\\b\\qquad c");
});

test("non-string input is returned as is", () => {
  assert.equal(stackQquad(undefined), undefined);
  assert.equal(stackQquad(null), null);
});
