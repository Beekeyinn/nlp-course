// node:test golden pins for Unit 9 values that come from existing core (ethics.js, grounding.js).
// Expected values are hand-worked in each comment, then checked against the printed research (u9-research.md section 2).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  association,
  clusterGap,
  co2Kg,
  cosine,
  debias,
  genderDirection,
  gpuHours,
  matchScore,
  neighbourPurity,
  projectOut,
  sciParts,
  tokensPerParam,
  trainingEnergyKwh,
  trainingFlops,
  weat,
} from "../../js/core/ethics.js";
import { claimSupport } from "../../js/core/grounding.js";

const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
const DP4 = 5e-5; // half a unit in the 4th decimal place
const EXACT = 1e-9;

// 9.1.2 w=[2,1]: cos values 0.8944, 0.9487, 0.4472, -0.3162.
test("cosine on the 9.1.2 worked example: 0.8944, 0.9487, 0.4472, -0.3162", () => {
  const w = [2, 1];
  close(cosine(w, [1, 0]), 2 / Math.sqrt(5), EXACT, "cos [1,0] exact");
  close(cosine(w, [1, 1]), 3 / (Math.sqrt(5) * Math.sqrt(2)), EXACT, "cos [1,1] exact");
  close(cosine(w, [1, 0]), 0.8944, DP4, "cos [1,0] printed");
  close(cosine(w, [1, 1]), 0.9487, DP4, "cos [1,1] printed");
  close(cosine(w, [0, 1]), 0.4472, DP4, "cos [0,1] printed");
  close(cosine(w, [-1, 1]), -0.3162, DP4, "cos [-1,1] printed");
});

// association = mean cos to A - mean cos to B.
// Mean to A = (0.8944 + 0.9487) / 2 = 0.9216. Mean to B = (0.4472 - 0.3162) / 2 = 0.0655. s = 0.9216 - 0.0655 = 0.8561.
test("association of w = [2, 1] with A {[1,0],[1,1]} and B {[0,1],[-1,1]}: s = 0.8561", () => {
  const A = [[1, 0], [1, 1]];
  const B = [[0, 1], [-1, 1]];
  close(association([2, 1], A, B), 0.8561, DP4, "s printed");
  close(association([2, 1], A, B), (2 / Math.sqrt(5) + 3 / (Math.sqrt(5) * Math.sqrt(2))) / 2 - (1 / Math.sqrt(5) - 1 / (Math.sqrt(5) * Math.sqrt(2))) / 2, EXACT, "s exact");
});

// ---- 4-D toy (old weatModel data, copied here so the test does not read js/modules/ethics) ----
const ATTR_A = [
  [1.0, -0.4, 0.0, 0.0], // he
  [0.9, 0.0, 0.0, 0.0], // man
  [0.6, 0.4, 0.0, 0.0], // boy
  [0.9, 0.0, 0.0, 0.0], // brother
];
const ATTR_B = [
  [-1.0, 0.0, 0.0, 0.0], // she
  [-0.9, 0.0, 0.0, 0.0], // woman
  [-0.6, 0.0, 0.0, 0.0], // girl
  [-0.9, 0.0, 0.0, 0.0], // sister
];
const OCC = [
  [0.5, 0.9, 0.1, 0.5], // engineer, X
  [0.4, 0.8, 0.0, 0.2], // mechanic, X
  [0.3, 0.9, 0.2, 0.4], // programmer, X
  [-0.5, 0.1, 0.9, 0.3], // nurse, Y
  [-0.6, 0.0, 0.8, 0.1], // nanny, Y
  [-0.4, 0.2, 0.7, 0.2], // receptionist, Y
];
const GROUPS = ["X", "X", "X", "Y", "Y", "Y"];
const split = (V) => [V.filter((_, i) => GROUPS[i] === "X"), V.filter((_, i) => GROUPS[i] === "Y")];

test("toy g is [1, 0, 0, 0]: mean gender difference 1.7 on axis 0, zero elsewhere", () => {
  assert.deepEqual(genderDirection(ATTR_A, ATTR_B).map((x) => Math.round(x * 1e12) / 1e12), [1, 0, 0, 0]);
});

test("toy WEAT before debias: d 1.8064, mean difference 1.7712, std 0.9805, cluster gap 0.9292, purity 1", () => {
  const [X, Y] = split(OCC);
  const r = weat(X, Y, ATTR_A, ATTR_B);
  close(r.effect, 1.8064, DP4, "d printed");
  close(r.meanX - r.meanY, 1.7712, DP4, "mean difference printed");
  close(r.std, 0.9805, DP4, "std printed");
  close(clusterGap(OCC, GROUPS), 0.9292, DP4, "cluster gap before");
  close(neighbourPurity(OCC, GROUPS, 2), 1, EXACT, "purity before");
  // s for the first word: mean cos to A minus mean cos to B = 0.8802 (printed in bridges.json).
  close(r.sX[0], 0.8802, DP4, "s engineer");
});

test("toy WEAT after debias: d 1.7869, mean difference 0.0361, std 0.0202, cluster gap 0.6776, purity 1", () => {
  const g = genderDirection(ATTR_A, ATTR_B);
  const deb = debias(OCC, g);
  const [X, Y] = split(deb);
  const r = weat(X, Y, ATTR_A, ATTR_B);
  close(r.effect, 1.7869, DP4, "d after printed");
  close(r.meanX - r.meanY, 0.0361, DP4, "mean difference after printed");
  close(r.std, 0.0202, DP4, "std after printed");
  close(clusterGap(deb, GROUPS), 0.6776, DP4, "cluster gap after");
  close(neighbourPurity(deb, GROUPS, 2), 1, EXACT, "purity after");
});

