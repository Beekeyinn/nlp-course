// data.computed of each Unit 4 text file as real js/core calls (no eval). One function per subject; names match the text file.
import {
  attention, attentionCost, causalMask, encoderLayer, decoderLayer, ffn, kvCache, layerNorm, learnedPeParams, matmul, mean, multiHead, multiHeadScalar,
  multiHeadScalarSeq, peOmega, peShift, peWavelength, positionalEncoding, rowSums, scoresToWeights, sinDeg, softmax, softmaxJacobian, variance, visibilityGrid, visiblePairs,
} from "../../core/attention.js";

const col = (M, j) => M.map((r) => r[j]);

export const c411 = ({ decay: d }) => ({
  decayNear: d.fast ** d.near,
  decayFar: d.fast ** d.far,
  growFar: d.grow ** d.far,
  pairs4: 4 * 4,
});

export const c412 = ({ lookup: l }) => {
  const w = softmax(l.scores);
  return { lookupWeights: w, lookupOutput: w[0] * l.values[0] + w[1] * l.values[1] };
};

export const c421 = ({ qkv: g }) => {
  const [Q, K, V] = [matmul(g.X, g.Wq), matmul(g.X, g.Wk), matmul(g.X, g.Wv)];
  const a = attention(Q, K, V);
  return { Q, K, V, scores: a.scores, scaled: a.scaled, weights: a.weights, output: a.output };
};

export const c422 = ({ q1, var1, alice, scale }) => {
  const a = (g, o) => attention(g.Q, g.K, g.V, o);
  const big = softmax(scale.big);
  return {
    q1Scores: a(q1).scores,
    q1Scaled: a(q1).scaled,
    q1Weights: a(q1).weights,
    q1OutputExact: a(q1).output,
    q1OutputHand: a(q1, { roundDigits: 4 }).output,
    q1Unscaled: a(q1, { scale: false }).weights,
    q1DividedByDk: scoresToWeights([2, 1], 2, { scale: false, temperature: 2 }).weights,
    sqrtDk64: Math.sqrt(scale.dk),
    bigWeights: big,
    bigSlope: softmaxJacobian(big)[0][0],
    var1Scores: a(var1).scores,
    var1Scaled: a(var1).scaled,
    var1Weights: a(var1).weights,
    var1OutputExact: a(var1).output,
    var1OutputHand: a(var1, { roundDigits: 4 }).output,
    aliceScores: a(alice).scores,
    aliceScaled: a(alice).scaled,
    aliceWeights: a(alice).weights,
    aliceOutputExact: a(alice).output,
    aliceOutput3dp: a(alice, { roundDigits: 3 }).output,
    hand2dp: a(q1, { roundDigits: 2 }).output,
  };
};

export const c423 = ({ q3, var3, two, map3, size }) => {
  const q = multiHeadScalar(q3.x, q3.heads);
  const v = multiHeadScalar(var3.x, var3.heads);
  const t = multiHeadScalarSeq(two.xs, two.queryIndex, q3.heads);
  const m = multiHead(map3.X, [map3.head1, map3.head2]);
  return {
    q3Heads: q.heads,
    q3Concat: q.concat,
    softmaxOne18: softmax([18]),
    softmaxOneNeg100: softmax([-100]),
    softmaxOne1000: softmax([1000]),
    var3Heads: v.heads,
    var3Concat: v.concat,
    twoHead1: t.heads[0],
    twoHead2: t.heads[1],
    twoConcat: t.concat,
    mapHead1Weights: m.heads[0].weights,
    mapHead2Weights: m.heads[1].weights,
    dk: size.dModel / size.h,
    paramsAll: 4 * size.dModel * size.dModel,
    paramsPerMatrix: size.h * size.dModel * (size.dModel / size.h),
  };
};

