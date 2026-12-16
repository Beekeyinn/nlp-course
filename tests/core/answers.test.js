// node:test for js/core/answers.js. Expected values: tests/fixtures/reference/answers.json, cases in tests/cases/answers.json.
// Tolerance 1e-9; NaN maps to null on both sides. Plain asserts at the bottom are hand-checked.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/answers.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/answers.json"), "utf8"));
const refP = runReference("answers");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// The reference side writes NaN as null; the actual value gets the same treatment before comparing.
const nanToNull = (x) => {
  if (Array.isArray(x)) return x.map(nanToNull);
  return typeof x === "number" && Number.isNaN(x) ? null : x;
};

const check = async (fn, id, actual) => assertClose(nanToNull(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

cover("parseNumbers", (c) => core.parseNumbers(c.text));
cover("parseNumbersAll", (c) => core.parseNumbersAll(c.text));

// ---- hand-checked against the module contract ----

test("thousands commas join into one number; parseNumbersAll also offers the split reading", () => {
  assert.deepEqual(core.parseNumbers("65,536"), [65536]);
  assert.deepEqual(core.parseNumbers("16,777,216"), [16777216]);
  assert.deepEqual(core.parseNumbersAll("1,234"), [[1234], [1, 234]]);
  assert.deepEqual(core.parseNumbersAll("1,234,567 8,901"), [[1234567, 8901], [1, 234, 567, 8, 901]]);
});

test("a comma between two decimals separates them, with or without a space", () => {
  assert.deepEqual(core.parseNumbers("0.6698, 0.3302"), [0.6698, 0.3302]);
  assert.deepEqual(core.parseNumbers("0.6698,0.3302"), [0.6698, 0.3302]);
  assert.deepEqual(core.parseNumbersAll("0.6698,0.3302"), [[0.6698, 0.3302]]);
});

test("fractions, unicode minus, trailing period and percent", () => {
  assert.deepEqual(core.parseNumbers("1/3"), [1 / 3]);
  assert.deepEqual(core.parseNumbers("−0.4161"), [-0.4161]);
  assert.deepEqual(core.parseNumbers("2.3395."), [2.3395]);
  assert.deepEqual(core.parseNumbers("12.5 %"), [12.5]);
  assert.deepEqual(core.parseNumbers("12.5%"), [12.5]);
});

test("brackets and semicolons are separators", () => {
  assert.deepEqual(core.parseNumbers("[2.34, 2.66]"), [2.34, 2.66]);
  assert.deepEqual(core.parseNumbers("(2.34, 2.66)"), [2.34, 2.66]);
  assert.deepEqual(core.parseNumbers("0.6698; 0.3302"), [0.6698, 0.3302]);
});

test("empty, whitespace-only and null input give no numbers", () => {
  assert.deepEqual(core.parseNumbers(""), []);
  assert.deepEqual(core.parseNumbers(" \t\n  "), []);
  assert.deepEqual(core.parseNumbers(null), []);
  assert.deepEqual(core.parseNumbersAll(""), [[]]);
});

test("junk gives NaN, never a silent number", () => {
  const out = core.parseNumbers("hello");
  assert.equal(out.length, 1);
  assert.ok(Number.isNaN(out[0]));
});

// strict tokens: sci notation ok; Infinity, hex, x/0 rejected
test("parseNumbers strict number tokens", () => {
  const nan = (s) => assert.ok(Number.isNaN(core.parseNumbers(s)[0]), s);
  nan("Infinity");
  nan("0x1F");
  nan("1/0");
  assert.deepEqual(core.parseNumbers("4.2e22"), [4.2e22]);
  assert.deepEqual(core.parseNumbers("1.03e-4"), [1.03e-4]);
});
