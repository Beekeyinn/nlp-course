// 2.6.2 bind(subject): raw values, values.f 4-dp strings, compute data; core embeddings.js.
// values.s = display words, the only strings among raw values (tests skip them).
import { composeVectors, cosine, dot, mixVectors, norm } from "../../../js/core/embeddings.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Share of the finance sense in the worked blend: the typed "50-50" of the theory. The intuition figure starts here.
export const SHARE = 0.5;

// Compute-question input: two unit senses and an uneven blend, so the answer cannot be recalled.
// secondSense is typed, not 1 - firstSense: 1 - 0.8 is 0.19999999999999996 and would print that way.
const ALT = { firstSense: 0.8, secondSense: 0.2 };
const ALT_SENSES = { first: [1, 0], second: [0, 1] };

export function bind(subject) {
  const D = subject.data;
  const { finance, river } = D.senses;
  const blend = mixVectors(finance, river, SHARE);

  // Every neighbour is a non-zero vector and so is the blend: no zero-norm NaN cosines.
  const near = Object.fromEntries(Object.entries(D.neighbours).map(([w, v]) => [w, cosine(blend, v)]));
  const ranked = Object.entries(near).sort((a, b) => b[1] - a[1]);

  const { parts, vectors, meaning } = D.idiom;
  const mean = composeVectors(parts.map((w) => vectors[w]), "mean");
  const die = vectors[meaning];
  const vecText = (v) => `[${v.join(", ")}]`;

  const altBlend = mixVectors(ALT_SENSES.first, ALT_SENSES.second, ALT.firstSense);
  const alt = {
    blend: altBlend,
    dot: dot(altBlend, ALT_SENSES.first),
    len: norm(altBlend),
    cosFirst: cosine(altBlend, ALT_SENSES.first),
    cosSecond: cosine(altBlend, ALT_SENSES.second),
    even: cosine(mixVectors(ALT_SENSES.first, ALT_SENSES.second, SHARE), ALT_SENSES.first), // mistake: ignore the uneven weights
  };

  const raw = {
    finance,
    river,
    share: SHARE,
    rest: 1 - SHARE,
    senseDot: dot(finance, river),
    // Squared-entry sums printed under each length.
    financeSq: dot(finance, finance),
    riverSq: dot(river, river),
    blendSq: dot(blend, blend),
    financeLen: norm(finance),
    riverLen: norm(river),
    senseCos: cosine(finance, river),
    blend,
    blendLen: norm(blend),
    blendDotFin: dot(blend, finance),
    blendDotRiv: dot(blend, river),
    blendFin: cosine(blend, finance),
    blendRiv: cosine(blend, river),
    near,
    // Working of each neighbour cosine: dot with the blend, and the word's own length.
    nearDot: Object.fromEntries(Object.entries(D.neighbours).map(([w, v]) => [w, dot(blend, v)])),
    nearLen: Object.fromEntries(Object.entries(D.neighbours).map(([w, v]) => [w, norm(v)])),
    nearTop: ranked[0][1],
    nearLow: ranked[ranked.length - 1][1],
    neighbourVecs: D.neighbours, // the intuition figure re-blends against these live
    idiomMean: mean,
    idiomDims: mean.length,
    idiomDot: dot(mean, die),
    idiomLen: norm(mean),
    dieLen: norm(die),
    idiomDie: cosine(mean, vectors[meaning]),
    idiomKick: cosine(mean, vectors[parts[0]]),
    alt,
    s: {
      features: D.features.join(", "),
      nearest: ranked[0][0],
      farthest: ranked[ranked.length - 1][0],
      part0: parts[0],
      part1: parts[1],
      meaning,
    },
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [alt.cosSecond, alt.even, ALT.firstSense, alt.cosFirst].sort((a, b) => a - b);

  // m: given vectors as text for Work it out (outside raw, so f does not copy them).
  const m = {
    ranking: ranked.map(([w]) => w).join(", "),
    near: Object.fromEntries(Object.entries(D.neighbours).map(([w, v]) => [w, vecText(v)])),
    idiom: Object.fromEntries(Object.entries(vectors).map(([w, v]) => [w, vecText(v)])),
  };

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m }, compute: { input: { ...ALT }, labels: { firstSense: "weight of the first sense", secondSense: "weight of the second sense" }, options } };
}
