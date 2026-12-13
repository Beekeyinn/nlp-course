// 8.1.2 BLEU numbers and the prose that quotes them. Pure (no DOM); every value comes from core/evaluation.js. Text file: ../text/u8-1-2.js.
import { arithmeticMean, bleu, brevityPenalty, clipTable, evalTokens, geometricMean, modifiedPrecision, naivePrecision } from "../../../core/evaluation.js";
import { ngrams } from "../../../core/ngram.js";
import { refTokens, runBleu } from "../../../modules/evaluation/data.js";
import { fmt } from "../../../ui/format.js";
import { int, join, plain } from "../../u1/kit.js";
import { subject } from "../text/u8-1-2.js";

export const D = subject.data;
export const example = (id) => D.examples.find((e) => e.id === id);
export const run = (id, smooth) => runBleu(example(id), smooth);
const f4 = (x) => fmt(x, 4);
const ORDERS = ["unigrams", "bigrams", "trigrams", "four-grams"];

// the paraphrase against meaning-reversed pair of beat 8 (authored)
export const LIMITS = { ref: "the car is very fast", paraphrase: "the automobile is quick", reversed: "the car is not very fast" };
export const limitScore = (cand) => bleu(evalTokens(cand), [evalTokens(LIMITS.ref)], { maxN: 1 });

export function bleuFacts() {
  const clipEx = example("clip");
  const ct = clipTable(evalTokens(clipEx.cand), refTokens(clipEx.refs), 1);
  const [candTok, refToks] = [evalTokens(clipEx.cand), refTokens(clipEx.refs)];
  const s5 = run("worked");
  const [p1, p2] = s5.orders.map((o) => o.p);
  const L = evalTokens("I love Nepal very much").length;
  const r4 = D.bpTable.r;
  return {
    L,
    grams: (n) => ngrams(evalTokens("I love Nepal very much"), n).length,
    clip: { cand: ct.total, cap: ct.rows[0].maxRef, clipped: ct.clipped, naive: naivePrecision(candTok, refToks, 1), p1: modifiedPrecision(candTok, refToks, 1), bleu1: run("clip").bleu, bp: run("clip").bp, c: run("clip").c },
    s5,
    lot: run("lot"),
    lotAdd: run("lot", "add1"),
    dx: run("worked2"),
    sh: run("short"),
    mu: run("multi"),
    r4,
    bpAt: (c) => brevityPenalty(c, r4),
    mean: { arith: arithmeticMean([p1, p2]), geo: geometricMean([p1, p2]) },
  };
}

const o = (r, k) => r.orders[k];
const frac = (x) => `${int(x.clipped)}/${int(x.total)}`;
const expOf = (r) => `exp(1 - ${int(r.r)}/${int(r.c)}) = exp(${fmt(1 - r.r / r.c, 2)})`;

