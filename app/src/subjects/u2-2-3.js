// 2.2.3 binding: bind(subject) -> raw values, values.f 4-dp strings, values.s display words, compute data.
// Reads subject.data only; numbers come from js/core/ngram.js (buildModel, bigramRow/Prob, addK, unseenMass).
import { addK, bigramProb, bigramRow, buildModel, sentenceTokens, unseenMass } from "../../../js/core/ngram.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
const sum = (v) => v.reduce((a, b) => a + b, 0);

// k grid the Intuition slider walks; 21 rows precomputed here so the figure never re-derives the formula.
export const K_STEP = 0.05;
export const K_MAX = 1;

// Vocabulary size for the "big vocabulary" check question: stated, not drawn from the toy corpus.
const BIG_V = 5000;

// Compute-question input: not the worked-example counts, so the answer cannot be recalled.
const ALT = { counts: [5, 3, 1] };

export function bind(subject) {
  const { unigram, bigram: bg, ks } = subject.data;
  const model = buildModel(bg.sentences.map((s) => sentenceTokens(s, { boundary: bg.boundary })));
  const hist = bg.history;
  const vocab = model.vocab;
  const C = model.context.get(hist);
  const V = model.V;

  const byWord = (fn) => Object.fromEntries(vocab.map((w) => [w, fn(w)]));
  const rowAt = (k) => byWord((w) => bigramProb(model, hist, w, k));
  const [kNone, kSmall, kOne] = ks;

  const count = byWord((w) => model.bigram.get(`${hist} ${w}`) ?? 0);
  const plusOne = byWord((w) => count[w] + 1);
  const mle = rowAt(kNone);
  const lap = rowAt(kOne);
  const addk = rowAt(kSmall);
  const seen = vocab.filter((w) => count[w] > 0).length;
  const unseenPairs = V - seen;

  // Grid row i is k = i * K_STEP; toFixed keeps 0.15 and friends free of float drift.
  const gridK = Array.from({ length: Math.round(K_MAX / K_STEP) + 1 }, (_, i) => Number((i * K_STEP).toFixed(2)));

  // Unigram worked example: counts, total, V, plus the two common slips for the check question.
  const uniTotal = sum(unigram.counts);
  const uniV = unigram.counts.length;
  const last = unigram.counts.length - 1;
  const uniMle = addK(unigram.counts, 0);
  const uniLap = addK(unigram.counts, 1);

  // Alternative counts for the compute question.
  const altTotal = sum(ALT.counts);
  const altV = ALT.counts.length;
  const altC = ALT.counts[altV - 1];
  const altRight = addK(ALT.counts, 1)[altV - 1];
  const altNoPlusOne = altC / (altTotal + altV);
  const altDenPlusOne = (altC + 1) / (altTotal + 1);
  const altNoV = (altC + 1) / altTotal;

  const bigDen = C + BIG_V;

  const raw = {
    count,
    pairCounts: vocab.map((w) => count[w]),
    focus: vocab.indexOf(bg.words[bg.words.length - 1]), // column of ai, the never-seen word
    C,
    V,
    plusOne,
    total: C + V,
    addkDen: C + kSmall * V, // add-k history count: 3 + 0.1 x 5
    mle,
    lap,
    addk,
    kSmall,
    rowSum: sum(bigramRow(model, hist, kOne)),
    unseen: unseenMass(model, hist, kOne),
    unseenAddK: unseenMass(model, hist, kSmall),
    seen,
    unseenPairs,
    unseenDenSum: (C + V) / (C + unseenPairs),
    bigV: BIG_V,
    bigDen,
    bigLike: (count[bg.words[0]] + 1) / bigDen, // bg.words[0] = like
    bigUnseen: (BIG_V - seen) / bigDen,
    uniCounts: unigram.counts,
    uniPlus: unigram.counts.map((c) => c + 1),
    uniTotal,
    uniV,
    uniDen: uniTotal + uniV,
    uniMle,
    uniLap,
    uniPlusOneDen: (unigram.counts[last] + 1) / (uniTotal + 1),
    uniNoDen: (unigram.counts[last] + 1) / uniTotal,
    grid: { k: gridK, rows: gridK.map((k) => bigramRow(model, hist, k)), unseen: gridK.map((k) => unseenMass(model, hist, k)) },
    // Exam checker keys: one flat answer per part, in the order the part asks.
    uniAnswer: [...uniMle, ...uniLap],
    bigramAnswer: [...bg.words.map((w) => mle[w]), ...bg.words.map((w) => lap[w])],
    addKAnswer: addk[bg.words[bg.words.length - 1]],
    // Compute-question explanations.
    alt: { total: altTotal, V: altV, den: altTotal + altV, plus: altC + 1, right: altRight, noPlusOne: altNoPlusOne, denPlusOne: altDenPlusOne, noV: altNoV },
  };

  // Display words (strings, documented: tests skip them): token as the author wrote it, vocabulary order.
  const written = new Map(bg.sentences.join(" ").split(/\s+/).map((t) => [t.toLowerCase(), t]));
  const s = {
    corpus: [...bg.sentences],
    vocab: vocab.map((w) => written.get(w) ?? w),
    history: written.get(hist) ?? hist,
    addkAi7: addk[bg.words[bg.words.length - 1]].toFixed(7), // 7 dp: 3 x this = 0.0857; 4-dp 0.0286 x 3 = 0.0858
  };

  // Right value plus three common slips, ascending so the position gives nothing away.
  const options = [altNoPlusOne, altRight, altDenPlusOne, altNoV].sort((a, b) => a - b);

  // f skips keys the text prints raw (kSmall 0.1, column and seen counts): their f form would be a trap ("3.0000").
  const { focus, seen: seenCount, kSmall: kS, ...shown } = raw;
  return { values: { ...raw, f: fmtTree(shown, { plainIntegers: false }), s }, compute: { input: { counts: [...ALT.counts] }, labels: { counts: "word counts" }, options } };
}
