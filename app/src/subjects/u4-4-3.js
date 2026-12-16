// 4.4.3 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, counts of 10000 or more with thousands separators under values.c. Counts come from c443 and attentionCost.
import { attentionCost } from "../../../js/core/attention.js";
import { fullLayerCost, kvCacheBytes, windowPairs, windowRows } from "../../../js/core/efficient.js";
import { c443 } from "../../../js/units/u4/calc.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// p.invShort: the ratio to 2 dp, as the Intuition verdict prints it (5.12, not 5.1200).
// Compute-question input: not the worked example (n = 100 and 4096, d = 512). Here n is above d.
const ALT = { n: 96, d: 64 };

export function bind(subject) {
  const ex = subject.data.examples;
  const c = c443(ex);
  const { cost, mem } = ex;
  const bigDoubled = attentionCost(2 * mem.n, mem);

  // Efficient attention: a full layer at the worked and exam sizes, the sliding window, and the key-value cache by number of sets.
  const { win, gqa, layerEx, kvEx } = ex;
  const fl = (n, d) => fullLayerCost(n, d);
  const short = fl(cost.nShort, cost.d);
  const long = fl(cost.nLong, cost.d);
  const lay = fl(layerEx.n, layerEx.d);
  const pct = (share) => Math.round(share * 1000) / 10; // one decimal place, e.g. 16.3
  const headDim = mem.dModel / mem.heads;
  const kvBytes = gqa.groups.map((g) => kvCacheBytes({ layers: mem.layers, n: mem.n, kvHeads: g, headDim, bytes: mem.bytes }));
  const kvExBytes = kvEx.groups.map((g) => kvCacheBytes({ layers: kvEx.layers, n: kvEx.n, kvHeads: g, headDim: kvEx.headDim, bytes: kvEx.bytes }));
  const winRowsV = windowRows(win.n, win.w);

  // Compute question: operations n*n*d against n*d*d for the alternative input.
  const altAttn = ALT.n * ALT.n * ALT.d;
  const altRec = ALT.n * ALT.d * ALT.d;
  const alt = {
    attn: altAttn,
    rec: altRec,
    ratio: altAttn / altRec,
    inverse: altRec / altAttn, // ratio turned upside down
    squared: (altAttn / altRec) ** 2, // both sides squared
    steps: ALT.n, // sequential-step ratio n / 1, not an operation count
  };

  const raw = {
    d: cost.d,
    nShort: cost.nShort,
    nLong: cost.nLong,
    pathShort: cost.nShort - 1, // gaps between the first and last of nShort tokens
    pairsShort: cost.nShort * cost.nShort,
    attnShort: c.attnShort,
    recShort: c.recShort,
    attnLong: c.attnLong,
    recLong: c.recLong,
    ratioLong: c.ratioLong,
    invShort: c.recShort / c.attnShort, // recurrence over attention at nShort
    // Exam checker key (exam 1, part 2): attention first, then recurrence.
    costShort: [c.attnShort, c.recShort],
    memN: mem.n,
    memHeads: mem.heads,
    memLayers: mem.layers,
    memDModel: mem.dModel,
    memBytes: mem.bytes,
    scoreBytesBig: c.scoreBytesBig,
    scoreGiBBig: c.scoreGiBBig,
    scoreBytesBigDoubled: bigDoubled.scoreMatrixBytes,
    scoreGiBBigDoubled: bigDoubled.scoreMatrixBytes / 2 ** 30,
    kvBytesBig: c.kvBytesBig,
    kvGiBBig: c.kvGiBBig,
    // Exam 2 (n = small.n): score tables, then the same with n doubled.
    scoreBytesSmall: c.scoreBytesSmall,
    scoreMiBSmall: c.scoreMiBSmall,
    scoreBytesDoubled: c.scoreBytesDoubled,
    scoreMiBDoubled: c.scoreMiBDoubled,
    doubleFactor: c.scoreBytesDoubled / c.scoreBytesSmall,
    alt,
    // Full layer: both terms, the total and the attention share (n over n plus d).
    fullShort: short.total,
    fullLong: long.total,
    shareShort: short.attentionShare,
    shareLong: long.attentionShare,
    pctShort: pct(short.attentionShare),
    pctLong: pct(long.attentionShare),
    // Sliding window on win.n tokens, with the full causal and full counts for comparison; winKey is the exam checker key.
    winN: win.n,
    winW: win.w,
    winTableW: win.tableW,
    winRows: winRowsV,
    winPairs: windowPairs(win.n, win.w),
    winCausal: windowPairs(win.n, win.n),
    winFull: win.n * win.n,
    winKey: [windowPairs(win.n, win.w), windowPairs(win.n, win.n)],
    // Key-value cache with 32, 8 and 1 key-value sets (full multi-head, grouped-query, multi-query).
    kvGroups: gqa.groups,
    kvHeadDim: headDim,
    kvBytes,
    kvMiB: kvBytes.map((b) => b / 2 ** 20),
    // Exam: a full layer at n = layerEx.n, then the cache of a small model by number of sets.
    layerN: layerEx.n,
    layerD: layerEx.d,
    layerSum: layerEx.n + layerEx.d,
    layerAttn: lay.attention,
    layerDense: lay.dense,
    layerTotal: lay.total,
    layerShare: lay.attentionShare,
    layerKey: [lay.attention, lay.dense, lay.total, lay.attentionShare],
    kvLayers: kvEx.layers,
    kvN: kvEx.n,
    kvDk: kvEx.headDim,
    kvB: kvEx.bytes,
    kvG: kvEx.groups,
    kvExBytes,
  };

  // Right value plus three common mistakes, ordered like the text's options and why (ascending here); each key keeps its own why.
  const keyed = {
    inverse: alt.inverse,
    ratio: alt.ratio,
    squared: alt.squared,
    steps: alt.steps,
  };
  const optionKeys = Object.keys(keyed);
  const options = Object.values(keyed);

  // Thousands separators for counts of 10000 or more, same style as the exam answers.
  const big = {
    pairsShort: raw.pairsShort,
    attnShort: raw.attnShort,
    recShort: raw.recShort,
    attnLong: raw.attnLong,
    recLong: raw.recLong,
    scoreBytesBig: raw.scoreBytesBig,
    scoreBytesBigDoubled: raw.scoreBytesBigDoubled,
    kvBytesBig: raw.kvBytesBig,
    scoreBytesSmall: raw.scoreBytesSmall,
    scoreBytesDoubled: raw.scoreBytesDoubled,
    altAttn: alt.attn,
    altRec: alt.rec,
  };
  const grp = (v) => (Array.isArray(v) ? v.map(grp) : v.toLocaleString("en-US"));
  const cNs = Object.fromEntries(Object.entries({ ...big, fullShort: raw.fullShort, fullLong: raw.fullLong, kvBytes: raw.kvBytes, kvMiB: raw.kvMiB, layerAttn: raw.layerAttn, layerDense: raw.layerDense, layerTotal: raw.layerTotal, kvExBytes }).map(([k, v]) => [k, grp(v)]));

  return { values: { ...raw, f: fmtTree(raw), c: cNs, p: { invShort: String(Number(raw.invShort.toFixed(2))) } }, compute: { input: { ...ALT }, options, optionKeys, labels: { n: "tokens", d: "width" } } };
}
