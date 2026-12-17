// node:test for js/core/mockexam.js. Expected: tests/fixtures/reference/mockexam.json, one per case, tol 1e-9.
// Seed invariants need no reference.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/mockexam.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/mockexam.json"), "utf8"));
const refP = runReference("mockexam");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash
const FIX = cases.fixtures;
const SEEDS = Array.from({ length: 200 }, (_, i) => i + 1);

// Non-finite numbers (NaN from bad tokens) are null on the Python side.
const clean = (x) => {
  if (Array.isArray(x)) return x.map(clean);
  if (typeof x === "number") return Number.isFinite(x) ? x : null;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, clean(v)]));
  return x === undefined ? null : x;
};
const weights = (c) => (typeof c.weights === "string" ? FIX[c.weights] : c.weights ?? FIX.syllabus);
const pools = (c) => (typeof c.pools === "string" ? FIX[c.pools] : c.pools ?? FIX.pools);

const check = async (fn, id, actual) => assertClose(clean(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).filter((k) => k !== "fixtures").sort(), exported);
});

// ---- paper rules and weights ----
cover("categoryOf", (c) => core.categoryOf(c.p));
cover("weightMap", (c) => core.weightMap(weights(c)));
cover("syllabusShares", (c) => core.syllabusShares(weights(c)));
cover("normalizeSeed", (c) => core.normalizeSeed(c.x));

// ---- seeded draws and paper building ----
cover("drawModules", (c) => core.drawModules(c.eff, c.order, c.k, c.seed, c.capacity ?? null, c.forced ?? []));
cover("buildPaper", (c) => core.buildPaper(pools(c), weights(c), c.seed, c.opts ?? {}));
cover("retryPaper", (c) => core.retryPaper(pools(c), weights(c), c.moduleIds, c.seed, c.opts ?? {}));
cover("samplePaper", (c) => core.samplePaper(pools(c)));
cover("coverageRows", (c) => core.coverageRows(c.paper, weights(c), c.moduleIds ?? null));

// ---- display and problem normalisation ----
cover("givenRows", (c) => core.givenRows(c.given));
const problemOf = (c) => {
  const p = { ...c.p };
  if ("answerValue" in c.p) p.answer = () => structuredClone(c.p.answerValue);
  if (Array.isArray(c.p.parts)) {
    p.parts = c.p.parts.map((x) => ({
      label: x.label,
      answer: x.throws ? () => { throw new Error("boom"); } : () => structuredClone(x.value),
    }));
  }
  return p;
};
const shapeProblem = (n) => ({
  mode: n.mode,
  category: n.category,
  marks: n.marks,
  autoRow: n.autoRow,
  rubricIsFallback: n.rubricIsFallback,
  parts: n.parts.map((x) => x.label),
  expected: n.expected(),
  given: n.given,
  rubric: n.rubric ? n.rubric.map((r) => ({ part: r.part, marks: r.marks })) : null,
  title: n.title,
  tag: n.tag,
});
cover("normalizeProblem", (c) => shapeProblem(core.normalizeProblem(problemOf(c), c.moduleId)));

// ---- parsing and marking ----
cover("parseNumbers", (c) => core.parseNumbers(c.text));
cover("matchPart", (c) => core.matchPart(c.text, c.want, c.tol));
cover("roundHalf", (c) => core.roundHalf(c.x));
cover("markQuestion", (c) => {
  const spec = {
    mode: c.spec.mode,
    parts: c.spec.parts.map((label) => ({ label })),
    expected: () => c.spec.expected,
    rubric: c.spec.rubric ?? null,
    autoRow: c.spec.autoRow ?? -1,
  };
  return core.markQuestion(spec, c.response, { max: c.max ?? 10, tol: c.tol ?? 1e-3 });
});
cover("scorePaper", (c) => core.scorePaper(c.paper, c.awards, c.attempt === undefined ? {} : { attempt: c.attempt }));
cover("weakTopics", (c) => core.weakTopics(c.scored, weights(c)));

// ---- time ----
cover("clock", (c) => core.clock(c.ms));
cover("pacing", (c) => core.pacing(c.elapsedMs, c.answered, c.opts ?? {}));

// ---- determinism: the same seed gives the same paper on every call ----
test("buildPaper and retryPaper are reproducible: two calls with one seed match", () => {
  assert.deepEqual(core.buildPaper(FIX.pools, FIX.syllabus, 1234), core.buildPaper(FIX.pools, FIX.syllabus, 1234));
  assert.deepEqual(core.retryPaper(FIX.pools, FIX.syllabus, ["attention", "lstm"], 77), core.retryPaper(FIX.pools, FIX.syllabus, ["attention", "lstm"], 77));
  const eff = { a: 1, b: 2, c: 3 };
  assert.deepEqual(core.drawModules(eff, ["a", "b", "c"], 3, 5), core.drawModules(eff, ["a", "b", "c"], 3, 5));
});

test("different seeds give different papers somewhere in the first 20", () => {
  const sigs = new Set(Array.from({ length: 20 }, (_, i) => core.buildPaper(FIX.pools, FIX.syllabus, i + 1).questions.map((q) => q.problemId).join("|")));
  assert.ok(sigs.size > 1);
});

// ---- constants: transcribed rules and sample paper ----
test("EXAM rules are internally consistent", () => {
  const E = core.EXAM;
  assert.equal(E.questions, 6);
  assert.equal(E.attempt, 5);
  assert.equal(E.marksEach, 10);
  assert.equal(E.attempt * E.marksEach, E.marks); // 5 counted x 10 = 50
  assert.equal(E.minutes, 5 * E.minutesEach); // five 18-minute slots fill 90 minutes
  assert.equal(E.computeCount, 3);
  assert.deepEqual(E.forced, ["attention", "lstm"]);
});

test("SYLLABUS matches the machine-readable block in notes/syllabus-map.md section 6", () => {
  const text = readFileSync(path.join(ROOT, "notes/syllabus-map.md"), "utf8");
  const rows = [...text.matchAll(/\{"module": "([^"]+)", "units": \[[^\]]*\], "hours": [\d.]+, "weight": ([\d.]+), "problems_min": (\d+)\}/g)]
    .filter((m) => m[1] !== "mock-exam")
    .map((m) => ({ module: m[1], weight: Number(m[2]), problems_min: Number(m[3]) }));
  assert.equal(rows.length, 9);
  assert.deepEqual(core.SYLLABUS.map((r) => ({ module: r.module, weight: r.weight, problems_min: r.problems_min })), rows);
  assertClose(core.SYLLABUS.reduce((s, r) => s + r.weight, 0), 1, TOL, "SYLLABUS weight sum");
});

test("SAMPLE_PAPER is the 21.11.2025 order: attention x3, lstm, embeddings, heatmaps", () => {
  assert.deepEqual(core.SAMPLE_PAPER.map((s) => [s.n, s.moduleId, s.problemId]), [
    [1, "attention", "exam-q1"], [2, "attention", "exam-q2"], [3, "attention", "exam-q3"],
    [4, "lstm", "exam-q4"], [5, "embeddings", "exam-q5"], [6, "heatmaps", "exam-q6"],
  ]);
});