export const c424 = ({ q2, d6, d8, learned }) => {
  const pairs = (n) => Array.from({ length: n }, (_, i) => i);
  return {
    q2Angles: [0, 1].map((i) => q2.pos * peOmega(i, q2.d)),
    q2Pe: positionalEncoding(q2.pos, q2.d),
    pos1Pe: positionalEncoding(1, q2.d),
    pos0Pe: positionalEncoding(0, q2.d),
    pos3Pe: positionalEncoding(3, q2.d),
    q2Wavelengths: [0, 1].map((i) => peWavelength(i, q2.d)),
    q2Shifted: peShift(positionalEncoding(2, q2.d), 1),
    sinDeg2: sinDeg(2),
    d6Divisors: pairs(3).map((i) => 1 / peOmega(i, d6.d)),
    d6Angles: pairs(3).map((i) => d6.pos * peOmega(i, d6.d)),
    d6Pe: positionalEncoding(d6.pos, d6.d),
    d8Divisors: pairs(4).map((i) => 1 / peOmega(i, d8.d)),
    d8Angles: pairs(4).map((i) => d8.pos * peOmega(i, d8.d)),
    d8Pe: positionalEncoding(d8.pos, d8.d),
    learnedParams: learnedPeParams(learned.maxLen, learned.d),
  };
};

const partialFill = (rows) => rows.map((r) => r.map((x) => x ?? 1 - r.reduce((t, y) => t + (y ?? 0), 0)));

export const c425 = ({ map, partial }) => {
  const a = attention(map.Q, map.K, map.V);
  const filled = partialFill(partial.rows);
  return {
    row3Scores: a.scores[2],
    row3Scaled: a.scaled[2],
    row3Weights: a.weights[2],
    mapWeights: a.weights,
    mapRowSums: rowSums(a.weights),
    mapColSums: [0, 1, 2].map((j) => col(a.weights, j).reduce((t, x) => t + x, 0)),
    mapTotal: a.weights.flat().reduce((t, x) => t + x, 0),
    missingA: 1 - partial.rows[1][0] - partial.rows[1][1],
    missingB: 1 - partial.rows[2][0] - partial.rows[2][2],
    partialFilled: filled,
    partialColSums: [0, 1, 2].map((j) => col(filled, j).reduce((t, x) => t + x, 0)),
  };
};

export const c431 = ({ row, causal3 }) => {
  const free = scoresToWeights(row.scores, row.dk);
  const masked = scoresToWeights(row.scores, row.dk, { mask: row.padMask });
  const cm = scoresToWeights(causal3.S, causal3.dk, { mask: causalMask(3) });
  return {
    rowScaled: free.scaled,
    rowFree: free.weights,
    rowMasked: masked.weights,
    rowZeroAfter: [free.weights[0][0], free.weights[0][1], 0],
    rowZeroAfterSum: free.weights[0][0] + free.weights[0][1],
    rowRenormalised: softmax(free.scaled[0].slice(0, 2)),
    causalScaled: cm.scaled,
    causalWeights: cm.weights,
    causalRow2Scaled: causal3.S[1].map((x) => x / Math.SQRT2),
    fullyMasked: softmax([-Infinity, -Infinity]),
  };
};

export const c432 = ({ tri, edit, alice, count }) => {
  const m = (g, o = {}) => attention(g.Q, g.K, g.V, { mask: causalMask(g.Q.length), ...o });
  return {
    triScores: attention(tri.Q, tri.K, tri.V).scores,
    triScaled: m(tri).scaled,
    triWeights: m(tri).weights,
    triOutput: m(tri).output,
    triOutputHand: m(tri, { roundDigits: 4 }).output,
    triFreeOutput: attention(tri.Q, tri.K, tri.V).output,
    editedCausalOutput: m(edit).output,
    editedFreeOutput: attention(edit.Q, edit.K, edit.V).output,
    pairs4: visiblePairs(4, "causal"),
    pairs4Full: visiblePairs(4, "full"),
    pairs5: visiblePairs(count.n, "causal"),
    blocked5: count.n * count.n - visiblePairs(count.n, "causal"),
    cacheStep4: kvCache(count.cache, count.dk),
    aliceMasked: m(alice),
    aliceFree: attention(alice.Q, alice.K, alice.V),
  };
};

