// 2.5.1 binding (takes the loaded text subject): raw numbers at top level, 4-dp strings under values.f, display strings under values.s. Every number comes from js/core/embeddings.js (dot, norm, cosine, angleDeg) applied to subject.data; no Unit 2 calc file exists.
import { angleDeg, cosine, dot, norm, scaleVec } from "../../../js/core/embeddings.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { p: [2, 0], q: [1, 2] };

// Zero vector for the undefined-cosine lesson (a constant: no data key holds one). The core returns NaN for it.
const ZERO = [0, 0, 0];

// Default tolerance of the exam checker (abs), quoted in one pitfall.
const CHECKER_TOL = 0.001;

const sumAbs = (v) => v.reduce((t, x) => t + Math.abs(x), 0);
const twoDp = (x) => Math.round(x * 100) / 100;

// Every quantity of one cosine calculation, with the working (entry products, squares) the steps print.
function pair(a, b) {
  const angle = angleDeg(a, b);
  return {
    dot: dot(a, b),
    terms: a.map((x, i) => x * b[i]),
    sqa: a.map((x) => x * x),
    sqb: b.map((x) => x * x),
    sumsqa: dot(a, a),
    sumsqb: dot(b, b),
    na: norm(a),
    nb: norm(b),
    prod: norm(a) * norm(b),
    cos: cosine(a, b),
    angle,
    angle2: twoDp(angle), // prints 45 and 10.67 without trailing zeros
  };
}

export function bind(subject) {
  const D = subject.data;
  const { cat, dog, car, lion } = D.pets;
  const { p, q } = D.small;
  const { a, b } = D.ints;

  const pq = pair(p, q);
  const cd = pair(cat, dog);
  const cc = pair(cat, car);
  const cl = cosine(cat, lion);
  const ii = pair(a, b);
  const { a: sa, b: sb } = D.stretch; // [1, 2] and its stretched copy [3, 6]
  const aa = pair(sa, sa);
  const ab = pair(sa, sb);
  const triple = cosine(a, scaleVec(a, 3));

  // Wrong cosines of p and q the old options name: lengths by adding entries, q cut to a whole number, q's first entry as its length.
  const pqL1 = pq.dot / (sumAbs(p) * sumAbs(q));
  const pqFloor = Math.floor(pq.nb);
  const pqRound = pq.dot / (pq.na * pqFloor);
  const pqFirst = pq.dot / (pq.na * q[0]);

  const alt = pair(ALT.p, ALT.q);
  const altOnlyQ = alt.dot / alt.nb; // forgot the length of p
  const altSquared = alt.dot / (alt.sumsqa * alt.sumsqb); // squared lengths in the denominator

  // Angle a student gets by hand from the printed 4-dp cosine of cat and car: it can differ from the exact one in the last digit.
  const handAngle = (c) => ((Math.acos(Number(fmt(c))) * 180) / Math.PI).toFixed(2);
  const zero = cosine(ZERO, cat);
  const lionGap = Math.abs(1 - cl);

  const raw = {
    // Data inputs, so text can print them.
    pets: D.pets,
    small: D.small,
    ints: D.ints,
    stretch: D.stretch,
    pq,
    cd,
    cc,
    cl,
    ii,
    aa,
    ab,
    triple,
    pqL1,
    pqFloor,
    pqRound,
    pqFirst,
    lionGap,
    tol: CHECKER_TOL,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    catDogCar: [cd.cos, cc.cos],
    catAll: [cd.cos, cc.cos, cl],
    intsDotCos: [ii.dot, ii.cos],
    // Compute-question explanations.
    alt: { ...alt, onlyQ: altOnlyQ, squared: altSquared },
  };

  // Display strings: NaN is never bound as a number. Documented, tests skip strings.
  const s = {
    zeroCos: Number.isFinite(zero) ? fmt(zero) : "no value",
    lion2dp: cl.toFixed(2),
    ccHand: handAngle(cc.cos),
  };

  // Right value plus three mistakes (squared lengths, forgot |p|, the dot product alone), ascending so the position gives nothing away. Right value is index 1.
  const options = [altSquared, alt.cos, altOnlyQ, alt.dot].sort((x, y) => x - y);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s }, compute: { input: { p: [...ALT.p], q: [...ALT.q] }, labels: { p: "vector p", q: "vector q" }, options } };
}

