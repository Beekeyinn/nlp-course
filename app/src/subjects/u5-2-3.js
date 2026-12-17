// 5.2.3 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, thousands strings under values.c, display strings under values.s. Every number comes from js/core.
import { layerNorm, mean, variance } from "../../../js/core/attention.js";
import { spanCorrupt } from "../../../js/core/foundation.js";
import { MODEL_PRESETS, modelParams, rms, rmsNorm, rope, ropeScore } from "../../../js/core/lm.js";
import { fmtVec } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";
import { familyData } from "./u5-family.js";

// Compute input: not the worked example [3, 4].
const ALT = { x: [1, 7] };

// T5 decoder layer: self-attention plus cross-attention, two attention blocks. Bound so the calc line types no digit.
const DEC_ATTN_BLOCKS = 2;

const sq = (v) => v * v;
const sumSq = (v) => v.reduce((t, a) => t + sq(a), 0);
const thousands = (n) => n.toLocaleString("en-US");

export function bind(subject) {
  const { rmsExample: x, ropePair, ropePosition, examples: ex, facts } = subject.data;
  const llama = modelParams(MODEL_PRESETS.llama7b);
  const t5p = MODEL_PRESETS.t5;
  const t5 = modelParams(t5p);

  // Span corruption on the T5 paper's example. Hidden words per span, kept words, joined for display.
  const { tokens, spans } = ex.span;
  const corrupted = spanCorrupt(tokens, spans);
  const hidden = spans.map(([a, b]) => tokens.slice(a, b).join(" "));
  const kept = tokens.filter((_, i) => !spans.some(([a, b]) => i >= a && i < b));

  // Toy LLaMA pass over the shared sentence. famForward("llama") reads the last row; keep the last word last in data.examples.family.tokens.
  const fam = familyData("llama", ex.family.tokens);
  const last = fam.n - 1;

  // Guard: displayed T5 parts must add to the core total, else the calc line would not sum.
  if (t5p.layers * (t5.attn + t5.ff) + t5p.decLayers * (DEC_ATTN_BLOCKS * t5.attn + t5.ff) + t5.emb !== t5.total) {
    throw new Error("u5-2-3: T5 encoder, decoder and embedding parts do not sum to modelParams total");
  }

  // Worked RMSNorm and LayerNorm on x, core default eps.
  const rmsOut = rmsNorm(x);
  const lnOut = layerNorm(x);

  // Compute question: RMSNorm of ALT.x, second entry, and the three common slips.
  const ax = ALT.x;
  const altMeanSq = sumSq(ax) / ax.length;
  const altRms = rms(ax);
  const altL2 = Math.sqrt(sumSq(ax));
  const alt = {
    meanSq: altMeanSq,
    rms: altRms,
    l2: altL2,
    mean: mean(ax),
    std: Math.sqrt(variance(ax)),
    out: rmsNorm(ax)[1],
    noRoot: ax[1] / altMeanSq, // divided by the mean square, root forgotten
    byLength: ax[1] / altL2, // divided by the L2 length
    layerNorm: layerNorm(ax)[1], // centred first
  };

  // q, k: the turned vectors; hand: the score from those vectors cut to four decimals first (differs from the exact score in the last digit).
  const r4 = (v) => Number(v.toFixed(4));
  const rs = ex.rope.pairs.map(([m, n]) => {
    const q = rope(ex.rope.q, m);
    const k = rope(ex.rope.k, n);
    const [qr, kr] = [q.map(r4), k.map(r4)];
    return { m, n, gap: m - n, score: ropeScore(ex.rope.q, ex.rope.k, m, n), q, k, hand: qr.reduce((t, a, i) => t + a * kr[i], 0) };
  });

  const raw = {
    // RMSNorm and LayerNorm on the worked pair.
    rmsX: x,
    dimX: x.length,
    sq: x.map(sq),
    meanSq: sumSq(x) / x.length,
    rms: rms(x),
    rmsOut,
    meanX: mean(x),
    varX: variance(x),
    stdX: Math.sqrt(variance(x)),
    lnOut,
    // RoPE on the worked pair, then the gap property.
    ropePair,
    ropeTheta: 1 / 10000 ** (0 / ropePair.length), // first (here only) pair: angle = position / base^0 = position
    ropePos: ropePosition,
    ropePos2: ropePosition + 1,
    ropeOut: rope(ropePair, ropePosition),
    ropeOut2: rope(ropePair, ropePosition + 1),
    ropeQ: ex.rope.q,
    ropeK: ex.rope.k,
    rs,
    // LLaMA-7B count (modelParams ignores biases and norms).
    layers: MODEL_PRESETS.llama7b.layers,
    dModel: MODEL_PRESETS.llama7b.dModel,
    dff: MODEL_PRESETS.llama7b.dff,
    vocab: MODEL_PRESETS.llama7b.vocab,
    attnMats: llama.attn / MODEL_PRESETS.llama7b.dModel ** 2,
    ffMats: llama.ff / (MODEL_PRESETS.llama7b.dModel * MODEL_PRESETS.llama7b.dff),
    attn: llama.attn,
    ff: llama.ff,
    perLayer: llama.perLayer,
    body: llama.body,
    emb: llama.emb,
    head: llama.head,
    total: llama.total,
    ffTwo: 2 * MODEL_PRESETS.llama7b.dModel * MODEL_PRESETS.llama7b.dff, // plain two-matrix feed-forward, a common slip
    // Exam checker keys, in the order each part asks.
    llamaLayer: [llama.attn, llama.ff],
    llamaBody: llama.body,
    llamaTotals: [llama.emb + llama.head, llama.total],
    // T5 baseline count: encoder layers, decoder layers (self- plus cross-attention), embedding table.
    t5Layers: t5p.layers,
    t5DecLayers: t5p.decLayers,
    t5DModel: t5p.dModel,
    t5Dff: t5p.dff,
    t5FfMats: t5.ff / (t5p.dModel * t5p.dff), // plain two-matrix feed-forward
    t5Vocab: t5p.vocab,
    t5Attn: t5.attn,
    t5Ff: t5.ff,
    t5Enc: t5p.layers * (t5.attn + t5.ff),
    t5DecAttn: DEC_ATTN_BLOCKS,
    t5DecBody: t5p.decLayers * (DEC_ATTN_BLOCKS * t5.attn + t5.ff),
    t5Emb: t5.emb,
    t5Total: t5.total,
    // T5 span corruption example.
    spanN: tokens.length,
    spanInputLen: corrupted.input.length,
    spanTargetLen: corrupted.target.length,
    spanCount: spans.length,
    spanHidden: hidden,
    spanHiddenN: spans.reduce((t, [a, b]) => t + (b - a), 0),
    // LLaMA toy pass: sizes and the last row (the row the readout uses).
    famN: fam.n,
    famDk: fam.X[0].length,
    famWide: fam.ff[0].hidden.length,
    famV: fam.words.length,
    famLast: { pos: last, rms1: rms(fam.X[last]), rms2: rms(fam.res1[last]) },
    famBestProb: Math.max(...fam.probs),
    // Compute-question explanations.
    alt,
  };

  // values.s = display strings. Strings among the values (fam.words/tokens/best/kind, facts unit and cite) are labels, not numbers.
  const s = {
    spanFull: tokens.join(" "),
    spanInput: corrupted.input.join(" "),
    spanTarget: corrupted.target.join(" "),
    spanKept: kept.join(" "),
    spanWords: hidden.join(" "),
    famTokens: fam.tokens.join(" "),
    famBest: fam.best,
    famLastW: fmtVec(fam.att.weights[last]),
    famLastRes1: fmtVec(fam.res1[last]),
    famLastRes2: fmtVec(fam.res2[last]),
    // "220 million", "6.7 billion": published values written the way the sources write them.
    t5Pub: `${facts.t5BasePublished.value / 1e6} million`,
    llamaPub: `${facts.llama7bPublished.value / 1e9} billion`,
  };

  // Thousands separators for the big counts, same style as the exam answers.
  const c = Object.fromEntries(
    ["attn", "ff", "perLayer", "body", "emb", "head", "total", "ffTwo", "t5Attn", "t5Ff", "t5Enc", "t5DecBody", "t5Emb", "t5Total", "dff", "vocab", "t5Vocab"].map((k) => [k, thousands(raw[k])]),
  );

  // Ascending, like the text's options and why: no root, L2 length, LayerNorm, right.
  const options = [alt.noRoot, alt.byLength, alt.layerNorm, alt.out];

  return {
    values: { ...raw, fam, facts, f: fmtTree(raw), c, s },
    compute: { input: { x: [...ax] }, options, labels: { x: "vector" } },
  };
}
