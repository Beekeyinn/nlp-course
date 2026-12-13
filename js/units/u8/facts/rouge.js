// 8.1.3 ROUGE numbers and the prose that quotes them. Pure (no DOM); every value comes from core/evaluation.js. Text file: ../text/u8-1-3.js.
import { bleu, evalTokens, lcsTable, rougeL, rougeN } from "../../../core/evaluation.js";
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { subject } from "../text/u8-1-3.js";

export const D = subject.data;
export const example = (id) => D.examples.find((e) => e.id === id);
const f4 = (x) => fmt(x, 4);

/** Everything ROUGE says about one example: ROUGE-1, ROUGE-2, ROUGE-L, the LCS table and BLEU-2 for contrast. */
export function rougeRun(id) {
  const e = example(id);
  const [cand, ref] = [evalTokens(e.cand), evalTokens(e.ref)];
  return { e, cand, ref, r1: rougeN(cand, ref, 1), r2: rougeN(cand, ref, 2), l: rougeL(cand, ref), lcs: lcsTable(ref, cand), bleu2: bleu(cand, [ref], { maxN: 2 }) };
}

export const rougeFacts = () => ({ was: rougeRun("was"), short: rougeRun("short"), swap: rougeRun("swap"), police: rougeRun("police") });

const frac = (a, b) => `${int(a)}/${int(b)}`;

