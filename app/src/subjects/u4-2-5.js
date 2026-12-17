// 4.2.5 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core. tokens and row3Top are strings (names, not numbers).
import { scoresToWeights, softmaxParts } from "../../../js/core/attention.js";
import { dataDomain, valueToT } from "../../../js/core/heatmaps.js";
import { c425 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: another row of scores, not the worked example.
const ALT = { scores: [4, 0, 2], dk: 4 };

// c425 reads row index 2 (the last token); the worked example and the figures start there.
const ASK = 2;

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c425(ex);
  const { tokens, Q, K, V } = ex.map;
  const dk = Q[0].length;
  const parts = softmaxParts(c.row3Scaled);
  const top = c.row3Weights.indexOf(Math.max(...c.row3Weights));

  const altRight = scoresToWeights(ALT.scores, ALT.dk);
  const altRaw = scoresToWeights(ALT.scores, ALT.dk, { scale: false });
  const altByDk = scoresToWeights(ALT.scores, ALT.dk, { scale: false, temperature: ALT.dk });

  // O4 examples: a score table (rows = asking token), and a correlation row coloured on a fixed and a fitted scale.
  const { tab, corr } = ex;
  const tabRun = scoresToWeights(tab.S, tab.dk);
  const tabCols = tabRun.weights[0].map((_, j) => tabRun.weights.reduce((t, r) => t + r[j], 0));
  const [rowMin, rowMax] = dataDomain([corr.row]);
  const fixedT = (v) => valueToT(v, [corr.lo, corr.hi]).t;
  const fitT = (v) => valueToT(v, [rowMin, rowMax]).t;
  const tList = (row) => row.map((v) => valueToT(v, dataDomain([row])).t);
  const mat = (M) => `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`;

  const raw = {
    tokens,
    n: tokens.length,
    askIndex: ASK,
    Q,
    K,
    V,
    dk,
    sqrtDk: Math.sqrt(dk),
    row3Scores: c.row3Scores,
    row3Scaled: c.row3Scaled,
    row3Weights: c.row3Weights,
    exps: parts.exps,
    expSum: parts.sum,
    row3Sum: c.row3Weights.reduce((t, x) => t + x, 0),
    row3Top: tokens[top],
    row3TopWeight: c.row3Weights[top],
    mapWeights: c.mapWeights,
    mapRowSums: c.mapRowSums,
    mapColSums: c.mapColSums,
    mapTotal: c.mapTotal,
    missingA: c.missingA,
    missingB: c.missingB,
    partialFilled: c.partialFilled,
    partialColSums: c.partialColSums,
    // Exam checker key: the two missing weights in the order the part asks.
    missingPair: [c.missingA, c.missingB],
    // The worked row on a fitted scale (fixed scale: t = weight), for the theory and the scale panel.
    fitT: tList(c.row3Weights),
    tab: {
      n: tab.S.length,
      dk: tab.dk,
      sqrtDk: Math.sqrt(tab.dk),
      scaled: tabRun.scaled,
      weights: tabRun.weights,
      colSums: tabCols,
      topColumn: tabCols.indexOf(Math.max(...tabCols)) + 1,
      topSum: Math.max(...tabCols),
    },
    tabRow1: [...tabRun.scaled[0], ...tabRun.weights[0]],
    tabRow2Cols: [...tabRun.weights[1], ...tabCols],
    corr: { lo: corr.lo, hi: corr.hi, rowMin, rowMax, mid: corr.row[1], row: corr.row, fixed: corr.row.map(fixedT), fit: corr.row.map(fitT) },
    corrFixed: corr.row.map(fixedT),
    corrFit: corr.row.map(fitT),
    // Compute-question explanations.
    alt: { sqrtDk: Math.sqrt(ALT.dk), scaled: altRight.scaled, weights: altRight.weights },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    altRightWeights2: altRight.weights[2],
    byDk: altByDk.weights[0],
    right: altRight.weights[0],
    raw: altRaw.weights[0],
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), m: { Q: mat(Q), K: mat(K), scoreTable: mat(tab.S), corrRow: `[${corr.row.join(", ")}]` } }, compute: { input: { scores: [...ALT.scores], dk: ALT.dk }, options, optionKeys, labels: { scores: "scores", dk: "key size" } } };
}
