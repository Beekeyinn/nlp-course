// 5.1.1 binding (takes the loaded text subject, so the text stays out of the entry chunk): raw numbers at top level, 4-dp strings under values.f, thousands strings under values.c, display strings under values.s. Every number comes from js/core.
import { headParams, nll, sgdStep } from "../../../js/core/foundation.js";
import { LM_CORPUS, lmTokens, loraSummary, maskDemo, modelParams, trainBigram } from "../../../js/core/lm.js";
import { fmtTree } from "./fmt-tree.js";

// Compute input: not the worked example (BERT-base).
const ALT = { layers: 6, dModel: 512, dff: 2048, vocab: 30000 };

const pct = (part, whole) => (100 * part) / whole;
// Hand policy: p to 4 dp first, loss = -ln of the printed p (same as 5.2.2), so a calculator reproduces the page.
const r4 = (x) => Number(x.toFixed(4));
// Integer fields as strings: 10,000 and up get thousands separators, smaller ones stay bare.
const commas = (o) =>
  Object.fromEntries(
    Object.entries(o)
      .filter(([, v]) => Number.isInteger(v))
      .map(([k, v]) => [k, v >= 10000 ? v.toLocaleString("en-US") : String(v)]),
  );

export function bind(subject) {
  const { model, examples: ex, facts } = subject.data;
  const { layers, dModel, dff, vocab } = model;
  const bert = modelParams(model);
  const attnAll = layers * bert.attn;
  const ffAll = layers * bert.ff;

  // Toy bigram pass (a count table, not BERT): ids from its word list, probability of the hidden word from both neighbours.
  const lmModel = trainBigram(LM_CORPUS);
  const idsOf = (words) =>
    words.map((w) => {
      const id = lmModel.vocab.indexOf(w);
      if (id < 0) throw new Error(`u5-1-1: "${w}" is not in the toy word list`);
      return id;
    });
  const words = lmTokens(ex.sentence);
  const hidden = ex.hidden;
  const demo = maskDemo(lmModel, words, hidden);
  const ids = idsOf(words);
  const fineWords = lmTokens(ex.labelled.text);
  const fineIds = idsOf(fineWords);

  // One gradient step on one weight. Tiny values: kept raw, left out of values.f (4 dp would print 0.0000), shown through values.s.
  const lr = facts.fineTuneLr.value;
  const after = sgdStep(ex.step.weight, ex.step.gradient, lr);
  const step = { weight: ex.step.weight, gradient: ex.step.gradient, lr, after, change: ex.step.weight - after };

  const classes = ex.labelled.classes.length;
  const headN = headParams(dModel, classes);

  // LoRA on a large matrix; same case as 5.1.4.
  const sum = loraSummary(ex.lora);
  const lo = { ...ex.lora, perMatrix: sum.perMatrix, frozen: sum.frozen, total: sum.total, adapted: sum.adapted, totalPct: pct(sum.total, sum.adapted) };

  // Compute question: encoder size for ALT, and the three common slips.
  const a = modelParams({ kind: "encoder", ...ALT });
  const alt = {
    ...a,
    threeAttn: ALT.layers * (3 * ALT.dModel * ALT.dModel + 2 * ALT.dModel * ALT.dff) + a.emb, // three attention matrices
    threeFf: ALT.layers * (4 * ALT.dModel * ALT.dModel + 3 * ALT.dModel * ALT.dff) + a.emb, // three feed-forward matrices
  };

  const raw = {
    layers,
    dModel,
    dff,
    vocab,
    attn: bert.attn,
    ff: bert.ff,
    perLayer: bert.perLayer,
    body: bert.body,
    emb: bert.emb,
    total: bert.total,
    attnAll,
    ffAll,
    shares: { attn: pct(attnAll, bert.total), ff: pct(ffAll, bert.total), emb: pct(bert.emb, bert.total) },
    published: facts.bertBasePublished.value, // printed beside the count, never joined to it
    classes,
    headN,
    headPct: pct(headN, bert.total),
    pctChange: pct(step.change, step.weight),
    lo,
    alt,
    // Toy pass: see-it sizes and ids.
    nTok: words.length,
    hiddenNo: hidden + 1,
    hiddenId: ids[hidden],
    fineN: fineWords.length,
    pHidden: r4(demo.pMLM),
    lossHidden: nll(r4(demo.pMLM)),
  };

  // values.s = display strings, documented here once: sentence and id lists, step numbers at 6 decimals, learning rate as "0.00002" (5 decimals, no e-notation), published size as "110 million", shares at 2 decimals.
  const s = {
    sentence: words.join(" "),
    masked: words.map((w, i) => (i === hidden ? "[MASK]" : w)).join(" "),
    maskedIds: ids.map((id, i) => (i === hidden ? "mask" : String(id))).join(" "),
    hidden: words[hidden],
    fineText: fineWords.join(" "),
    fineIds: fineIds.join(" "),
    fineLabel: ex.labelled.classes[ex.labelled.label],
    w: step.weight.toFixed(6),
    grad: String(step.gradient),
    lr: step.lr.toFixed(5), // plain decimal, never e-notation (site rule)
    wNew: step.after.toFixed(6),
    wChange: step.change.toFixed(6),
    wShare: (step.change / step.weight).toFixed(6), // change as a share of the weight, plain decimal
    bertPub: `${facts.bertBasePublished.value / 1e6} million`,
    pAttn: raw.shares.attn.toFixed(2),
    pFf: raw.shares.ff.toFixed(2),
    pEmb: raw.shares.emb.toFixed(2),
  };

  // c.alt: compute-question counts, plain whole numbers (no separators): why must print the option token as is (R69). Other c.* keep separators.
  const c = {
    ...commas({ attn: raw.attn, ff: raw.ff, perLayer: raw.perLayer, body: raw.body, emb: raw.emb, total: raw.total, vocab }),
    lo: commas(lo),
    alt: { ...alt, vocab: ALT.vocab },
  };

  // Raw token lists for the See figure (labels and ids, not displayed numbers).
  const see = { words, ids, fineWords, fineIds };

  // Ascending, like the text's options and why: no embeddings, three attention matrices, right, three feed-forward matrices.
  const options = [alt.body, alt.threeAttn, alt.total, alt.threeFf];

  return {
    values: { ...raw, step, see, facts, s, f: fmtTree(raw), c },
    compute: { input: { ...ALT }, options, labels: { layers: "layers", dModel: "model width", dff: "feed-forward width", vocab: "vocabulary size" } },
  };
}
