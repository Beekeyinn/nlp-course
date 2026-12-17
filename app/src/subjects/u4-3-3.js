// 4.3.3 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core. Strings (names, not numbers): decoder, source, chatTop, dortTop.
import { attention, causalMask, dot, rowSums, scoresToWeights, softmaxParts, visiblePairs } from "../../../js/core/attention.js";
import { c433 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Target words with a query in the toy data; the third word Le has none.
const DECODER = ["chat", "dort"];

// Compute-question input: another query and keys, not the worked example.
const ALT = { q: [2, 3], K: [[1, 0], [0, 1], [1, 1]] };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c433(ex);
  const { K, V, source } = ex.chat;
  const Q = [ex.chat.Q, ex.dort.Q];
  const dk = Q[0].length;
  const parts = softmaxParts(c.chatScaled);
  const topOf = (w) => w.indexOf(Math.max(...w));
  const topChat = topOf(c.chatWeights);
  const topDort = topOf(c.dortWeights);
  const mapWeights = [c.chatWeights, c.dortWeights];
  const colSums = source.map((_, j) => mapWeights.reduce((t, r) => t + r[j], 0));

  const altScores = ALT.K.map((k) => dot(ALT.q, k));
  const altDk = ALT.q.length;
  const altRight = scoresToWeights(altScores, altDk);
  const altRaw = scoresToWeights(altScores, altDk, { scale: false });
  const altByDk = scoresToWeights(altScores, altDk, { scale: false, temperature: altDk });

  // O4 examples: chat over the source with its last word as padding, and a small shape and cost count.
  const { padded, shape3 } = ex;
  const padMask = K.map((_, j) => (j === padded.keyNumber - 1 ? -Infinity : 0));
  const padRun = attention(ex.chat.Q, K, V, { mask: padMask });
  const sh = attention(shape3.Q, shape3.K, shape3.V);
  const shRows = sh.weights.length;
  const shCols = sh.weights[0].length;
  const shDk = shape3.Q[0].length;
  const shDv = shape3.V[0].length;
  const shapeReads = [shape3.K.length, causalMask(shRows)[shape3.tokenIndex].filter((x) => x === 0).length];

  const raw = {
    decoder: DECODER,
    source,
    rows: DECODER.length,
    cols: K.length,
    dk,
    dv: V[0].length,
    sqrtDk: Math.sqrt(dk),
    Q,
    K,
    V,
    chatScores: c.chatScores,
    chatScaled: c.chatScaled,
    chatWeights: c.chatWeights,
    chatContext: c.chatContext,
    exps: parts.exps,
    expSum: parts.sum,
    chatSum: c.chatWeights.reduce((t, x) => t + x, 0),
    chatTop: source[topChat],
    chatTopWeight: c.chatWeights[topChat],
    chatTopValue: V[topChat],
    dortScores: c.dortScores,
    dortScaled: c.dortScaled,
    dortWeights: c.dortWeights,
    dortContext: c.dortContext,
    dortContextHand: c.dortContextHand,
    dortTop: source[topDort],
    dortTopWeight: c.dortWeights[topDort],
    mapWeights,
    mapContext: [c.chatContext, c.dortContext],
    mapRowSums: rowSums(mapWeights),
    mapColSums: colSums,
    // The 5 by 7 shape of the exam, and its weight count.
    wide: ex.shape,
    weightCount: c.weightCount,
    // Exam checker keys: the numbers each old exam part asks for, in order.
    chatScoresScaled: [...c.chatScores, ...c.chatScaled],
    chatWeightsContext: [...c.chatWeights, ...c.chatContext],
    padded: { keyNumber: padded.keyNumber, weights: padRun.weights, context: padRun.output },
    paddedWeights: padRun.weights,
    paddedContext: padRun.output,
    shape3: {
      nq: shRows,
      nk: shCols,
      dk: shDk,
      dv: shDv,
      macScores: shRows * shCols * shDk, // each of the nq*nk scores is a dot product of length dk
      macBlend: shRows * shDv * shCols, // each of the nq*dv outputs sums nk weighted terms
      causalReads: shapeReads[1],
    },
    shapeDims: [shRows, shCols, sh.output.length, sh.output[0].length],
    shapeMacs: [shRows * shCols * shDk, shRows * shDv * shCols],
    shapeReads,
    // Comparison table: open pairs for the 5-token decoder and 7-token source of the exam shape.
    cmp: { causalOpen: visiblePairs(ex.shape.nq, "causal"), causalTotal: visiblePairs(ex.shape.nq, "full"), crossOpen: ex.shape.nq * ex.shape.nk },
    // Compute-question explanations.
    alt: { sqrtDk: Math.sqrt(altDk), scaled: altRight.scaled, weights: altRight.weights, raw: altRaw.weights, byDk: altByDk.weights },
  };

  // Right value plus three common mistakes (first key's weight, divide by d_k, no scaling), ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    otherWord: altRight.weights[0],
    byDk: altByDk.weights[2],
    right: altRight.weights[2],
    raw: altRaw.weights[2],
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  // Givens of the Work it out question as text: entries as given, so 0.5 stays 0.5.
  const mat = (M) => `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`;
  const m = { q0: `[${Q[0].join(", ")}]`, q1: `[${Q[1].join(", ")}]`, K: mat(K), V: mat(V) };

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m },
    compute: { input: { q: [...ALT.q], K: ALT.K.map((k) => [...k]), dk: altDk }, options, optionKeys, labels: { q: "query", K: "source keys", dk: "key size" } },
  };
}
