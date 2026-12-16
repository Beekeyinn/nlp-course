// node:test for js/core/mockexam.js. Expected: tests/fixtures/reference/mockexam.json, one per case, tol 1e-9.
// Seed invariants and real-pool checks need no reference.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import * as core from "../../js/core/mockexam.js";
import { modules } from "../../js/modules/registry.js";
import { problems as mockProblems } from "../../js/modules/mock-exam/problems.js";
import { loadPools } from "../../js/modules/mock-exam/pools.js";
import { ROOT, moduleFile } from "../lib/modules.js";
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

// ---- the mock exam's own problems: answers checked against the reference's independent arithmetic ----
for (const p of mockProblems) {
  test(`mock-exam problem ${p.id}: expected() matches reference`, async () => {
    const want = (await refP).mockProblems[p.id];
    assertClose(clean(core.normalizeProblem(p, "mock-exam").expected()), want, TOL, p.id);
  });
}

// ---- real problem pools (no reference) ----
const dataP = loadPools();
const rawExports = async () =>
  Object.fromEntries(
    await Promise.all(
      modules.filter((m) => m.id !== "mock-exam").map(async (m) => [m.id, (await import(pathToFileURL(moduleFile(m.id)).href)).problems ?? []]),
    ),
  );

test("real pools: every module loads with no failures", async () => {
  const data = await dataP;
  assert.deepEqual(data.failed, []);
  assert.ok(Object.keys(data.pools).length >= 6);
});

test("real pools: samplePaper reproduces the 21.11.2025 paper with nothing missing", async () => {
  const { pools: real } = await dataP;
  const sp = core.samplePaper(real);
  assert.deepEqual(sp.missing, []);
  assert.deepEqual(sp.questions.map((q) => [q.n, q.moduleId, q.problemId, q.category]), [
    [1, "attention", "exam-q1", "compute"], [2, "attention", "exam-q2", "compute"], [3, "attention", "exam-q3", "compute"],
    [4, "lstm", "exam-q4", "essay"], [5, "embeddings", "exam-q5", "essay"], [6, "heatmaps", "exam-q6", "essay"],
  ]);
});

test("real pools: 200 seeds give 6 questions, 3 compute first, no repeated module or problem, 10 marks each", async () => {
  const { pools: real } = await dataP;
  assert.ok(Object.keys(real).length >= 6);
  for (const s of SEEDS) {
    const { questions: qs } = core.buildPaper(real, core.SYLLABUS, s);
    assert.equal(qs.length, core.EXAM.questions, `seed ${s}: question count`);
    assert.deepEqual(qs.map((q) => q.n), [1, 2, 3, 4, 5, 6], `seed ${s}: numbering`);
    assert.equal(new Set(qs.map((q) => q.moduleId)).size, 6, `seed ${s}: module repeated while 6+ modules have problems`);
    assert.equal(new Set(qs.map((q) => `${q.moduleId}/${q.problemId}`)).size, 6, `seed ${s}: problem repeated`);
    assert.equal(qs.filter((q) => q.category === "compute").length, core.EXAM.computeCount, `seed ${s}: compute count`);
    assert.deepEqual(qs.map((q) => q.category), [...qs.map((q) => q.category)].sort((a, b) => (a === b ? 0 : a === "compute" ? -1 : 1)), `seed ${s}: compute questions first`);
    for (const q of qs) assert.equal(q.marks, core.EXAM.marksEach, `seed ${s}: marks`);
  }
});

test("real pools: 200 seeds, every picked problem exists in its module's problems export", async () => {
  const { pools: real } = await dataP;
  const raw = await rawExports();
  for (const s of SEEDS) {
    for (const q of core.buildPaper(real, core.SYLLABUS, s).questions) {
      assert.ok((raw[q.moduleId] ?? []).some((p) => p.id === q.problemId), `seed ${s}: ${q.moduleId}/${q.problemId} not in problems export`);
      assert.ok(real[q.moduleId].some((p) => p.id === q.problemId), `seed ${s}: ${q.moduleId}/${q.problemId} not in normalised pool`);
    }
  }
});

