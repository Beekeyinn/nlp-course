// 8.2.1 explainable NLP: deletion-test numbers and the prose that quotes them. Pure (no DOM); arithmetic from ../calc.js.
import { fmt } from "../../../ui/format.js";
import { plain } from "../../u1/kit.js";
import { deletion, mixRows } from "../calc.js";
import { subject } from "../text/u8-2-1.js";

export const D = subject.data;
export const TOP_WORD = "not"; // the word the illustrative explainer ranks first (authored, for the deletion figures)
const d2 = (x) => fmt(x, 2);
const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;

export function explainFacts() {
  const del = D.deletion;
  const { values, weightsOne, weightsTwo } = D.attentionDemo;
  const names = Object.keys(values);
  const rows = names.map((k) => values[k]);
  return {
    sentence: D.sentence,
    del,
    ...deletion(del),
    att: { names, rows, w1: names.map((k) => weightsOne[k]), w2: names.map((k) => weightsTwo[k]), out1: mixRows(names.map((k) => weightsOne[k]), rows), out2: mixRows(names.map((k) => weightsTwo[k]), rows) },
  };
}

/** Theory points with live numbers: item index -> () => string[]. */
export function explainTheoryText(f) {
  const { sentence: s, del, comprehensiveness: c, sufficiency: su } = f;
  return {
    0: () => [
      `A sentiment model reads ${s.text} and answers ${s.prediction} with ${d2(s.probability)}; which words made it say so?`,
      "Explanations help debug a model, spot shortcuts such as relying on a name, trust a decision and check fairness.",
      "They also meet rules that require a reason.",
      "Accuracy alone cannot show any of this.",
    ],
    5: () => [
      "Remove the word an explanation calls most important and see whether the prediction falls.",
      `With P(negative) = ${d2(del.full)} on the full text and ${d2(del.withoutTop)} without the top word, comprehensiveness is ${d2(del.full)} - ${d2(del.withoutTop)} = ${d2(c)}.`,
      `Keep only the top word and get ${d2(del.onlyTop)}: sufficiency is ${d2(del.full)} - ${d2(del.onlyTop)} = ${d2(su)}, small, so that word nearly suffices.`,
    ],
  };
}

/** Exam overrides: [item][part] = { answer, check? }. */
export function explainExam(f) {
  const { del, comprehensiveness: c, sufficiency: su, att } = f;
  const [a, b, dd] = att.rows;
  return [
    [
      { answer: `Comprehensiveness = ${d2(del.full)} - ${d2(del.withoutTop)} = ${d2(c)}. Sufficiency = ${d2(del.full)} - ${d2(del.onlyTop)} = ${d2(su)}.`, check: { label: "Comprehensiveness and sufficiency (2 numbers)", expected: [c, su] } },
      { answer: `A large comprehensiveness (${d2(c)}) means that removing the word hurts the prediction a lot, so the word matters. A small sufficiency (${d2(su)}) means that the word alone almost gives the same prediction. Together they support the claim that the explanation is faithful.` },
      {},
    ],
    [
      {},
      {
        answer: `Jain and Wallace (2019) found that attention weights often disagree with gradient-based importance, and that quite different weights can give the same output. Example: with value rows A = ${vec(a)}, B = ${vec(b)} and D = ${vec(dd)}, weights ${plain(att.w1[0])} on A and ${plain(att.w1[1])} on B give the output ${vec(att.out1)}, and weight ${plain(att.w2[2])} on D gives the same output ${vec(att.out2)}. Later layers and many heads also mix information.`,
      },
      {},
    ],
  ];
}

export function explainTrainerText(f) {
  const { del, comprehensiveness: c, sufficiency: su } = f;
  return {
    3: () => `Comprehensiveness = ${d2(del.full)} - ${d2(del.withoutTop)} = ${d2(c)}, large, so the word matters. Sufficiency = ${d2(del.full)} - ${d2(del.onlyTop)} = ${d2(su)}, small, so the word alone nearly gives the prediction.`,
  };
}