/** Theory points with live numbers: item index -> () => string[]. */
export function rougeTheoryText(f) {
  const { was, police, short, swap } = f;
  return {
    1: () => [
      "ROUGE-N counts n-grams shared by candidate and reference, clipped as in BLEU, and divides by the reference total.",
      `Reference the cat sat on the mat, candidate the cat was on the mat: ${int(was.r1.match)} of ${int(was.r1.refTotal)} unigrams match, so ROUGE-1 recall = ${f4(was.r1.recall)}.`,
      `Bigrams the cat, on the and the mat match: ROUGE-2 recall = ${frac(was.r2.match, was.r2.refTotal)} = ${plain(was.r2.recall)}.`,
    ],
    2: () => [
      "Dividing by the reference gives recall, dividing by the candidate gives precision, and F1 joins them.",
      `Reference police killed the gunman, candidate the gunman was shot by police: ${int(police.r1.match)} unigrams match.`,
      `So recall = ${frac(police.r1.match, police.r1.refTotal)} = ${plain(police.r1.recall)}, precision = ${frac(police.r1.match, police.r1.candTotal)} = ${plain(police.r1.precision)} and F1 = ${plain(police.r1.f)}.`,
      "A long candidate raises recall but lowers precision.",
    ],
    3: () => [
      "ROUGE-N ignores order beyond n words; ROUGE-L uses the longest common subsequence (LCS).",
      "An LCS keeps words in the same order and allows gaps.",
      `Reference the cat sat on the mat and candidate the cat on the mat share the LCS ${short.lcs.lcs.join(" ")}, length ${int(short.l.lcs)}.`,
      "No n has to be fixed in advance.",
    ],
    4: () => [
      "Use one row per reference word and one column per candidate word.",
      "On a match the cell is the diagonal cell plus 1; otherwise it is the larger of the cell above and the cell to the left.",
      `The bottom-right cell is the LCS length: ${int(short.l.lcs)} here, so recall = ${frac(short.l.lcs, short.l.m)} = ${f4(short.l.recall)} and precision = ${frac(short.l.lcs, short.l.n)} = ${plain(short.l.precision)}.`,
    ],
    5: () => [
      "Reference the cat sat on the mat and candidate the mat sat on the cat use the same six words.",
      `ROUGE-1 recall is ${plain(swap.r1.recall, 1)} and ROUGE-2 recall is ${plain(swap.r2.recall)}.`,
      `The LCS is ${swap.lcs.lcs.join(" ")}, length ${int(swap.l.lcs)}, so ROUGE-L recall is ${frac(swap.l.lcs, swap.l.m)} = ${f4(swap.l.recall)}.`,
      "ROUGE-1 cannot see the swap; ROUGE-L can.",
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function rougePitfallText(f) {
  const { swap } = f;
  return { 5: { 0: () => `The same six words in another order still score ROUGE-1 recall ${plain(swap.r1.recall, 1)}, while ROUGE-L recall drops to ${f4(swap.l.recall)}.` } };
}

/** Exam overrides: [item][part] = { answer, check? }, same order as subject.exam. */
export function rougeExam(f) {
  const { swap, police, short } = f;
  return [
    [
      {
        answer: `Unigrams: all ${int(swap.r1.refTotal)} reference words are matched, so ROUGE-1 recall = ${frac(swap.r1.match, swap.r1.refTotal)} = ${plain(swap.r1.recall)}. Reference bigrams: the cat, cat sat, sat on, on the, the mat. Candidate bigrams: the mat, mat sat, sat on, on the, the cat. Four of the reference bigrams (the cat, sat on, on the, the mat) appear, only cat sat is missing, so ROUGE-2 recall = ${frac(swap.r2.match, swap.r2.refTotal)} = ${plain(swap.r2.recall)}.`,
        check: { label: "ROUGE-1 recall and ROUGE-2 recall (2 numbers)", expected: [swap.r1.recall, swap.r2.recall] },
      },
      {
        answer: `One LCS is ${swap.lcs.lcs.join(" ")}, length ${int(swap.l.lcs)}. Recall = ${frac(swap.l.lcs, swap.l.m)} = ${f4(swap.l.recall)}, precision = ${frac(swap.l.lcs, swap.l.n)} = ${f4(swap.l.precision)}, so F1 = ${f4(swap.l.f)}.`,
        check: { label: "LCS length and ROUGE-L F1 (2 numbers)", expected: [swap.l.lcs, swap.l.f] },
      },
      {},
    ],
    [
      {
        answer: `Shared unigrams: police, the, gunman = ${int(police.r1.match)}. Recall = ${frac(police.r1.match, police.r1.refTotal)} = ${plain(police.r1.recall)}, precision = ${frac(police.r1.match, police.r1.candTotal)} = ${plain(police.r1.precision)}, F1 = 2 × ${plain(police.r1.recall)} × ${plain(police.r1.precision)} / ${plain(police.r1.recall + police.r1.precision)} = ${plain(police.r1.f)}.`,
        check: { label: "ROUGE-1 recall, precision, F1 (3 numbers)", expected: [police.r1.recall, police.r1.precision, police.r1.f] },
      },
      {
        answer: `Reference bigrams: police killed, killed the, the gunman (${int(police.r2.refTotal)}). Only the gunman is in the candidate, so recall = ${frac(police.r2.match, police.r2.refTotal)} = ${f4(police.r2.recall)}.`,
        check: { label: "ROUGE-2 recall", expected: police.r2.recall },
      },
      {
        answer: `LCS = the gunman, length ${int(police.l.lcs)}. Recall = ${frac(police.l.lcs, police.l.m)} = ${plain(police.l.recall)}, precision = ${frac(police.l.lcs, police.l.n)} = ${f4(police.l.precision)}, F1 = ${plain(police.l.f)}.`,
        check: { label: "ROUGE-L recall, precision, F1 (3 numbers)", expected: [police.l.recall, police.l.precision, police.l.f] },
      },
    ],
    [
      {
        answer: `All ${int(short.r1.candTotal)} candidate words are in the reference: recall = ${frac(short.r1.match, short.r1.refTotal)} = ${f4(short.r1.recall)}, precision = ${frac(short.r1.match, short.r1.candTotal)} = ${plain(short.r1.precision)}. Bigrams the cat, on the, the mat match: ROUGE-2 recall = ${frac(short.r2.match, short.r2.refTotal)} = ${plain(short.r2.recall)}.`,
        check: { label: "ROUGE-1 recall, precision and ROUGE-2 recall (3 numbers)", expected: [short.r1.recall, short.r1.precision, short.r2.recall] },
      },
      {
        answer: `P1 = ${frac(short.bleu2.orders[0].clipped, short.bleu2.orders[0].total)} = ${plain(short.bleu2.orders[0].p)}, P2 = ${frac(short.bleu2.orders[1].clipped, short.bleu2.orders[1].total)} = ${plain(short.bleu2.orders[1].p)}. c = ${int(short.bleu2.c)}, r = ${int(short.bleu2.r)}, BP = exp(1 - ${int(short.bleu2.r)}/${int(short.bleu2.c)}) = ${f4(short.bleu2.bp)}. BLEU-2 = ${f4(short.bleu2.bp)} × $(${plain(short.bleu2.orders[1].p)})^{1/2}$ = ${f4(short.bleu2.bp)} × ${f4(short.bleu2.geoMean)} = ${f4(short.bleu2.bleu)}.`,
        check: { label: "BLEU-2", expected: short.bleu2.bleu },
      },
      {},
    ],
  ];
}

export function rougeTrainerText(f) {
  const { swap } = f;
  return {
    3: () =>
      `ROUGE-1: all ${int(swap.r1.refTotal)} reference words matched, recall = ${plain(swap.r1.recall, 1)}. ROUGE-2: of the ${int(swap.r2.refTotal)} reference bigrams, the cat, sat on, on the and the mat appear, recall = ${frac(swap.r2.match, swap.r2.refTotal)} = ${plain(swap.r2.recall)}. LCS = ${swap.lcs.lcs.join(" ")} = ${int(swap.l.lcs)}, so R = ${frac(swap.l.lcs, swap.l.m)} and P = ${frac(swap.l.lcs, swap.l.n)}, and ROUGE-L F1 = ${f4(swap.l.f)}.`,
  };
}
