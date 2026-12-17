// 2.5.2 binding: bind(subject) -> raw values, values.f 4-dp strings, values.s word names, compute data.
import { addVec, analogyVector, cosine, dot, dotOps, euclidOps, euclidean, norm, subVec } from "../../../js/core/embeddings.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { a: [2, 6, 1], b: [5, 2, 3] };

const sumSq = (v) => v.reduce((t, x) => t + x * x, 0);
const sumAbs = (v) => v.reduce((t, x) => t + Math.abs(x), 0);

export function bind(subject) {
  const { royal, plane, n } = subject.data;
  const { boy, girl, queen, king, man, woman, princess } = royal;
  const centre = (v) => subVec(v, plane.mean);
  const diff = { girl: subVec(boy, girl), queen: subVec(boy, queen) };
  const analogy = analogyVector(man, king, woman);
  const altDiff = subVec(ALT.a, ALT.b);

  const raw = {
    royal,
    plane,
    n,
    nMinus1: n - 1,
    // Worked example: boy against girl and queen.
    diff,
    sq: { girl: diff.girl.map((x) => x * x), queen: diff.queen.map((x) => x * x) },
    sumSq: { girl: sumSq(diff.girl), queen: sumSq(diff.queen) },
    dGirl: euclidean(boy, girl),
    dQueen: euclidean(boy, queen),
    dotGirl: dot(boy, girl),
    dotQueen: dot(boy, queen),
    normBoy: norm(boy),
    normGirl: norm(girl),
    normQueen: norm(queen),
    cosGirl: cosine(boy, girl),
    cosQueen: cosine(boy, queen),
    // Cost beat.
    dot300: dotOps(n),
    euclid300: euclidOps(n),
    // Centring beat: cosines move, distances stay.
    cosChild: cosine(plane.boy, plane.child),
    cosInfant: cosine(plane.boy, plane.infant),
    cosChildCentred: cosine(centre(plane.boy), centre(plane.child)),
    cosInfantCentred: cosine(centre(plane.boy), centre(plane.infant)),
    distChild: euclidean(plane.boy, plane.child),
    distInfant: euclidean(plane.boy, plane.infant),
    distChildCentred: euclidean(centre(plane.boy), centre(plane.child)),
    distInfantCentred: euclidean(centre(plane.boy), centre(plane.infant)),
    // Analogy beat: the result, its nearest words, and two wrong recipes.
    analogy,
    analogyQueen: euclidean(analogy, queen),
    analogyPrincess: euclidean(analogy, princess),
    wrongSign: subVec(addVec(king, man), woman),
    kingMinusMan: subVec(king, man),
    analogyGap: { queen: subVec(analogy, queen), princess: subVec(analogy, princess) },
    // Exam checker keys, in the order each part asks.
    boyDists: [euclidean(boy, girl), euclidean(boy, queen)],
    analogyDists: [euclidean(analogy, queen), euclidean(analogy, princess)],
    // Compute-question explanations.
    alt: {
      diff: altDiff,
      sumSq: sumSq(altDiff),
      dist: euclidean(ALT.a, ALT.b),
      manhattan: sumAbs(altDiff),
      cos: cosine(ALT.a, ALT.b),
    },
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [raw.alt.cos, raw.alt.dist, raw.alt.manhattan, raw.alt.sumSq].sort((x, y) => x - y);

  // values.s.words = word names for the figures (strings, so the numeric tests skip them).
  return {
    // f4: the worked distances at 4 dp even when whole (8 prints 8.0000), for Work it out only.
    values: { ...raw, f: fmtTree(raw), f4: fmtTree({ dGirl: raw.dGirl, dQueen: raw.dQueen }, { plainIntegers: false }), s: { words: Object.keys(royal) } },
    compute: { input: { a: [...ALT.a], b: [...ALT.b] }, labels: { a: "first vector", b: "second vector" }, options },
  };
}
