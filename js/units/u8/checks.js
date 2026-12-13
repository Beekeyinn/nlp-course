// Check questions for Unit 8: text-file choices -> ctx.check specs; computed-numeric questions become live checkers (answers from js/core).
import { bleu, evalTokens, modifiedPrecision, prf, rougeN } from "../../core/evaluation.js";
import { fairnessGaps, groupRates } from "../../core/ethics.js";
import { shapley } from "../../core/shapley.js";
import { fmt } from "../../ui/format.js";
import { int, plain } from "../u1/kit.js";
import { deletion, mixRows, overallAccuracy, pairGame } from "./calc.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });
const d2 = (x) => fmt(x, 2);
const toks = evalTokens;

// topic -> { question index: () => checker spec }. Each replaces a multiple-choice item whose answer is a computed number.
const LIVE = {
  "8.1": {
    0() {
      const [found, correct, missed] = [10, 8, 4];
      const r = prf(correct, found - correct, missed);
      return {
        type: "checker",
        label: `A tagger returns ${int(found)} entities, ${int(correct)} of them correct, and misses ${int(missed)} true entities. What are its precision, recall and F1? (3 numbers)`,
        expected: [r.precision, r.recall, r.f],
        tol: 0.005,
        steps: [`TP = ${int(correct)}, FP = ${int(found - correct)}, FN = ${int(missed)}.`, `P = ${int(correct)}/${int(found)} = ${d2(r.precision)}, R = ${int(correct)}/${int(correct + missed)} = ${d2(r.recall)}.`, `F1 = 2PR / (P + R) = ${d2(r.f)}.`],
      };
    },
    2() {
      const [cand, ref] = ["the cat sat", "the cat sat on the mat"];
      const r = bleu(toks(cand), [toks(ref)], { maxN: 2 });
      return {
        type: "checker",
        label: `Candidate: ${cand}. Reference: ${ref}. What is BLEU-2 (no smoothing)? (1 number)`,
        expected: r.bleu,
        tol: 0.002,
        steps: [`P1 = ${int(r.orders[0].clipped)}/${int(r.orders[0].total)} and P2 = ${int(r.orders[1].clipped)}/${int(r.orders[1].total)}.`, `c = ${int(r.c)} and r = ${int(r.r)}, so BP = exp(1 - ${int(r.r)}/${int(r.c)}) = ${fmt(r.bp, 4)}.`],
      };
    },
    3() {
      const [cand, ref] = ["the the the the", "the cat is on the mat"];
      return {
        type: "checker",
        label: `Candidate: ${cand}. Reference: ${ref}. What is the clipped unigram precision? (1 number)`,
        expected: modifiedPrecision(toks(cand), [toks(ref)], 1),
        tol: 0.005,
        steps: ["Clip the count of the to the number of times the reference holds it.", "Divide the clipped count by the number of candidate unigrams."],
      };
    },
    4() {
      const [ref, cand] = ["the cat sat on the mat", "the cat on the mat"];
      const r = rougeN(toks(cand), toks(ref), 1);
      return {
        type: "checker",
        label: `Reference: ${ref}. Candidate: ${cand}. What are ROUGE-1 recall and precision? (2 numbers: recall, then precision)`,
        expected: [r.recall, r.precision],
        tol: 0.005,
        steps: [`${int(r.match)} candidate words are matched.`, `Recall divides by the ${int(r.refTotal)} reference words; precision divides by the candidate's ${int(r.candTotal ?? r.match)} words.`],
      };
    },
  },
  "8.2": {
    1() {
      const rows = [[2, 0], [0, 2], [1, 1]];
      return { type: "checker", label: "Value rows are A = [2, 0], B = [0, 2] and D = [1, 1]. What is the attention output for weights 0.5 on A, 0.5 on B and 0 on D? (2 numbers)", expected: mixRows([0.5, 0.5, 0], rows), steps: ["Multiply each value row by its weight and add the rows."] };
    },
    2() {
      const d = deletion({ full: 0.88, withoutTop: 0.3, onlyTop: 0.8 });
      return {
        type: "checker",
        label: "For one review the model gives P = 0.88. Removing the top-ranked word gives 0.30; keeping only that word gives 0.80. What are the comprehensiveness and the sufficiency? (2 numbers)",
        expected: [d.comprehensiveness, d.sufficiency],
        tol: 0.005,
        steps: ["Comprehensiveness = p(x) - p(x without the word).", "Sufficiency = p(x) - p(the word alone)."],
      };
    },
    3() {
      const g = { baseline: 0.2, aAlone: 0.5, bAlone: 0.4, both: 0.9 };
      const words = ["a", "b"];
      const r = shapley(words, pairGame({ words, baseline: g.baseline, solo: [g.aAlone, g.bAlone], both: g.both }));
      return {
        type: "checker",
        label: `A model gives ${d2(g.baseline)} for an empty input, ${d2(g.aAlone)} with only word a, ${d2(g.bAlone)} with only word b and ${d2(g.both)} with both. What are the Shapley values of a and b? (2 numbers)`,
        expected: r.phi,
        tol: 0.005,
        steps: ["Average each word's gain over both orders of arrival.", `The two values add to ${d2(r.shift)}, the whole shift.`],
      };
    },
  },
  "8.3": {
    0() {
      const slices = [{ cases: 800, accuracy: 0.96 }, { cases: 200, accuracy: 0.6 }];
      return { type: "checker", label: "800 test cases are scored at 0.96 accuracy and 200 cases of a rarer kind at 0.60. What is the overall accuracy? (1 number)", expected: overallAccuracy(slices), tol: 0.002, steps: ["Weight each slice's accuracy by its number of cases.", "Divide by the 1,000 cases."] };
    },
    2() {
      const [a, b] = [{ tp: 20, fp: 10, fn: 10, tn: 60 }, { tp: 8, fp: 2, fn: 12, tn: 78 }];
      const g = fairnessGaps(a, b);
      return {
        type: "checker",
        label: "Group A: TP 20, FP 10, FN 10, TN 60. Group B: TP 8, FP 2, FN 12, TN 78. What are the demographic parity difference and the equal opportunity gap (A minus B)? (2 numbers)",
        expected: [g.demographicParity, g.equalOpportunity],
        tol: 0.005,
        steps: [`Selection A = ${int(a.tp + a.fp)}/${int(groupRates(a).n)}, selection B = ${int(b.tp + b.fp)}/${int(groupRates(b).n)}.`, `TPR A = ${int(a.tp)}/${int(a.tp + a.fn)}, TPR B = ${int(b.tp)}/${int(b.tp + b.fn)}.`],
      };
    },
    5() {
      const [sa, sb] = [0.3, 0.18];
      return { type: "checker", label: `Selection rates are ${d2(sa)} for group A and ${d2(sb)} for group B. What is the four-fifths ratio (lower over higher)? (1 number)`, expected: Math.min(sa, sb) / Math.max(sa, sb), tol: 0.005, steps: [`${plain(Math.min(sa, sb))} / ${plain(Math.max(sa, sb))}; the rule of thumb asks for at least 0.8.`] };
    },
  },
};

/** Questions of a topic's Check: the text file's choices, with the computed-numeric ones swapped for live checkers. */
export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.() ?? choice(q));
