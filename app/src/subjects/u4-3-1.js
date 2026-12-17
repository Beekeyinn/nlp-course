// 4.3.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core.
// Strings among the raw values (maskTex, maskText, scaledMaskTex, scaledMaskText) are display labels for the mask row, not numbers; they stay out of values.f.
import { add, attention, causalMask, scoresToWeights, softmaxParts } from "../../../js/core/attention.js";
import { fmt } from "../../../js/ui/format.js";
import { c431 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape; integers stay plain ("0", "2"). fill() prints numbers raw, so display needs this.
const BLOCK = -Infinity; // mask value of a blocked pair
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));

// Compute-question input: another row, key 3 padded; not the worked example.
const ALT = { scores: [8, 2, 6], dk: 16, blockedKey: 3 };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c431(ex);
  const { row, causal3 } = ex;
  const scores = row.scores[0];
  const gate = row.padMask[0];
  const flags = gate.map((g) => (g === BLOCK ? 1 : 0));
  const padAt = flags.indexOf(1);
  const open = flags.filter((f) => f === 0).length;
  const scaled = c.rowScaled[0];
  const free = c.rowFree[0];
  // e^z of the scaled scores plus the mask: the blocked key gives exactly 0.
  const maskedParts = softmaxParts(scaled.map((x, j) => x + gate[j]));
  // The same with nothing blocked: Work it out step 6 shows the unmasked sum.
  const freeParts = softmaxParts(scaled);

  const altMask = ALT.scores.map((_, j) => (j === ALT.blockedKey - 1 ? BLOCK : 0));
  const altRight = scoresToWeights(ALT.scores, ALT.dk, { mask: altMask });
  const altFree = scoresToWeights(ALT.scores, ALT.dk);
  const altRaw = scoresToWeights(ALT.scores, ALT.dk, { mask: altMask, scale: false });
  const altByDk = scoresToWeights(ALT.scores, ALT.dk, { mask: altMask, scale: false, temperature: ALT.dk });
  const altOpen = altRight.scaled.filter(Number.isFinite);

  // O4 examples: a causal mask plus a padding column (masks add), and a masked output with values.
  const { comb, outEx } = ex;
  const nC = comb.S.length;
  const padRows = comb.S.map(() => comb.S[0].map((_, j) => (j === comb.padKey - 1 ? BLOCK : 0)));
  const combRun = scoresToWeights(comb.S, comb.dk, { mask: add(causalMask(nC), padRows) });
  const combScaled = scoresToWeights(comb.S, comb.dk).scaled;
  const outMask = outEx.K.map((_, j) => (j === outEx.padKey - 1 ? BLOCK : 0));
  const outRun = attention(outEx.Q, outEx.K, outEx.V, { mask: outMask });
  const outHand = attention(outEx.Q, outEx.K, outEx.V, { mask: outMask, roundDigits: 4 });
  const outFree = attention(outEx.Q, outEx.K, outEx.V);
  const mat = (M) => `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`;

  const raw = {
    n: scores.length,
    dk: row.dk,
    sqrtDk: Math.sqrt(row.dk),
    rowScores: scores,
    rowScaled: scaled,
    rowFree: free,
    rowMasked: c.rowMasked[0],
    padKey: padAt + 1, // 1-based, for prose
    padFlags: flags, // 1 = blocked
    maskedExps: maskedParts.exps,
    maskedSum: maskedParts.sum,
    freeSum: freeParts.sum,
    padFreeWeight: free[padAt],
    rowZeroAfter: c.rowZeroAfter,
    zeroSum: c.rowZeroAfterSum,
    rowRenormalised: c.rowRenormalised,
    rowEven: flags.map((f) => (f ? 0 : 1 / open)), // the open keys share equally: the wrong shortcut
    // Causal grid for the Intuition figure: the figure builds the masks itself with the core.
    S: causal3.S,
    sDk: causal3.dk,
    causalWeights: c.causalWeights,
    row2Scaled: c.causalRow2Scaled,
    causalRow3Scaled: c.causalScaled[2],
    // Exam checker key: row 2 without its blocked third weight, then all of row 3.
    causalRows23: [c.causalWeights[1][0], c.causalWeights[1][1], ...c.causalWeights[2]],
    comb: { dk: comb.dk, sqrtDk: Math.sqrt(comb.dk), padKey: comb.padKey, scaled: combScaled, weights: combRun.weights },
    combRow2: [combScaled[1][0], combScaled[1][1], combRun.weights[1][0], combRun.weights[1][1]],
    combRow3: [combRun.weights[2][0], combRun.weights[2][1]],
    outEx: { dk: outEx.dk, scores: outRun.scores, weights: outRun.weights, output: outRun.output, hand: outHand.output, free: outFree.output, freeWeights: outFree.weights },
    outWeights: outRun.weights,
    outVector: outRun.output,
    outFree: outFree.output,
    // Compute-question explanations.
    alt: {
      sqrtDk: Math.sqrt(ALT.dk),
      scaled: altOpen,
      weights: altRight.weights,
      free: altFree.weights,
      rawGap: ALT.scores[0] - ALT.scores[1],
      rawGapText: fmt(ALT.scores[0] - ALT.scores[1]), // 4 dp like scaledGap: the pitfall compares the two gaps side by side
      scaledGap: altOpen[0] - altOpen[1],
    },
  };

  const labels = {
    // Unmasked e-powers kept at 4 dp even when whole (e^0 = 1.0000), as the other calc lines print them.
    freeExpText: freeParts.exps.map((x) => fmt(x)),
    maskTex: gate.map((g) => (g === BLOCK ? "-\\infty" : String(g))).join(", "),
    maskText: gate.map((g) => (g === BLOCK ? "−∞" : String(g))).join(", "),
    scaledMaskTex: scaled.map((x, j) => (flags[j] ? "-\\infty" : show(x))).join(", "),
    scaledMaskText: scaled.map((x, j) => (flags[j] ? "−∞" : show(x))).join(", "),
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    noMask: altFree.weights[0],
    byDk: altByDk.weights[0],
    right: altRight.weights[0],
    raw: altRaw.weights[0],
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  const m = { combS: mat(comb.S), outQ: `[${outEx.Q.join(", ")}]`, outK: mat(outEx.K), outV: mat(outEx.V) };

  return { values: { ...raw, ...labels, m, f: fmtTree(raw) }, compute: { input: { scores: [...ALT.scores], dk: ALT.dk, blockedKey: ALT.blockedKey }, options, optionKeys, labels: { scores: "raw scores", dk: "key size", blockedKey: "blocked key" } } };
}
