// 4.2.3 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f. Every number comes from js/core.
import { dot, multiHead, multiHeadScalarSeq } from "../../../js/core/attention.js";
import { c423 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Compute-question input: two tokens, second is the query; not the worked example.
const ALT = { x1: 2, x2: 1, wq: 2, wk: 1, wv: 3 };
const ALT_QUERY = 1;

// "[[1, 0], [0, 1]]": matrices as text, since fill() prints only strings and finite numbers.
const mat = (M) => `[${M.map((r) => `[${r.join(", ")}]`).join(", ")}]`;

// One query row of a multi-head run with W_O, flattened (one number per head) for text and checkers.
function woView(g) {
  const run = multiHead(g.X, g.heads, { Wo: g.Wo });
  const qi = g.queryIndex;
  const heads = run.heads.map((p) => ({
    q: p.Q[qi][0],
    k: p.K.map((r) => r[0]),
    v: p.V.map((r) => r[0]),
    scores: p.scores[qi],
    weights: p.weights[qi],
    output: p.output[qi][0],
  }));
  return { X: g.X, Wo: g.Wo, h: g.heads.length, queryNumber: qi + 1, heads, concat: run.concat[qi], out: run.output[qi] };
}

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c423(ex);
  const { q3, size } = ex;
  const [h1, h2] = c.q3Heads;
  const [t1, t2] = [c.twoHead1, c.twoHead2];

  const alt = multiHeadScalarSeq([ALT.x1, ALT.x2], ALT_QUERY, [{ wq: ALT.wq, wk: ALT.wk, wv: ALT.wv }]).heads[0];
  const altSwapped = dot([...alt.weights].reverse(), alt.v); // weights given to the wrong keys
  const altOwn = alt.v[ALT_QUERY]; // single-token answer applied to two tokens
  const altHard = alt.v[alt.scores.indexOf(Math.max(...alt.scores))]; // all weight on the best key

  const { wo: woIn, wone: woneIn } = ex;
  const wo = woView(woIn);
  const wone = woView(woneIn);
  // Matrix text for prose and exam asks.
  const m = { woX: mat(woIn.X), woWo: mat(woIn.Wo), woneX: `[${woneIn.X[0].join(", ")}]`, woneWo: mat(woneIn.Wo), woHead0K: `[${wo.heads[0].k.join(", ")}]` };
  for (const [tag, g] of [["wo", woIn], ["wone", woneIn]]) {
    g.heads.forEach((hd, i) => Object.assign(m, { [`${tag}Head${i}Wq`]: mat(hd.Wq), [`${tag}Head${i}Wk`]: mat(hd.Wk), [`${tag}Head${i}Wv`]: mat(hd.Wv) }));
  }

  const raw = {
    x: q3.x,
    heads: q3.heads,
    q3Heads: c.q3Heads,
    head1: h1.output,
    head2: h2.output,
    concat: c.q3Concat,
    sumHeads: c.q3Concat.reduce((t, x) => t + x, 0),
    maxHeads: Math.max(...c.q3Concat),
    // Exam checker keys: one flat answer per part, in the order the part asks.
    q3PerHead: c.q3Heads.map((h) => [h.q, h.k, h.v, h.score]),
    var3Heads: c.var3Heads,
    var3PerHead: c.var3Heads.map((h) => [h.q, h.k, h.v, h.score]),
    var3Concat: c.var3Concat,
    twoXs: ex.two.xs,
    twoHead1: t1,
    twoHead2: t2,
    twoConcat: c.twoConcat,
    twoHead1Qkv: [t1.q, ...t1.k, ...t1.v],
    twoHead1Scores: [t1.scores, t1.weights],
    twoOutputs: [t1.output, t2.output],
    mapHead1Row: c.mapHead1Weights[0],
    mapHead2Row: c.mapHead2Weights[0],
    dModel: size.dModel,
    h: size.h,
    dk: c.dk,
    paramsAll: c.paramsAll,
    paramsPerMatrix: c.paramsPerMatrix,
    paramsTimesH: c.paramsAll * size.h, // every head with a full-size set
    threeMatrices: 3 * c.paramsPerMatrix, // W_O left out
    wo,
    woInput: woIn, // raw matrices, for the W_O mixing panel
    wone,
    woHead1Scores: [wo.heads[0].scores, wo.heads[0].weights],
    woOutputs: wo.heads.map((hd) => hd.output),
    woOut: wo.out,
    woneOutputs: wone.heads.map((hd) => hd.output),
    woneOut: wone.out,
    // Compute-question explanations.
    alt: { scores: alt.scores, weights: alt.weights, v: alt.v, out: alt.output },
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    altOwn: altOwn,
    altSwapped: altSwapped,
    right: alt.output,
    altHard: altHard,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  // Thousands separators for the big counts, same style as the exam answers.
  const c3 = Object.fromEntries(
    ["paramsAll", "paramsPerMatrix", "paramsTimesH", "threeMatrices"].map((k) => [k, raw[k].toLocaleString("en-US")]),
  );

  return { values: { ...raw, f: fmtTree(raw), c: c3, m }, compute: { input: { ...ALT }, options, optionKeys, labels: { x1: "first token", x2: "second token", wq: "query weight", wk: "key weight", wv: "value weight" } } };
}
