// node:test for js/ui/mathtext.js: splitMath (pure) and speakTex. No DOM needed; the module only touches document inside its DOM helpers.
import assert from "node:assert/strict";
import { test } from "node:test";
import { speakTex, splitMath } from "../../js/ui/mathtext.js";

test("plain string gives one math:false segment equal to the input", () => {
  assert.deepEqual(splitMath("hello world"), [{ math: false, text: "hello world" }]);
});

test("empty and null input give no segments", () => {
  assert.deepEqual(splitMath(""), []);
  assert.deepEqual(splitMath(null), []);
});

test("\"a $x^2$ b\" gives text, math, text", () => {
  assert.deepEqual(splitMath("a $x^2$ b"), [
    { math: false, text: "a " },
    { math: true, text: "x^2" },
    { math: false, text: " b" },
  ]);
});

test("two math segments with adjacent text are both preserved", () => {
  assert.deepEqual(splitMath("a $x$ b $y$ c"), [
    { math: false, text: "a " },
    { math: true, text: "x" },
    { math: false, text: " b " },
    { math: true, text: "y" },
    { math: false, text: " c" },
  ]);
});

test("unmatched dollar sign yields no math segments and keeps the text", () => {
  assert.deepEqual(splitMath("costs 5$"), [{ math: false, text: "costs 5$" }]);
  assert.deepEqual(splitMath("$5"), [{ math: false, text: "$5" }]);
});

test("escaped \\$ becomes a literal dollar and does not open math", () => {
  assert.deepEqual(splitMath("\\$5 and $y$"), [
    { math: false, text: "$5 and " },
    { math: true, text: "y" },
  ]);
});

test("speakTex(3^{10}) reads as 3 to the power 10", () => {
  assert.ok(speakTex("3^{10}").includes("3 to the power 10"), speakTex("3^{10}"));
});

test("speakTex(x_i) reads as x sub i", () => {
  assert.ok(speakTex("x_i").includes("x sub i"), speakTex("x_i"));
});

test("speakTex unwraps text/mathrm, dfrac and nested braces", () => {
  assert.equal(speakTex("d_{\\text{model}}"), "d sub model");
  assert.equal(speakTex("\\mathrm{softmax}(x)"), "softmax(x)");
  assert.equal(speakTex("\\dfrac{a}{b}"), "a over b");
  assert.equal(speakTex("e^{-\\infty}"), "e to the power - infinity");
});

test("speakTex reads a matrix as rows", () => {
  assert.equal(speakTex("\\begin{bmatrix}1 & 2 \\\\ 3 & 4\\end{bmatrix}"), "matrix with rows 1, 2; 3, 4");
});
