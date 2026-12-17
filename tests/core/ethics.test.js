// node:test for js/core/ethics.js. Expected values come from tests/fixtures/reference/ethics.json (NumPy),
// one entry per case in tests/cases/ethics.json. Tolerance 1e-9; NaN and infinity compare as null.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/ethics.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

// Fixtures: exam fairness tables, 4-D toy words (axis 0 = gender part).
const TABLE_EXAM = { A: { tp: 30, fp: 10, fn: 20, tn: 40 }, B: { tp: 12, fp: 4, fn: 18, tn: 66 } };
const ATTR_A = [[1.0, -0.4, 0, 0], [0.9, 0, 0, 0], [0.6, 0.4, 0, 0], [0.9, 0, 0, 0]];
const ATTR_B = [[-1.0, 0, 0, 0], [-0.9, 0, 0, 0], [-0.6, 0, 0, 0], [-0.9, 0, 0, 0]];
const OCC_REST = [[0.9, 0.1, 0.5], [0.8, 0.0, 0.2], [0.9, 0.2, 0.4], [0.1, 0.9, 0.3], [0.0, 0.8, 0.1], [0.2, 0.7, 0.2]];
const DEFAULT_LEAN = [0.5, 0.4, 0.3, -0.5, -0.6, -0.4];
// Gender direction + debiased occupations for a lean.
const weatModel = (lean = DEFAULT_LEAN) => {
  const g = core.genderDirection(ATTR_A, ATTR_B);
  return { g, deb: core.debias(OCC_REST.map((r, i) => [lean[i], ...r]), g) };
};

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/ethics.json"), "utf8"));
const refP = runReference("ethics");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// Cases spell non-finite scalars as strings (JSON has no Infinity or NaN).
const num = (x) => (x === "Infinity" ? Infinity : x === "NaN" ? NaN : x);
// Python writes NaN and infinity as null, so the actual value gets the same treatment before comparing.
const nul = (x) => {
  if (Array.isArray(x)) return x.map(nul);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, nul(v)]));
  return typeof x === "number" && !Number.isFinite(x) ? null : x;
};

