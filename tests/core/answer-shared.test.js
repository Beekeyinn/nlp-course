// node:test for js/shared/answer.js (checkAnswer, moved from js/ui/sections.js) and its re-export there.
// Golden values are the old site's behaviour: the React Checker and the old checker both call this one function.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { ROOT } from "../lib/modules.js";
import { checkAnswer } from "../../js/shared/answer.js";
import * as sections from "../../js/ui/sections.js";

test("js/ui/sections.js re-exports the same checkAnswer function reference", () => {
  assert.equal(sections.checkAnswer, checkAnswer);
});

test("answer.js imports only the core number parser and no DOM globals", () => {
  const src = readFileSync(path.join(ROOT, "js/shared/answer.js"), "utf8");
  const imports = [...src.matchAll(/^import .* from "([^"]+)";/gm)].map((m) => m[1]);
  assert.deepEqual(imports, ["../core/answers.js"]);
  assert.doesNotMatch(src, /\b(document|window|HTMLElement)\b/);
});

test("exact pair passes at the default tolerance, each number reported", () => {
  const r = checkAnswer("2.3395, 2.6605", [2.3396, 2.6604], 1e-3);
  assert.equal(r.ok, true);
  assert.deepEqual(r.got, [2.3395, 2.6605]);
  assert.equal(r.results.length, 2);
  assert.ok(r.results.every((x) => x.ok));
});

test("two numbers off: ok false, both results not ok, no error", () => {
  const r = checkAnswer("2.0, 3.0", [2.3395, 2.6605]);
  assert.equal(r.ok, false);
  assert.equal(r.error, undefined);
  assert.deepEqual(
    r.results.map((x) => x.ok),
    [false, false],
  );
});

test("one number off: only that result is not ok", () => {
  const r = checkAnswer("2.3395, 3.0", [2.3395, 2.6605]);
  assert.deepEqual(
    r.results.map((x) => x.ok),
    [true, false],
  );
});

test("tolerance is inclusive: a difference equal to tol passes, just over fails", () => {
  assert.equal(checkAnswer("1.5", [1], 0.5).ok, true);
  assert.equal(checkAnswer("1.6", [1], 0.5).ok, false);
});

test("wrong count reports the expected count and the got count", () => {
  const r = checkAnswer("1", [1, 2]);
  assert.equal(r.ok, false);
  assert.equal(r.error, "Expected 2 numbers, got 1.");
  assert.deepEqual(r.results, []);
});

test("a single expected number with two typed numbers says 'number' in the singular", () => {
  assert.equal(checkAnswer("1, 2", 1).error, "Expected 1 number, got 2.");
});

test("unparsable and empty input are not answers", () => {
  assert.equal(checkAnswer("abc", 1).error, "Enter numbers separated by commas.");
  assert.equal(checkAnswer("", 1).error, "Enter numbers separated by commas.");
  assert.equal(checkAnswer([NaN], [1]).error, "Enter numbers separated by commas.");
});

test("nested expected lists flatten", () => {
  const r = checkAnswer("1, 2, 3", [[1, 2], 3]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.want, [1, 2, 3]);
});

test("thousands commas read as one number when the expected length says so", () => {
  const r = checkAnswer("65,536", [65536]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.got, [65536]);
});

test("expected may be a function evaluated at check time (live answers)", () => {
  assert.equal(checkAnswer("3", () => [3]).ok, true);
  assert.equal(checkAnswer("4", () => [3]).ok, false);
});

test("array input is taken as numbers without parsing", () => {
  const r = checkAnswer([2.3395, 2.6605], [2.3395, 2.6605]);
  assert.equal(r.ok, true);
  assert.deepEqual(r.got, [2.3395, 2.6605]);
});

test("the default tolerance is 1e-3", () => {
  assert.equal(checkAnswer("1.0009", [1]).ok, true);
  assert.equal(checkAnswer("1.0011", [1]).ok, false);
});
