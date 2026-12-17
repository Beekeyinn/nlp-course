// 7.1.3 binding (takes loaded text subject, keeps text out of entry chunk): raw numbers top level,
// display strings under values.f (4 dp), values.n (trimmed) and values.m (text). Every number from js/core.
import { bleuOf, clippedPairs } from "../../../js/core/applications.js";
import { softmax } from "../../../js/core/attention.js";
import { evalTokens } from "../../../js/core/evaluation.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Trailing zeros trimmed: 1 and 0 print as typed, 0.75 as 0.75.
const plain = (x) => String(+x.toFixed(4));

// Headline score is BLEU-2; BLEU-4 and add-one are notes.
const HEAD = 2;

// Whole numbers plain, others 4 dp, list as text.
const text = (v) => {
  const num = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
  const go = (a) => (Array.isArray(a) ? `[${a.map(go).join(", ")}]` : num(a));
  return go(v);
};

const order = (o) => ({ n: o.n, clipped: o.clipped, total: o.total, p: o.p });
// Matched grams in candidate order, repeats kept up to the clip.
const matched = (o) => o.rows.flatMap((r) => Array(r.clip).fill(r.gram));

// Words of a sentence as typed; throws when the BLEU tokenizer would split or drop anything, so figure words match scored tokens.
function words(sentence) {
  const ws = sentence.trim().split(/\s+/);
  if (evalTokens(sentence).join(" ") !== ws.join(" ").toLowerCase()) throw new Error(`u7-1-3: "${sentence}" has punctuation the BLEU tokenizer would change`);
  return ws;
}

export function bind(subject) {
  const D = subject.data;
  const { candidate, reference } = D.bleu;
  const b2 = bleuOf(candidate, reference, { maxN: HEAD });
  const b4 = bleuOf(candidate, reference, { maxN: 4 });
  const b4s = bleuOf(candidate, reference, { maxN: 4, smooth: "add1" });
  const candWords = words(candidate);
  const refWords = words(reference);
  const [candTok, refTok] = [candWords, refWords].map((w) => w.map((x) => x.toLowerCase()));
  const [o1, o2] = b2.orders;

  // Cross-attention rows: softmax of the illustrative scores per target word.
  const A = D.attention;
  const weights = A.logits.map((row) => softmax(row));
  const attention = {
    nSource: A.source.length,
    nTarget: A.target.length,
    scores: A.logits,
    weights,
    rowSums: weights.map((w) => w.reduce((s, x) => s + x, 0)),
  };

  const bleu = {
    c: b2.c,
    r: b2.r,
    bp: b2.bp,
    o1: order(o1),
    o2: order(o2),
    geo: b2.geoMean,
    bleu2: b2.bleu,
    lg: 1 - b2.r / b2.c, // exponent inside the brevity penalty: 0 when c equals r
    o3: order(b4.orders[2]),
    o4: order(b4.orders[3]),
    p: b4.orders.map((o) => o.p),
    pAdd: b4s.orders.map((o) => o.pUsed), // add-one smoothed precisions; order 1 stays raw
    bleu4: b4.bleu,
    add1: b4s.bleu,
    pairs1: clippedPairs(candTok, refTok, 1),
    pairs2: clippedPairs(candTok, refTok, 2),
  };

  // Compute question: the alternative pair and the mistake behind each wrong option.
  const ALT = D.alt; // compute-question pair, from data
  const a2 = bleuOf(ALT.candidate, ALT.reference, { maxN: HEAD });
  const [a1, a2o] = a2.orders;
  const geo = Math.sqrt(a1.p * a2o.p);
  const mean = (a1.p + a2o.p) / 2;
  const keyed = { right: a2.bleu, noBp: geo, amBp: a2.bp * mean, am: mean };
  const alt = { c: a2.c, r: a2.r, bp: a2.bp, o1: order(a1), o2: order(a2o), bleu: a2.bleu, ...keyed };

  const raw = { bleu, attention, alt, tokens: { cand: candWords, ref: refWords, source: A.source, target: A.target } };

  const m = {
    candidate,
    reference,
    match1: matched(o1).join(", "),
    match2: matched(o2).join(", "),
    source: A.source.join(" "),
    target: A.target,
    scores: A.logits.map(text),
    weights: weights.map(text),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), m },
    compute: {
      input: { candidate: ALT.candidate, reference: ALT.reference },
      options: Object.values(keyed),
      optionKeys: Object.keys(keyed),
      labels: { candidate: "candidate translation", reference: "reference translation" },
    },
  };
}