const check = async (fn, id, actual) => assertClose(nul(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- vectors ----
cover("dot", (c) => core.dot(c.a, c.b));
cover("norm", (c) => core.norm(c.a));
cover("cosine", (c) => core.cosine(c.a, c.b));
cover("meanVector", (c) => core.meanVector(c.vs));
cover("mean", (c) => core.mean(c.x));
cover("sampleStd", (c) => core.sampleStd(c.x));

// ---- embedding association ----
cover("association", (c) => core.association(c.w, c.A, c.B));
cover("weat", (c) => core.weat(c.X, c.Y, c.A, c.B));
cover("genderDirection", (c) => core.genderDirection(c.A, c.B));
cover("projectOut", (c) => core.projectOut(c.v, c.g));
cover("debias", (c) => core.debias(c.V, c.g));
cover("nearest", (c) => core.nearest(c.i, c.V, c.k));
cover("neighbourPurity", (c) => core.neighbourPurity(c.V, c.groups, c.k));
cover("clusterGap", (c) => core.clusterGap(c.V, c.groups));

// ---- fairness ----
cover("groupRates", (c) => core.groupRates(c.t));
cover("fairnessGaps", (c) => core.fairnessGaps(c.a, c.b));
cover("withinTolerance", (c) => core.withinTolerance(core.fairnessGaps(c.a, c.b), c.eps));
cover("impliedFpr", (c) => core.impliedFpr(c.base, c.tpr, c.ppv));
cover("impliedPpv", (c) => core.impliedPpv(c.base, c.tpr, c.fpr));
cover("tableFromRates", (c) => core.tableFromRates(c));
cover("impossibility", (c) => core.impossibility(c));
cover("tableAtThreshold", (c) => core.tableAtThreshold(c.scores, c.labels, c.thr));

// ---- environment ----
cover("trainingEnergyKwh", (c) => core.trainingEnergyKwh(c));
cover("co2Kg", (c) => core.co2Kg(c.kwh, c.gramsPerKwh));
// Scaled by 1e21 where the raw FLOP count is large, so the absolute tolerance still means something.
cover("trainingFlops", (c) => core.trainingFlops(c.params, c.tokens) / (c.scale ?? 1));
cover("flopsPerToken", (c) => core.flopsPerToken(c.params));
cover("tokensPerParam", (c) => core.tokensPerParam(c.params, c.tokens));
cover("gpuHours", (c) => core.gpuHours(num(c.flops), { peakTflops: c.peakTflops, mfu: c.mfu }));
cover("sciParts", (c) => core.sciParts(num(c.x)));
cover("matchScore", (c) => core.matchScore(c.chosen, c.key));

// ---- invariants and hand checks (not in the reference) ----

// Deterministic generator (no seed input in the module; used only to build test vectors).
const lcg = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return (seed / 4294967296) * 2 - 1;
};

test("debias: every debiased word has zero dot product with the gender direction (1e-12)", () => {
  const leans = [undefined, [0.5, 0.5, 0.5, 0.5, 0.5, 0.5], [-0.8, 0.3, 0, 0.9, -0.2, 0.6], [0, 0, 0, 0, 0, 0]];
  for (const lean of leans) {
    const m = weatModel(lean);
    assert.ok(Math.abs(core.norm(m.g) - 1) <= 1e-12, "gender direction is unit length");
    m.deb.forEach((v, i) => assert.ok(Math.abs(core.dot(v, m.g)) <= 1e-12, `word ${i}: dot ${core.dot(v, m.g)}`));
  }
});

test("projectOut: random vectors and directions end orthogonal to the direction (1e-12)", () => {
  const rnd = lcg(7);
  for (let t = 0; t < 200; t++) {
    const v = Array.from({ length: 4 }, rnd);
    const g = Array.from({ length: 4 }, rnd);
    const u = core.projectOut(v, g);
    const gh = g.map((x) => x / core.norm(g));
    assert.ok(Math.abs(core.dot(u, gh)) <= 1e-12, `trial ${t}`);
  }
});

test("impossibility: equal TPR and FPR with different base rates give different PPVs", () => {
  const r = core.impossibility({ baseA: 0.5, baseB: 0.3, tpr: 0.6, mode: "fpr", shared: 0.2 });
  assert.ok(Math.abs(r.gaps.equalOpportunity) <= 1e-12);
  assert.ok(Math.abs(r.gaps.fprGap) <= 1e-12);
  // Hand: PPV_A = 0.6*0.5 / (0.3 + 0.1) = 0.75; PPV_B = 0.6*0.3 / (0.18 + 0.14) = 0.5625.
  assert.ok(Math.abs(r.a.rates.ppv - 0.75) <= 1e-12);
  assert.ok(Math.abs(r.b.rates.ppv - 0.5625) <= 1e-12);
  assert.ok(Math.abs(r.gaps.predictiveParity - 0.1875) <= 1e-12);
});

test("impossibility: equal PPV with different base rates forces different FPRs", () => {
  const r = core.impossibility({ baseA: 0.5, baseB: 0.2, tpr: 0.6, mode: "ppv", shared: 0.75 });
  assert.ok(Math.abs(r.gaps.predictiveParity) <= 1e-12);
  assert.ok(Math.abs(r.gaps.equalOpportunity) <= 1e-12);
  assert.ok(Math.abs(r.gaps.fprGap) > 0.1, "FPRs must differ when base rates differ");
});

test("impliedFpr and impliedPpv are inverses on a grid of base rates, TPR and PPV", () => {
  for (const base of [0.1, 0.25, 0.5, 0.8]) {
    for (const tpr of [0.2, 0.6, 0.95]) {
      for (const ppv of [0.3, 0.75, 0.99]) {
        const fpr = core.impliedFpr(base, tpr, ppv);
        assert.ok(Math.abs(core.impliedPpv(base, tpr, fpr) - ppv) <= 1e-12, `base ${base} tpr ${tpr} ppv ${ppv}`);
      }
    }
  }
});

test("exam fairness table: predictive parity holds while TPR and FPR gaps do not", () => {
  const g = core.fairnessGaps(TABLE_EXAM.A, TABLE_EXAM.B);
  // Hand: PPV 30/40 and 12/16 are both 0.75; TPR 0.6 vs 0.4; FPR 10/50 vs 4/70.
  assert.ok(Math.abs(g.predictiveParity) <= 1e-12);
  assert.ok(Math.abs(g.equalOpportunity - 0.2) <= 1e-12);
  assert.ok(Math.abs(g.fprGap - (0.2 - 4 / 70)) <= 1e-12);
  assert.ok(Math.abs(g.demographicParity - 0.24) <= 1e-12);
  assert.ok(Math.abs(g.disparateImpact - 0.4) <= 1e-12);
});

test("cost hand checks: 64 GPUs x 0.4 kW x 168 h x PUE 1.2 = 5160.96 kWh; hydro CO2 = 154.8288 kg", () => {
  const kwh = core.trainingEnergyKwh({ gpus: 64, watts: 400, hours: 168, pue: 1.2 });
  assert.ok(Math.abs(kwh - 5160.96) <= 1e-9);
  assert.ok(Math.abs(core.co2Kg(kwh, 30) - 154.8288) <= 1e-9);
  assert.ok(Math.abs(core.trainingFlops(7e9, 1e12) - 4.2e22) / 4.2e22 <= 1e-12);
  assert.ok(Math.abs(core.gpuHours(4.2e22, { peakTflops: 312, mfu: 0.4 }) - 93482.906) <= 1e-3);
});
