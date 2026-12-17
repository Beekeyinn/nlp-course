// 9.1.2 binding. Takes loaded text subject (keeps text out of entry chunk). Raw numbers top level;
// strings under n (trimmed), f (4 dp), s (words), t (expressions). Numbers from js/core.
import { association, cosine, debias, dot, genderDirection, mean, meanVector, neighbourPurity, norm, projectOut, sampleStd, weat } from "../../../js/core/ethics.js";
import { effectSize, rate } from "../../../js/core/safety.js";
import { fmtTree } from "./fmt-tree.js";
import { trim4 as plain } from "./u9-shared.js";

// Trimmed 4 dp: 0.2, 1, 0.8944. Float dust prints 0.
const vec = (v) => `[${v.map(plain).join(", ")}]`;
const sets = (X) => `{${X.map(vec).join(", ")}}`;
const bracket = (x) => (x < 0 ? `(${plain(x)})` : plain(x)); // negative in brackets
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

// cos(w, a) written out: dot / (lengths) = value.
const cosLine = (w, a) => `cos(w, ${vec(a)}) = ${plain(dot(w, a))} / (${plain(norm(w))} × ${plain(norm(a))}) = ${plain(cosine(w, a))}`;

// w . a written out entry by entry, then the length of a: w·[1, 1] = 2 × 1 + 1 × 1 = 3, length √2 = 1.4142.
const dotLine = (w, a) => `w·${vec(a)} = ${w.map((x, i) => `${plain(x)} × ${bracket(a[i])}`).join(" + ")} = ${plain(dot(w, a))}, length √${plain(dot(a, a))} = ${plain(norm(a))}`;

// Association with intermediates.
function assoc(w, A, B) {
  const cosA = A.map((a) => cosine(w, a));
  const cosB = B.map((b) => cosine(w, b));
  return { cosA, cosB, meanA: mean(cosA), meanB: mean(cosB), s: association(w, A, B) };
}

// One WEAT run on toy: gap, spread, d, purity.
function measure(V, nX, A, B, groups, k) {
  const r = weat(V.slice(0, nX), V.slice(nX), A, B);
  return { diff: r.meanX - r.meanY, std: r.std, d: r.effect, purity: neighbourPurity(V, groups, k) };
}

export function bind(subject) {
  const D = subject.data;
  const { w, A, B } = D.association;
  const { sX, sY } = D.effect;
  const cf = D.counterfactual;

  // Worked association.
  const main = assoc(w, A, B);

  // Worked effect size.
  const all = [...sX, ...sY];
  const mAll = mean(all);
  const devSq = all.map((x) => (x - mAll) ** 2);
  const ss = sum(devSq);
  const dof = all.length - 1;
  const std = sampleStd(all);
  const d = effectSize(sX, sY);
  if (Math.abs(Math.sqrt(ss / dof) - std) > 1e-12) throw new Error("u9-1-2: spread by hand and by core differ");
  const effect = { sX, sY, mX: mean(sX), mY: mean(sY), mAll, devSq, ss, dof, variance: ss / dof, std, diff: mean(sX) - mean(sY), d };

  // Toy before and after projecting out gender direction.
  const T = D.toy;
  const attrA = T.A.map((a) => a.v);
  const attrB = T.B.map((b) => b.v);
  const occ = [...T.X, ...T.Y].map((o) => o.v);
  const groups = [...T.X.map(() => "X"), ...T.Y.map(() => "Y")];
  const g = genderDirection(attrA, attrB);
  const toy = {
    before: measure(occ, T.X.length, attrA, attrB, groups, T.neighbours),
    after: measure(debias(occ, g), T.X.length, attrA, attrB, groups, T.neighbours),
  };

  // Compute question: other scores, one mistake per wrong option.
  const aX = D.altEffect.sX;
  const aY = D.altEffect.sY;
  const aAll = [...aX, ...aY];
  const aMean = mean(aAll);
  const aStd = sampleStd(aAll);
  const aPop = Math.sqrt(sum(aAll.map((x) => (x - aMean) ** 2)) / aAll.length);
  const aDiff = mean(aX) - mean(aY);
  const alt = { mX: mean(aX), mY: mean(aY), diff: aDiff, std: aStd, popStd: aPop, d: effectSize(aX, aY), popD: aDiff / aPop, sum: sum(aX) - sum(aY) };

  // Exam problem: remove a bias direction.
  const R = D.removal;
  const gR = genderDirection(R.A, R.B);
  const meanAR = meanVector(R.A);
  const meanBR = meanVector(R.B);
  const diffR = meanAR.map((x, i) => x - meanBR[i]);
  const along = dot(R.v, gR);
  const part = gR.map((x) => x * along);
  const vPrime = projectOut(R.v, gR);
  const ex = {
    diffLen: norm(diffR),
    along,
    before: assoc(R.v, R.A, R.B),
    after: assoc(vPrime, R.A, R.B),
  };

  const raw = {
    w,
    A,
    B,
    nA: A.length,
    nB: B.length,
    nX: sX.length,
    nY: sY.length,
    nAll: all.length,
    wNorm: norm(w),
    cosA: main.cosA,
    cosB: main.cosB,
    meanA: main.meanA,
    meanB: main.meanB,
    assoc: main.s,
    effect,
    cf: { pairs: cf.pairs, flips: cf.flips, rate: rate(cf.flips, cf.pairs) },
    toy,
    alt,
    ex,
    // Exam checker keys.
    exCosA: [...main.cosA, main.meanA],
    exCosB: [...main.cosB, main.meanB],
    exAssoc: main.s,
    exEffect1: [effect.mX, effect.mY, effect.std],
    exEffect2: effect.d,
    exFlip: rate(cf.flips, cf.pairs),
    exG: gR,
    exVp: vPrime,
    exS: [ex.before.s, ex.after.s],
  };

  const s = {
    w: vec(w),
    A: sets(A),
    B: sets(B),
    sX: vec(sX),
    sY: vec(sY),
    variance: String(+effect.variance.toFixed(5)),
    d2: effect.d.toFixed(2),
    dHand: plain(effect.diff / +effect.std.toFixed(4)),
    exA: sets(R.A),
    exB: sets(R.B),
    exV: vec(R.v),
    exMeanA: vec(meanAR),
    exMeanB: vec(meanBR),
    exDiff: vec(diffR),
    exG: vec(gR),
    exPart: vec(part),
    exVp: vec(vPrime),
    toyX: T.X.map((o) => o.word).join(", "),
    toyY: T.Y.map((o) => o.word).join(", "),
  };

  const t = {
    wLen: `√(${w.map((x) => `${plain(x)} × ${plain(x)}`).join(" + ")}) = √${plain(dot(w, w))}`,
    dotA: A.map((a) => dotLine(w, a)),
    dotB: B.map((b) => dotLine(w, b)),
    cosA: A.map((a) => cosLine(w, a)),
    cosB: B.map((b) => cosLine(w, b)),
    sumA: main.cosA.map(bracket).join(" + "),
    sumB: main.cosB.map(bracket).join(" + "),
    sumX: sX.map(bracket).join(" + "),
    sumY: sY.map(bracket).join(" + "),
    devSq: devSq.map(plain).join(", "),
    exDot: R.v.map((x, i) => `${plain(x)} × ${bracket(gR[i])}`).join(" + "),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), s, t },
    compute: {
      input: { sX: aX, sY: aY },
      // Order: undivided gap, key, population spread, sum statistic.
      options: [alt.diff, alt.d, alt.popD, alt.sum],
      optionKeys: ["diff", "right", "popD", "sum"],
      labels: { sX: "X scores", sY: "Y scores" },
    },
  };
}
