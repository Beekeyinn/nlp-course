// 4.2.3 Multi-head attention: parallel heads, the single-score trap, concatenation, cost.
import { card } from "../modules/attention/exam.js";
import { problems } from "../modules/attention/problems.js";
import { grp } from "../units/u4/bind.js";
import { c423 } from "../units/u4/calc.js";
import { headsFigure, headsPicture } from "../units/u4/figures/heads.js";
import { bindSubject, examSection, mountSubject, oldCard, stepsOf, stepsPart, theoryPart, trainerFrom } from "../units/u4/kit.js";
import { subject } from "../units/u4/text/u4-2-3.js";

export { glossary } from "../modules/attention/content.js";
export const css = true;

export function mount(root, ctx) {
  const ex = subject.data.examples;
  const c = c423(ex);
  const [h1, h2] = [c.twoHead1, c.twoHead2];
  const S = bindSubject(subject, {
    "[0.0180, 0.9820]": h1.weights,
    "[1.9820, 5.9460]": c.twoConcat,
    "[0.4223, 0.1554, 0.4223]": c.mapHead1Weights[0],
    "[0.3333, 0.3333, 0.3333]": c.mapHead2Weights[0],
    "[3, 9]": c.q3Concat,
    "[4, 10]": c.var3Concat,
    "1.9820": h1.output,
    "5.9460": h2.output,
    "0.0180": h1.weights[0],
    "0.9820": h1.weights[1],
    "1,048,576": grp(c.paramsAll),
    "262,144": grp(c.paramsPerMatrix),
  });
  // q3Heads is a list of objects: show the field each step is about, one number per head
  const field = (hs, ...keys) => Object.fromEntries(keys.map((k) => [`${k} (head 1, head 2)`, hs.map((x) => x[k])]));
  const expand = {
    q3Heads: (hs, _, i) => (i === 0 ? field(hs, "q", "k", "v") : i === 1 ? field(hs, "score") : field(hs, "weight", "output")),
    softmaxOne18: (w) => ({ "softmax of one score": w }),
  };
  const steps = stepsOf(S, c, (i) => headsPicture(i, c), { expand });
  const hs = (heads) => heads.flatMap((x) => [x.q, x.k, x.v, x.score]);
  const checks = {
    "0.1": { label: "Per head: q, k, v, score (8 numbers)", expected: hs(c.q3Heads) },
    "0.2": { label: "Concatenated output (2 numbers)", expected: c.q3Concat },
    "1.1": { label: "Per head: q, k, v, score (8 numbers)", expected: hs(c.var3Heads) },
    "1.2": { label: "Concatenated output (2 numbers)", expected: c.var3Concat },
    "2.0": { label: "Head 1: query, then the two keys, then the two values (5 numbers)", expected: [h1.q, ...h1.k, ...h1.v] },
    "2.1": { label: "Head 1: scores, then weights (4 numbers)", expected: [...h1.scores, ...h1.weights] },
    "2.2": { label: "Output of head 1, then of head 2 (2 numbers)", expected: [h1.output, h2.output] },
    "3.0": { label: "$d_k$", expected: c.dk },
    "3.1": { label: "Total weights (no biases)", expected: c.paramsAll },
  };
  mountSubject(root, ctx, S, "Several heads attend in parallel, each with its own projections, then their outputs are concatenated. With one token every softmax is 1, so each head returns its own value.", [
    theoryPart(S, headsFigure(c, ex)),
    stepsPart(steps),
    examSection(S, { checks, cards: [oldCard(card, problems, "exam-q3"), oldCard(card, problems, "var-attention-3")] }),
    trainerFrom(S),
  ]);
}