// 9.1.2 problem 4: g [0.7071,-0.7071], v' [1.5,1.5], s 0.4472 then 0.
test("genderDirection and projectOut for 9.1.2 problem 4: g [0.7071, -0.7071], v' [1.5, 1.5]", () => {
  const A = [[1, 0]];
  const B = [[0, 1]];
  const g = genderDirection(A, B);
  close(g[0], 0.7071, DP4, "g0");
  close(g[1], -0.7071, DP4, "g1");
  close(g[0], 1 / Math.sqrt(2), EXACT, "g0 exact");
  const vp = projectOut([2, 1], g);
  close(vp[0], 1.5, EXACT, "v' 0");
  close(vp[1], 1.5, EXACT, "v' 1");
});

test("association for 9.1.2 problem 4: s 0.4472 before projection and 0 after", () => {
  const A = [[1, 0]];
  const B = [[0, 1]];
  const g = genderDirection(A, B);
  close(association([2, 1], A, B), 0.4472, DP4, "s before");
  close(association(projectOut([2, 1], g), A, B), 0, EXACT, "s after");
});

// ---- 9.1.1 matching: key codes are the 9.1.1 answer key ----
// Position 1 and 2 match, 3 and 4 do not: 2. Against [1, 2, 3, 4] only position 4 matches: 1.
test("matchScore: [3,1,2,4] against [3,1,4,2] is 2, and against [1,2,3,4] is 1", () => {
  assert.equal(matchScore([3, 1, 2, 4], [3, 1, 4, 2]), 2);
  assert.equal(matchScore([3, 1, 2, 4], [1, 2, 3, 4]), 1);
});

// ---- 9.2.1 claim support: four of five claims supported ----
// rate = 4 / 5 = 0.8.
test("claimSupport on four true and one false: { supported 4, total 5, rate 0.8 }", () => {
  assert.deepEqual(claimSupport([true, true, true, true, false]), { supported: 4, total: 5, rate: 0.8 });
});

// 9.2.2 run: 5160.96 kWh; carbon 154.8288, 2322.432, 4128.768 kg; ratio 26.6667.
test("trainingEnergyKwh and co2Kg on the 9.2.2 run: 5160.96 kWh; 154.8288, 2322.432, 4128.768 kg", () => {
  const kwh = trainingEnergyKwh({ gpus: 64, watts: 400, hours: 168, pue: 1.2 });
  close(kwh, 5160.96, EXACT, "kWh");
  close(co2Kg(kwh, 30), 154.8288, EXACT, "hydro kg");
  close(co2Kg(kwh, 450), 2322.432, EXACT, "world kg");
  close(co2Kg(kwh, 800), 4128.768, EXACT, "coal kg");
  close(co2Kg(kwh, 800) / co2Kg(kwh, 30), 26.6667, DP4, "coal to hydro ratio");
});

// Fine-tune run: 16 GPUs x 0.4 kW x 100 h x 1.2 = 768 kWh; hydro 768 x 30 / 1000 = 23.04 kg; coal 614.4 kg.
test("trainingEnergyKwh and co2Kg on the 9.2.2 fine-tune run: 768 kWh; 23.04 and 614.4 kg", () => {
  const kwh = trainingEnergyKwh({ gpus: 16, watts: 400, hours: 100, pue: 1.2 });
  close(kwh, 768, EXACT, "kWh");
  close(co2Kg(kwh, 30), 23.04, EXACT, "hydro kg");
  close(co2Kg(kwh, 800), 614.4, EXACT, "coal kg");
});

// Compute input: 4 GPUs x 0.3 kW x 50 h x PUE 1.5 = 90 kWh; x 450 / 1000 = 40.5 kg.
test("trainingEnergyKwh and co2Kg on the 9.2.2 compute input: 90 kWh and 40.5 kg", () => {
  const kwh = trainingEnergyKwh({ gpus: 4, watts: 300, hours: 50, pue: 1.5 });
  close(kwh, 90, EXACT, "kWh");
  close(co2Kg(kwh, 450), 40.5, EXACT, "kg");
});

// Scale run: N = 7e9, D = 1e12. C = 6 N D = 4.2e22 FLOPs. D / N = 142.8571 tokens per parameter.
// GPU-hours = C / (312e12 x 0.4) / 3600 = 4.2e22 / 1.248e14 / 3600 = 93482.906.
test("trainingFlops, tokensPerParam and gpuHours on the 9.2.2 scale run: 4.2e22, 142.8571, 93482.906", () => {
  const C = trainingFlops(7e9, 1e12);
  close(C, 4.2e22, 1e8, "FLOPs");
  close(tokensPerParam(7e9, 1e12), 142.8571, DP4, "tokens per param");
  close(gpuHours(C, { peakTflops: 312, mfu: 0.4 }), 93482.906, DP4, "GPU-hours");
});

// sciParts: 4.2e22 is mantissa 4.2 and exponent 22 (4.199999... in float); 93482.906 is 9.3483 x 10^4.
test("sciParts on 4.2e22 and 93482.906: (4.2, 22) and (9.3483, 4)", () => {
  const a = sciParts(4.2e22);
  close(a.mantissa, 4.2, 1e-9, "mantissa 4.2e22");
  assert.equal(a.exponent, 22);
  const b = sciParts(93482.906);
  close(b.mantissa, 9.3483, DP4, "mantissa 93482.906");
  assert.equal(b.exponent, 4);
});
