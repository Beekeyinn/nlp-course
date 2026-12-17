// 8.3.1 binding. Raw numbers top level; values.f 4 dp, values.n trimmed, values.t words. Numbers from js/core.
import { dropStats, overallAccuracy } from "../../../js/core/interpretability.js";
import { fmtTree } from "./fmt-tree.js";
import { stops, trim4 } from "./u8-shared.js";

// cases * accuracy is whole; round drops float noise.
const whole = (x) => Math.round(x * 1e6) / 1e6;
const sum = (a) => a.reduce((s, x) => s + x, 0);
const pct = (x) => `${+(x * 100).toFixed(1)} percent`;

// Per slice: correct, wrong. Overall from core.
function weigh(slices) {
  const correct = slices.map((s) => whole(s.cases * s.accuracy));
  const errors = slices.map((s, i) => whole(s.cases - correct[i]));
  return { cases: sum(slices.map((s) => s.cases)), correct, errors, errTotal: sum(errors), overall: overallAccuracy(slices) };
}

// First changed word: "great to graet".
function edit({ clean, typo }) {
  const [a, b] = [clean.split(" "), typo.split(" ")];
  const i = a.findIndex((w, k) => w !== b[k]);
  if (a.length !== b.length || i < 0) throw new Error(`u8-3-1: typo example "${typo}" is not one edited word of "${clean}"`);
  return `${a[i]} to ${b[i]}`;
}

export function bind(subject) {
  const D = subject.data;
  const [common, rare] = D.slices;
  const drop = { ...D.drop, ...dropStats(D.drop) };
  const w = weigh(D.slices);
  const caseShare = rare.cases / w.cases;
  const errShare = w.errors[1] / w.errTotal;
  const errShareCommon = w.errors[0] / w.errTotal;

  // Grid: common keeps accuracy, takes cases rare leaves.
  const T = D.slider;
  const sizes = stops(T.size);
  const accs = stops(T.acc);
  const cell = (size, acc) => {
    const g = weigh([{ cases: w.cases - size, accuracy: common.accuracy }, { cases: size, accuracy: acc }]);
    const cases = size / w.cases;
    const errs = g.errors[1] / g.errTotal;
    return { size, acc, overall: g.overall, gap: g.overall - acc, errRare: g.errors[1], errTotal: g.errTotal, caseShare: cases, errShare: errs, t: { caseShare: pct(cases), errShare: pct(errs) } };
  };
  const grid = sizes.map((size) => accs.map((acc) => cell(size, acc)));
  const startSize = sizes.indexOf(rare.cases);
  const startAcc = accs.indexOf(rare.accuracy);
  if (startSize < 0 || startAcc < 0) throw new Error("u8-3-1: the worked rare slice is not a slider step");
  if (Math.abs(grid[startSize][startAcc].overall - w.overall) > 1e-12) throw new Error("u8-3-1: the slider start is not the worked overall accuracy");
  if (!grid.flat().every((c) => c.errTotal > 0 && Number.isFinite(c.overall))) throw new Error("u8-3-1: a slider position has no errors or no overall accuracy");

  // Compute: alt slices; each wrong option = one mistake.
  const A = D.alt.slices;
  const aw = weigh(A);
  const [big, small] = A[0].cases >= A[1].cases ? [A[0], A[1]] : [A[1], A[0]];
  const keyed = { mean: (A[0].accuracy + A[1].accuracy) / 2, large: big.accuracy, gap: big.accuracy - small.accuracy, right: aw.overall };
  const alt = {
    cases: A.map((s) => s.cases),
    accuracy: A.map((s) => s.accuracy),
    correct: aw.correct,
    total: aw.cases,
    overall: aw.overall,
    mean: keyed.mean,
    large: keyed.large,
    gap: keyed.gap,
  };
  const label = (s) => `${s.cases} cases at ${trim4(s.accuracy)}`;

  const raw = {
    drop,
    slices: D.slices,
    cases: w.cases,
    correct: w.correct,
    errors: w.errors,
    errTotal: w.errTotal,
    overall: w.overall,
    caseShare,
    errShare,
    errShareCommon,
    typo: D.typo,
    // One result per size, accuracy.
    slider: {
      size: { min: T.size.min, max: T.size.max, step: T.size.step, startAt: startSize },
      acc: { min: T.acc.min, max: T.acc.max, step: T.acc.step, startAt: startAcc },
      commonAccuracy: common.accuracy,
      commonName: common.name,
      grid,
    },
    alt,
  };

  const t = {
    relative: pct(drop.relative),
    caseShare: pct(caseShare),
    errShare: pct(errShare),
    rareWrong: pct(1 - rare.accuracy),
    edit: D.typo.map(edit),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: trim4 }), t },
    compute: {
      input: { common: label(A[0]), rare: label(A[1]) },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { common: "common slice", rare: "rare slice" },
    },
  };
}
