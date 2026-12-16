// 4.2.4 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, trimmed strings under values.g. Every number comes from js/core.
import { add, dot, peOmega, positionalEncoding, sinDeg } from "../../../js/core/attention.js";
import { rope as ropeVec } from "../../../js/core/lm.js";
import { fmt } from "../../../js/ui/format.js";
import { c424 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// 4-dp text without trailing zeros: 100, 0.02, 6.2832. For divisors and angles that read better than 100.0000.
const compact = (x) => {
  const t = fmt(x);
  return t.includes(".") ? t.replace(/\.?0+$/, "") : t;
};

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { pos: 5, d: 4 };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c424(ex);
  const { q2, d6, d8, learned } = ex;
  const pairs = q2.d / 2;
  const pairIdx = Array.from({ length: pairs }, (_, i) => i);

  // Core default base, recovered rather than retyped: peOmega(1, 2) = 1 / base.
  const base = Math.round(1 / peOmega(1, 2));

  const altPe = positionalEncoding(ALT.pos, ALT.d);
  const altAngle = pairIdx.map((i) => ALT.pos * peOmega(i, ALT.d));

  // O4 examples: an embedding plus its position vector, and one rotary pair.
  const { add1, rope: rp } = ex;
  const add1Pe = positionalEncoding(add1.pos, add1.d);
  const add1Z = add([add1.embedding], [add1Pe])[0];
  // With two numbers there is one pair and the angle step is 1 radian per position; read it back from the core.
  const [c1, s1] = ropeVec([1, 0], 1);
  const theta = Math.round(Math.atan2(s1, c1) * 1e9) / 1e9; // shed float dust so it prints as 1
  const ropeQ = ropeVec(rp.q, rp.m);
  const ropeK = ropeVec(rp.k, rp.n);
  const ropeDot = dot(ropeQ, ropeK);
  const ropeDotShifted = dot(ropeVec(rp.q, rp.m2), ropeVec(rp.k, rp.n2));
  const mat = (v) => `[${v.join(", ")}]`;

  const raw = {
    pos: q2.pos,
    d: q2.d,
    pairs,
    base,
    exps: pairIdx.map((i) => (2 * i) / q2.d), // exponent 2i/d of each pair
    divisors: pairIdx.map((i) => 1 / peOmega(i, q2.d)),
    angles: c.q2Angles,
    wavelengths: c.q2Wavelengths,
    pe: c.q2Pe,
    // See-it: the word at this position, its embedding row, and embedding + position code (same width).
    embedding: q2.embedding,
    embedPe: add([q2.embedding], [c.q2Pe])[0],
    pos0Pe: c.pos0Pe,
    pos1Pe: c.pos1Pe,
    pos3Pe: c.pos3Pe,
    shifted: c.q2Shifted,
    sinDeg2: c.sinDeg2,
    dConcat: 2 * q2.d,
    // Intuition figure picks among these widths.
    dims: [q2.d, d6.d, d8.d],
    d6Divisors: c.d6Divisors,
    d6Angles: c.d6Angles,
    d6Pe: c.d6Pe,
    d8Divisors: c.d8Divisors,
    d8Angles: c.d8Angles,
    d8Pe: c.d8Pe,
    maxLen: learned.maxLen,
    learnedD: learned.d,
    learnedParams: c.learnedParams,
    add1: { pos: add1.pos, d: add1.d, angle: [0, 1].map((i) => add1.pos * peOmega(i, add1.d)), dConcat: 2 * add1.d, embedding: add1.embedding, pe: add1Pe, z: add1Z },
    add1Pe,
    add1Z,
    rope: { theta, m: rp.m, n: rp.n, m2: rp.m2, n2: rp.n2, q: ropeQ, k: ropeK, dot: ropeDot, dotShifted: ropeDotShifted },
    ropeRot: [...ropeQ, ...ropeK],
    ropeDot,
    ropeDotShifted,
    // Compute-question explanations.
    alt: {
      divisors: pairIdx.map((i) => 1 / peOmega(i, ALT.d)),
      angle: altAngle,
      pe: altPe,
      sinDeg: sinDeg(ALT.pos),
    },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  // Text order in the check why[] follows this sort: right (sine of 5 rad), second-pair sine, degrees, cosine.
  const keyed = {
    altPe0: altPe[0],
    altPe2: altPe[2],
    sinDeg: raw.alt.sinDeg,
    altPe1: altPe[1],
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return {
    // token is a word, not a number: it stays out of the f and g number strings.
    values: { ...raw, token: q2.token, add1Token: add1.token, m: { add1Embedding: mat(add1.embedding), ropeQ: mat(rp.q) }, c: { learnedParams: raw.learnedParams.toLocaleString("en-US") }, f: fmtTree(raw, { plainIntegers: false }), g: fmtTree(raw, { plainIntegers: false, format: compact }) },
    compute: { input: { ...ALT }, options, optionKeys, labels: { pos: "position", d: "model size" } },
  };
}
