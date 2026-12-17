// 4.4.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, thousands-separated big counts under values.c. Every number comes from js/core.
import { layerNorm, matmul, mean, variance } from "../../../js/core/attention.js";
import { batchNormColumns, crossEntropy, layerNormRows, scaleEmbedding, smoothLabels, tiedSaving, warmupLr } from "../../../js/core/training.js";
import { c441 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> strings, same shape. fill() prints numbers raw, so display needs this. Integers print plain.
const add = (a, b) => a.map((v, i) => v + b[i]);

// Compute-question input: not the worked example. Add gives z = [1,3,5,7], mean 4, variance 5.
const ALT = { x: [1, 0, 4, 2], sub: [0, 3, 1, 5] };
const ALT_AT = 2; // the question asks for the third number

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c441(ex);
  const { ln, ffnEx, size, toy } = ex;
  const { W1, b1, W2, b2 } = ex.ffnEx;

  // Worked Add & Norm: sum, gaps from the mean, squared gaps.
  const std = Math.sqrt(c.lnVariance);
  const dev = c.lnSum.map((z) => z - c.lnMean);

  // Worked feed-forward on one token: x W1, + b1, ReLU (core), h W2.
  const xW1 = matmul(ffnEx.x, W1)[0];
  const hW2 = matmul(c.ffnHidden, W2)[0];

  // One source token (row 0 of the toy run) followed through the encoder layer; every row below is read from the core run.
  const enc = c.toyEncoder;
  const x0 = toy.X[0];
  const attn = enc.mh.output[0];
  const sum1 = add(x0, attn);
  const an1 = enc.an1[0];
  const sum2 = add(an1, enc.ffn.output[0]);
  const pre = matmul([an1], toy.enc.W1)[0].map((v, j) => v + toy.enc.b1[j]);
  const pass = {
    x: x0,
    w1: enc.mh.heads[0].weights[0],
    w2: enc.mh.heads[1].weights[0],
    attn,
    sum1,
    mean1: mean(sum1),
    var1: variance(sum1),
    an1,
    pre,
    hidden: enc.ffn.hidden[0],
    ffn: enc.ffn.output[0],
    sum2,
    mean2: mean(sum2),
    var2: variance(sum2),
    out: enc.output[0],
    // See-it: each head's output row, the joined row, head sizes, and how many of the widened numbers ReLU set to zero.
    h1out: enc.mh.heads[0].output[0],
    h2out: enc.mh.heads[1].output[0],
    concat: enc.mh.concat[0],
    nHeads: enc.mh.heads.length,
    headDim: enc.mh.heads[0].output[0].length,
    zeroed: enc.ffn.hidden[0].filter((v) => v === 0).length,
  };

  // One target token (the first row of the toy target) followed through the decoder layer: the causal mask hides the tokens after it.
  const dec = c.toyDecoder;
  const r = 0;
  const ysum1 = add(toy.Y[r], dec.msa.output[r]);
  const ysum2 = add(dec.an1[r], dec.cross.output[r]);
  const ysum3 = add(dec.an2[r], dec.ffn.output[r]);
  const dpre = matmul([dec.an2[r]], toy.dec.W1)[0].map((v, j) => v + toy.dec.b1[j]);
  const decPass = {
    y: toy.Y[r],
    w1: dec.msa.heads[0].weights[r],
    w2: dec.msa.heads[1].weights[r],
    msa: dec.msa.output[r],
    sum1: ysum1,
    mean1: mean(ysum1),
    var1: variance(ysum1),
    an1: dec.an1[r],
    xw1: dec.cross.heads[0].weights[r],
    xw2: dec.cross.heads[1].weights[r],
    xa: dec.cross.output[r],
    sum2: ysum2,
    mean2: mean(ysum2),
    var2: variance(ysum2),
    an2: dec.an2[r],
    pre: dpre,
    hidden: dec.ffn.hidden[r],
    zeroed: dec.ffn.hidden[r].filter((v) => v === 0).length,
    ffn: dec.ffn.output[r],
    sum3: ysum3,
    mean3: mean(ysum3),
    var3: variance(ysum3),
    out: dec.output[r],
    memory: enc.output,
  };

  // Compute question: third number after Add & Norm, plus the three common slips.
  const z = add(ALT.x, ALT.sub);
  const zMean = mean(z);
  const zVar = variance(z);
  const alt = {
    z,
    mean: zMean,
    variance: zVar,
    std: Math.sqrt(zVar),
    out: layerNorm(z)[ALT_AT],
    noRes: layerNorm(ALT.sub)[ALT_AT], // normalised the sub-layer output alone: no Add
    byVar: (z[ALT_AT] - zMean) / zVar, // divided by the variance, not its square root
    meanOnly: z[ALT_AT] - zMean, // stopped after subtracting the mean
  };

  // Layer norm against batch norm on one small batch: rows are tokens, columns are features.
  const { batch, train: t } = ex;
  const lnBatch = layerNormRows(batch);
  const bnBatch = batchNormColumns(batch);
  const col0 = batch.map((r) => r[0]);

  // Warm-up: the falling curve, the rising line and their minimum, before the width factor (core warmupLr gives the product).
  const lrFactor = t.dModel ** -0.5;
  const lrFall = t.steps.map((st) => st ** -0.5);
  const lrRise = t.steps.map((st) => st * t.warmup ** -1.5);
  const lsTarget = smoothLabels(t.right, t.vocab, t.epsLs);

  const raw = {
    lnX: ln.x,
    lnSub: ln.sub,
    lnSum: c.lnSum,
    lnMean: c.lnMean,
    lnVariance: c.lnVariance,
    lnStd: std,
    lnDev: dev,
    lnDevSq: dev.map((d) => d * d),
    lnOut: c.lnOut,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    lnSumStats: [...c.lnSum, c.lnMean, c.lnVariance],
    ffnX: ffnEx.x[0],
    ffnXW1: xW1,
    ffnPre: xW1.map((v, j) => v + b1[j]),
    ffnHidden: c.ffnHidden[0],
    ffnHW2: hW2,
    ffnB2: b2,
    ffnOut: c.ffnOut[0],
    dModel: size.dModel,
    h: size.h,
    dFf: size.dFf,
    dk: c.dk,
    attnParams: c.attnParams,
    ffnParams: c.ffnParams,
    encLayerParams: c.encLayerParams,
    decLayerParams: c.decLayerParams,
    dkAttn: [c.dk, c.attnParams],
    ffnLayer: [c.ffnParams, c.encLayerParams],
    // See-it: source tokens in the toy run, width of a token row, width after the feed-forward widen.
    toyN: toy.X.length,
    toyD: x0.length,
    toyHidden: enc.ffn.hidden[0].length,
    pass,
    // See-it decoder layer: target tokens in the toy run, which one is followed (1-based), and its rows.
    toyM: toy.Y.length,
    decAt: r + 1,
    hiddenAhead: toy.Y.length - 1 - r,
    decPass,
    alt,
    // Layer norm against batch norm.
    batch,
    lnbN: batch.length,
    lnbD: batch[0].length,
    lnBatch,
    bnBatch,
    lnRow0: lnBatch[0],
    bnCol0: bnBatch.map((r) => r[0]),
    lnbMean0: mean(batch[0]),
    lnbVar0: variance(batch[0]),
    bnMean0: mean(col0),
    bnVar0: variance(col0),
    // Exam checker key: layer-normalised first token (3 numbers), then batch-normalised first feature (2 numbers).
    lnBnPair: [...lnBatch[0], ...bnBatch.map((r) => r[0])],
    // Warm-up schedule: toy width and warm-up, three steps for the exam, five for the figure's table.
    trDModel: t.dModel,
    trWarm: t.warmup,
    lrSteps: t.steps,
    lrFactor,
    lrFall,
    lrRise,
    lrMin: lrFall.map((v, i) => Math.min(v, lrRise[i])),
    lrAt: t.steps.map((st) => warmupLr(st, t.dModel, t.warmup)),
    lrCurveSteps: t.curve,
    lrCurve: t.curve.map((st) => warmupLr(st, t.dModel, t.warmup)),
    baseWarm: t.baseWarm,
    // Dropout and label smoothing.
    pDrop: t.pDrop,
    epsLs: t.epsLs,
    lsVocab: t.vocab,
    lsTarget,
    lsSum: lsTarget.reduce((a, b) => a + b, 0),
    lsModel: t.modelProbs,
    ceHard: crossEntropy(smoothLabels(t.right, t.vocab, 0), t.modelProbs),
    ceSmooth: crossEntropy(lsTarget, t.modelProbs),
    // Embedding scale and weight tying.
    sqrtD: Math.sqrt(t.dModel),
    embed: t.embed,
    embedScaled: scaleEmbedding(t.embed, t.dModel),
    bigVocab: t.bigVocab,
    bigD: t.bigD,
    tiedSaved: tiedSaving(t.bigVocab, t.bigD),
  };

  // Right value plus three common slips, ordered like the text's options and why (ascending here); each key keeps its own why.
  // Ascending order here is [noRes, byVar, out, meanOnly]: the text's why entries follow it.
  const keyed = {
    noRes: alt.noRes,
    byVar: alt.byVar,
    out: alt.out,
    meanOnly: alt.meanOnly,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  const big = Object.fromEntries(
    ["attnParams", "ffnParams", "encLayerParams", "decLayerParams", "bigVocab", "tiedSaved"].map((k) => [k, raw[k].toLocaleString("en-US")]),
  );

  // Givens of the Work it out question as text: entries as given, so -1 and 0.5 stay as written.
  const vec = (v) => `[${v.join(", ")}]`;
  const m = {
    ln: { x: vec(ln.x), sub: vec(ln.sub) },
    batch: { r0: vec(batch[0]), r1: vec(batch[1]) },
    emb: vec(fmtTree(t.embed)),
    ffn: { x: vec(ffnEx.x[0]), W1: `[${W1.map(vec).join(", ")}]`, b1: vec(b1), W2: `[${W2.map(vec).join(", ")}]`, b2: vec(b2) },
  };

  return { values: { ...raw, f: fmtTree(raw), c: big, m }, compute: { input: { x: ALT.x, sub: ALT.sub }, options, optionKeys, labels: { x: "token", sub: "sub-layer output" } } };
}