export const c433 = ({ chat, dort, shape }) => {
  const a = (q, o) => attention(q, chat.K, chat.V, o);
  return {
    chatScores: a(chat.Q).scores,
    chatScaled: a(chat.Q).scaled,
    chatWeights: a(chat.Q).weights,
    chatContext: a(chat.Q).output,
    chatContext3dp: a(chat.Q, { roundDigits: 3 }).output,
    dortScores: a(dort.Q).scores,
    dortScaled: a(dort.Q).scaled,
    dortWeights: a(dort.Q).weights,
    dortContext: a(dort.Q).output,
    dortContextHand: a(dort.Q, { roundDigits: 4 }).output,
    weightCount: shape.nq * shape.nk,
  };
};

export const c441 = ({ ln, ffnEx, size, toy }) => {
  const sum = ln.x.map((v, i) => v + ln.sub[i]);
  const f = ffn(ffnEx.x, ffnEx.W1, ffnEx.b1, ffnEx.W2, ffnEx.b2);
  const enc = encoderLayer(toy.X, toy.enc);
  return {
    lnSum: sum,
    lnMean: mean(sum),
    lnVariance: variance(sum),
    lnOut: layerNorm(sum),
    ffnHidden: f.hidden,
    ffnOut: f.output,
    dk: size.dModel / size.h,
    attnParams: 4 * size.dModel * size.dModel,
    ffnParams: 2 * size.dModel * size.dFf,
    encLayerParams: 4 * size.dModel * size.dModel + 2 * size.dModel * size.dFf,
    decLayerParams: 8 * size.dModel * size.dModel + 2 * size.dModel * size.dFf,
    toyEncoder: enc,
    toyEncoderOut: enc.output,
    toyDecoder: decoderLayer(toy.Y, enc.output, toy.dec),
  };
};

export const c442 = ({ pairs }) => ({
  fullPairs: visiblePairs(pairs.n, "full"),
  causalPairs: visiblePairs(pairs.n, "causal"),
  blockedPairs: pairs.n * pairs.n - visiblePairs(pairs.n, "causal"),
  crossPairs: pairs.nSrc * pairs.nTgt,
  allPairs: visiblePairs(pairs.nSrc, "full") + visiblePairs(pairs.nTgt, "causal") + pairs.nSrc * pairs.nTgt,
  fullGrid: visibilityGrid(pairs.n, "full"),
  causalGrid: visibilityGrid(pairs.n, "causal"),
});

export const c443 = ({ cost, mem, small }) => {
  const big = attentionCost(mem.n, mem);
  const sm = attentionCost(small.n, small);
  return {
    attnShort: cost.nShort * cost.nShort * cost.d,
    recShort: cost.nShort * cost.d * cost.d,
    attnLong: cost.nLong * cost.nLong * cost.d,
    recLong: cost.nLong * cost.d * cost.d,
    ratioLong: (cost.nLong * cost.nLong * cost.d) / (cost.nLong * cost.d * cost.d),
    scoreBytesBig: big.scoreMatrixBytes,
    scoreGiBBig: big.scoreMatrixBytes / 2 ** 30,
    kvBytesBig: big.kvCacheBytes,
    kvGiBBig: big.kvCacheBytes / 2 ** 30,
    scoreBytesSmall: sm.scoreMatrixBytes,
    scoreMiBSmall: sm.scoreMatrixBytes / 2 ** 20,
    scoreBytesDoubled: attentionCost(2 * small.n, small).scoreMatrixBytes,
    scoreMiBDoubled: attentionCost(2 * small.n, small).scoreMatrixBytes / 2 ** 20,
  };
};