/** Theory points with live numbers: item index -> () => string[]. Items without a number keep the text file's. */
export function bleuTheoryText(f) {
  const { clip, s5, dx } = f;
  return {
    1: () => [
      "An n-gram is n consecutive words.",
      `The sentence I love Nepal very much has L = ${int(f.L)} words, so ${[1, 2, 3, 4].map((n, i) => `${int(f.grams(n))} ${ORDERS[i]}`).slice(0, 3).join(", ")} and ${int(f.grams(4))} four-grams.`,
      "A sentence of L words has L - n + 1 n-grams of length n.",
    ],
    2: () => [
      "Naive precision lets repetition win: reference the cat is on the mat, candidate the the the the the the.",
      `All ${int(clip.cand)} candidate words are the, and the appears in the reference, so naive precision is ${int(clip.naive * clip.cand)}/${int(clip.cand)} = ${plain(clip.naive)}.`,
      `The reference holds the only ${int(clip.cap)} times, so BLEU clips: min(${int(clip.cand)}, ${int(clip.cap)}) = ${int(clip.clipped)} matches, P1 = ${int(clip.clipped)}/${int(clip.cand)} = ${f4(clip.p1)}.`,
    ],
    3: () => [
      "Reference I love India very much; candidate I love Nepal very much.",
      `Unigrams I, love, very and much match and Nepal does not, so P1 = ${frac(o(s5, 0))} = ${plain(o(s5, 0).p)}.`,
      `Bigrams I love and very much match; love Nepal and Nepal very do not, so P2 = ${frac(o(s5, 1))} = ${plain(o(s5, 1).p)}.`,
      "One wrong word breaks two bigrams.",
    ],
    4: () => [
      "BLEU-N combines P1 to PN with a geometric mean: multiply, then take the N-th root.",
      `For P1 = ${plain(o(s5, 0).p)} and P2 = ${plain(o(s5, 1).p)} it gives the square root of ${plain(o(s5, 0).p * o(s5, 1).p)} = ${f4(f.mean.geo)}, below the plain mean ${plain(f.mean.arith)}.`,
      "One weak order drags the whole score down, and any zero precision makes BLEU 0.",
    ],
    5: () => [
      "Precision alone favours short outputs: the single word Nepal has P1 = 1, so BLEU adds a brevity penalty.",
      "With reference length r and candidate length c, BP = 1 if c is at least r, else $e^{1 - r/c}$.",
      `For r = ${int(f.r4)}: c = 3 gives ${f4(f.bpAt(3))}, c = 2 gives ${f4(f.bpAt(2))}, c = 1 gives ${f4(f.bpAt(1))}.`,
    ],
    6: () => [
      `Example 1: P1 = ${plain(o(s5, 0).p)}, P2 = ${plain(o(s5, 1).p)}, c = r = ${int(s5.c)}, so BP = ${plain(s5.bp)} and BLEU-2 = ${f4(s5.bleu)}.`,
      `Example 2: reference I really love beautiful Nepal (r = ${int(dx.r)}), candidate I love beautiful Nepal (c = ${int(dx.c)}): P1 = ${plain(o(dx, 0).p)}, P2 = ${frac(o(dx, 1))}.`,
      `The mean is ${f4(dx.geoMean)}, BP = ${f4(dx.bp)} and BLEU-2 = ${f4(dx.bleu)}.`,
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function bleuPitfallText(f) {
  const { clip, lot, lotAdd } = f;
  return {
    1: { 0: () => `${int(f.L)} words give ${int(f.grams(2))} bigrams. Miscounting changes every precision.` },
    2: { 0: () => `the the the the the the against the cat is on the mat has naive P1 = ${plain(clip.naive)} but clipped P1 = ${f4(clip.p1)}.` },
    4: { 0: () => `I love Nepal a lot against I love Nepal very much has P4 = ${plain(o(lot, 3).p)}, so BLEU-4 = ${plain(lot.bleu)} although P1 = ${plain(o(lot, 0).p)}. Smoothing (add one to the numerator and denominator for n above 1) gives ${f4(lotAdd.bleu)}.` },
  };
}

const prodOf = (xs) => xs.reduce((a, b) => a * b, 1);

/** Exam overrides, same order as subject.exam: [item][part] = { answer: string, check?: { label, expected, steps? } }. */
export function bleuExam(f) {
  const { clip, lot, lotAdd, dx, sh, mu } = f;
  const root = (r, k = 2) => `$(${r.orders.map((x) => plain(x.pUsed)).join(" × ")})^{1/${int(k)}}$`;
  return [
    [
      { answer: `Unigrams: all ${int(o(dx, 0).total)} candidate words appear in the reference, so P1 = ${frac(o(dx, 0))} = ${plain(o(dx, 0).p)}. Bigrams: I love, love beautiful, beautiful Nepal; the last two are in the reference, I love is not, so P2 = ${frac(o(dx, 1))} = ${f4(o(dx, 1).p)}.`, check: { label: "P1 and P2 (2 numbers)", expected: [o(dx, 0).p, o(dx, 1).p] } },
      { answer: `c = ${int(dx.c)} and r = ${int(dx.r)}, so c < r and BP = ${expOf(dx)} = ${f4(dx.bp)}.`, check: { label: "Brevity penalty BP", expected: dx.bp } },
      { answer: `Geometric mean = ${root(dx)} = ${f4(dx.geoMean)}. BLEU-2 = ${f4(dx.bp)} × ${f4(dx.geoMean)} = ${f4(dx.bleu)}.`, check: { label: "BLEU-2", expected: dx.bleu } },
      {},
    ],
    [
      {
        answer: `P1 = ${frac(o(lot, 0))} = ${plain(o(lot, 0).p)} (I, love, Nepal). P2 = ${frac(o(lot, 1))} = ${plain(o(lot, 1).p)} (I love, love Nepal). P3 = ${frac(o(lot, 2))} = ${f4(o(lot, 2).p)} (I love Nepal). P4 = ${frac(o(lot, 3))} = ${plain(o(lot, 3).p)} (no four-gram matches).`,
        check: { label: "P1 to P4 (4 numbers)", expected: lot.orders.map((x) => x.p) },
      },
      { answer: `c = r = ${int(lot.c)}, so BP = ${plain(lot.bp)}. The geometric mean contains P4 = ${plain(o(lot, 3).p)}, so BLEU-4 = ${plain(lot.bleu)}.`, check: { label: "BLEU-4 with no smoothing", expected: lot.bleu } },
      {
        answer: `P1 = ${plain(o(lotAdd, 0).pUsed)}, P2 = ${int(o(lotAdd, 1).clipped + 1)}/${int(o(lotAdd, 1).total + 1)} = ${plain(o(lotAdd, 1).pUsed)}, P3 = ${int(o(lotAdd, 2).clipped + 1)}/${int(o(lotAdd, 2).total + 1)} = ${plain(o(lotAdd, 2).pUsed)}, P4 = ${int(o(lotAdd, 3).clipped + 1)}/${int(o(lotAdd, 3).total + 1)} = ${f4(o(lotAdd, 3).pUsed)}. Geometric mean = $(${lotAdd.orders.map((x) => plain(x.pUsed)).join(" × ")})^{1/4}$ = $${plain(prodOf(lotAdd.orders.map((x) => x.pUsed)))}^{1/4}$ = ${f4(lotAdd.geoMean)}. BLEU-4 = ${f4(lotAdd.bleu)}.`,
        check: { label: "BLEU-4 with add-one smoothing", expected: lotAdd.bleu },
      },
      {},
    ],
    [
      {
        answer: `Naive: all ${int(clip.cand)} candidate words are the and the occurs in the reference, so ${int(clip.naive * clip.cand)}/${int(clip.cand)} = ${plain(clip.naive)}. Clipped: the occurs ${int(clip.cap)} times in the reference, so min(${int(clip.cand)}, ${int(clip.cap)}) = ${int(clip.clipped)} and P1 = ${int(clip.clipped)}/${int(clip.cand)} = ${f4(clip.p1)}.`,
        check: { label: "Naive and clipped P1 (2 numbers)", expected: [clip.naive, clip.p1] },
      },
      { answer: `c = r = ${int(clip.c)}, so BP = ${plain(clip.bp)} and BLEU-1 = ${f4(clip.bleu1)}.`, check: { label: "BLEU-1", expected: clip.bleu1 } },
    ],
    [
      {
        answer: `Unigrams: the, cat, sat, on, mat all appear, P1 = ${frac(o(sh, 0))} = ${plain(o(sh, 0).p)}. Bigrams: the cat, cat sat, sat on match; on mat does not; P2 = ${frac(o(sh, 1))} = ${plain(o(sh, 1).p)}.`,
        check: { label: "P1 and P2 (2 numbers)", expected: [o(sh, 0).p, o(sh, 1).p] },
      },
      { answer: `c = ${int(sh.c)}, r = ${int(sh.r)}, BP = ${expOf(sh)} = ${f4(sh.bp)}.`, check: { label: "Brevity penalty BP", expected: sh.bp } },
      { answer: `Geometric mean = ${root(sh)} = ${f4(sh.geoMean)}. BLEU-2 = ${f4(sh.bp)} × ${f4(sh.geoMean)} = ${f4(sh.bleu)}.`, check: { label: "BLEU-2", expected: sh.bleu } },
    ],
    [
      {
        answer: `Reference lengths are ${join(mu.refLens.map(int))}. The one closest to c = ${int(mu.c)} is ${int(mu.r)}, so r = ${int(mu.r)} and BP = ${expOf(mu)} = ${f4(mu.bp)}.`,
        check: { label: "Effective reference length r and BP (2 numbers)", expected: [mu.r, mu.bp] },
      },
      { answer: `Every unigram and bigram of the candidate appears in the first reference, so P1 = ${plain(o(mu, 0).p)} and P2 = ${plain(o(mu, 1).p)}, and BLEU-2 = ${f4(mu.bp)} × ${plain(mu.geoMean)} = ${f4(mu.bleu)}.`, check: { label: "BLEU-2", expected: mu.bleu } },
    ],
  ];
}

/** Trainer part answers with live numbers: part index -> () => string. */
export function bleuTrainerText(f) {
  const { clip, dx } = f;
  return {
    2: () =>
      `Clipping: without it the candidate the the the the the the scores a perfect unigram precision of ${plain(clip.naive)} against the cat is on the mat; clipping each word at its reference count of ${int(clip.cap)} gives ${f4(clip.p1)}. Brevity penalty: precision alone rewards very short output, so BP = exp(1 - r/c) shrinks the score when c < r (r = ${int(f.r4)}: c = 3 gives ${f4(f.bpAt(3))}, c = 2 gives ${f4(f.bpAt(2))}). Geometric mean: every n-gram order must be good, and one zero precision makes BLEU 0.`,
    3: () =>
      `Reference r = ${int(dx.r)}, candidate c = ${int(dx.c)}. P1 = ${frac(o(dx, 0))} = ${plain(o(dx, 0).p)}, P2 = ${frac(o(dx, 1))} = ${f4(o(dx, 1).p)}. Geometric mean = ${root2(dx)} = ${f4(dx.geoMean)}. BP = exp(1 - ${int(dx.r)}/${int(dx.c)}) = ${f4(dx.bp)}. BLEU-2 = ${f4(dx.bp)} × ${f4(dx.geoMean)} = ${f4(dx.bleu)}.`,
  };
}
const root2 = (r) => `$(${r.orders.map((x) => plain(x.pUsed)).join(" × ")})^{1/2}$`;