test("real pools: 200 seeds, each draw's candidates sum to probability 1 and include the pick", async () => {
  const { pools: real } = await dataP;
  for (const s of SEEDS) {
    const { draws, eff } = core.buildPaper(real, core.SYLLABUS, s);
    assert.equal(draws.length, core.EXAM.questions, `seed ${s}: one draw per slot`);
    for (const d of draws.filter((x) => !x.forced)) {
      assertClose(d.candidates.reduce((t, c) => t + c.p, 0), 1, 1e-9, `seed ${s} probabilities`);
      assert.ok(d.candidates.some((c) => c.module === d.picked), `seed ${s}: pick not among candidates`);
      assert.equal(d.candidates.find((c) => c.module === d.picked).weight, eff[d.picked]);
    }
  }
});

test("real pools: 200 seeds, attention and LSTM are both present (EXAM.forced; syllabus-map.md line 102)", async () => {
  const { pools: real } = await dataP;
  const lacking = SEEDS.filter((s) => {
    const ms = core.buildPaper(real, core.SYLLABUS, s).questions.map((q) => q.moduleId);
    return !ms.includes("attention") || !ms.includes("lstm");
  });
  assert.deepEqual(lacking, [], "seeds whose paper has no attention or no LSTM question");
});

test("real pools: every problem has a unique id, question text (ask or prompt), positive marks, and a valid type when set", async () => {
  const { pools: real } = await dataP;
  const raw = await rawExports();
  const bad = [];
  for (const [m, ps] of Object.entries(raw)) {
    const ids = new Set();
    for (const p of ps) {
      if (!p.id || ids.has(p.id)) bad.push(`${m}: duplicate or missing id ${p.id}`);
      ids.add(p.id);
      if (!(p.ask || p.prompt)) bad.push(`${m}/${p.id}: no question text`);
      if (!Number.isFinite(p.marks) || p.marks <= 0) bad.push(`${m}/${p.id}: marks ${p.marks}`);
      if (p.type !== undefined && !["numeric", "theory"].includes(p.type)) bad.push(`${m}/${p.id}: type ${p.type}`);
    }
    assert.ok((real[m] ?? []).length === ps.length, `${m}: pool size`);
  }
  assert.deepEqual(bad, []);
});

test("real pools: every numeric part has a non-empty, finite expected answer (no silent [])", async () => {
  const { pools: real } = await dataP;
  const bad = [];
  for (const [m, ps] of Object.entries(real)) {
    for (const p of ps) {
      p.expected().forEach((vals, i) => {
        if (!vals.length || !vals.every((v) => (typeof v === "number" ? Number.isFinite(v) : typeof v === "string"))) bad.push(`${m}/${p.id} part ${i + 1}`);
      });
    }
  }
  assert.deepEqual(bad, []);
});

test("real pools: foundation-rag pb-04 and pb-05 earn marks for fully correct numbers", async () => {
  const { pools: real } = await dataP;
  for (const id of ["pb-foundation-rag-04", "pb-foundation-rag-05"]) {
    const spec = real["foundation-rag"].find((p) => p.id === id);
    assert.equal(spec.autoRow, spec.rubric.length - 1, `${id}: autoRow points at the synthetic row`);
    assert.equal(spec.rubric.at(-1).part, "Numeric answers (auto-marked)");
    const sum = spec.rubric.slice(0, -1).reduce((t, r) => t + r.marks, 0);
    assertClose(spec.rubric.at(-1).marks, Math.floor((sum * 0.4 / 0.6) * 100 + 0.5) / 100, TOL, `${id} synthetic marks`);
    const response = { parts: spec.expected().map((vals) => vals.join(", ")), ticks: [] };
    const r = core.markQuestion(spec, response, { max: 10 });
    assert.ok(r.earned > 0, `${id}: fully correct numbers earned ${r.earned}`);
    assertClose(r.earned, 4, TOL, `${id}: earned 40% of max for correct numbers, no ticks`);
  }
});

test("real pools: every mixed problem with numeric parts has an auto-marked rubric row", async () => {
  const { pools: real } = await dataP;
  const bad = [];
  for (const [m, ps] of Object.entries(real)) {
    for (const p of ps) if (p.mode === "mixed" && p.parts.length && p.autoRow < 0) bad.push(`${m}/${p.id}`);
  }
  assert.deepEqual(bad, [], "numeric parts with no rubric row to earn their marks");
});
