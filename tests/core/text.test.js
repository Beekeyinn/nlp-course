// node:test for js/core/text.js. Plain asserts: WORD is the site-wide word rule, small enough to check by hand.
import assert from "node:assert/strict";
import { test } from "node:test";
import { WORD, words } from "../../js/core/text.js";

test("a curly apostrophe joins a contraction", () => {
  assert.deepEqual(words("Don’t stop"), ["don’t", "stop"]);
});

test("a straight apostrophe joins runs; quotes around a word are dropped", () => {
  assert.deepEqual(words("He said 'hello' now"), ["he", "said", "hello", "now"]);
  assert.deepEqual(words("‘hello’ and \"hi\""), ["hello", "and", "hi"]);
  assert.deepEqual(words("dogs' bowls"), ["dogs", "bowls"]);
  assert.deepEqual(words("cat's toy"), ["cat's", "toy"]);
  assert.deepEqual(words("''double''"), ["double"]);
  assert.deepEqual(words("don''t"), ["don", "t"]);
});

test("Devanagari vowel signs are marks: a word stays whole", () => {
  assert.deepEqual(words("नेपाललाई"), ["नेपाललाई"]);
  assert.deepEqual(words("नेपाली भाषा, राम!"), ["नेपाली", "भाषा", "राम"]);
});

test("a decomposed accent (combining mark) stays inside its word", () => {
  assert.deepEqual(words("café au lait"), ["café", "au", "lait"]);
});

test("lower-cases, keeps digits, and splits on a decimal point", () => {
  assert.deepEqual(words("CAFÉ Naïve"), ["café", "naïve"]);
  assert.deepEqual(words("GPT-4 has 12.5"), ["gpt", "4", "has", "12", "5"]);
  assert.deepEqual(words("x2 and 3pm"), ["x2", "and", "3pm"]);
});

test("empty, punctuation-only and missing input give []", () => {
  assert.deepEqual(words(""), []);
  assert.deepEqual(words("   !!! ...  "), []);
  assert.deepEqual(words("‘’"), []);
  assert.deepEqual(words(null), []);
  assert.deepEqual(words(undefined), []);
});

test("WORD matches whole words with the apostrophe kept", () => {
  assert.deepEqual("a’b c".match(WORD), ["a’b", "c"]);
});
