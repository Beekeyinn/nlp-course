// 5.1.2 Masked and autoregressive modelling: who may read whom, toy losses, exam items, the 10-mark trainer; the old MLM lab sits closed in Exam.
import { visiblePairs } from "../core/attention.js";
import { nll } from "../core/foundation.js";
import { mlmAnswer } from "../modules/foundation-rag/answers.js";
import { buildMlmLab } from "../modules/foundation-rag/lab-mlm.js";
import { T, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";
import { MASK_SHARE, RECIPE, objectiveFacts, objectivesFigure } from "../units/u5/figures/objectives.js";
import { examItem, examPart, join, mountU5, n, pc, theoryPart, trainerPart, withFormula } from "../units/u5/kit.js";
import { subject } from "../units/u5/text/u5-1-2.js";

export { glossary } from "../modules/foundation-rag/content.js";

export const css = true;

export function mount(root, ctx) {
  const f = objectiveFacts();
  const { d } = f;
  const D = subject.data;
  const [full4, causal4] = [visiblePairs(D.nForMask, "full"), visiblePairs(D.nForMask, "causal")];
  const [full6, causal6] = [visiblePairs(D.nForExam, "full"), visiblePairs(D.nForExam, "causal")];
  const sentence = D.tokens.join(" ").replace(" .", ".");
  const [first, ...rest] = f.nextWord;
  const [mlm, ar] = [fmt(d.pMLM, 4), fmt(d.pAR, 4)];
  const [lossM, lossA] = [fmt(d.lossMLM, 4), fmt(d.lossAR, 4)];

  const points = {
    2: () => [
      "Predict each word from the words before it, using the chain rule.",
      "Every position is a training example.",
      "Generating text is the same step repeated.",
      `After ${D.nextWord.context}, the word ${first[0]} gets ${pc(first[1])}, ${join(rest.map(([w, p]) => `${w} ${pc(p)}`))}.`,
    ],
    3: () => [
      `For ${n(D.nForMask)} words the full grid lets ${n(D.nForMask)} × ${n(D.nForMask)} = ${n(full4)} position pairs read each other.`,
      `The causal mask keeps only ${n(D.nForMask)}(${n(D.nForMask)}+1)/2 = ${n(causal4)}, the lower triangle.`,
      "BERT trains on the full grid, GPT on the triangle.",
      "Blocked scores get −∞ before softmax, so their weights are exactly 0.",
    ],
    4: () => [
      `A toy bigram model sees ${sentence} with ${d.truth} hidden.`,
      `Reading both sides, ${d.truth} gets probability ${mlm}, loss ${lossM}.`,
      `Reading only the left word ${d.left}, it gets ${ar}, loss ${lossA}.`,
      "More context makes prediction easier, but a left-to-right generator cannot use the right side.",
    ],
    5: () => [
      `Of the ${pc(MASK_SHARE)} of tokens chosen, BERT replaces ${RECIPE[0][1]}% with [MASK], ${RECIPE[1][1]}% with a random word and leaves ${RECIPE[2][1]}% unchanged.`,
      "The [MASK] symbol never appears in downstream text, so the mix stops the model from learning to rely on it.",
    ],
  };
  const theory = withFormula(subject, { 4: T`\text{loss}=-\ln p,\qquad -\ln ${mlm}=${lossM},\quad -\ln ${ar}=${lossA}` });

  const [a, b] = subject.exam;
  const compare = (el, c) =>
    examItem(c, el, {
      ...a,
      parts: a.parts.map((p, i) => ({
        ...p,
        answer: i === 3 ? `For ${n(D.nForMask)} words the full mask lets ${n(full4)} position pairs read each other and the causal mask ${n(causal4)}. In the toy bigram model, hiding ${d.truth} in ${sentence} gives it ${mlm} with both sides (loss ${lossM}) and ${ar} with the left side only (loss ${lossA}).` : p.answer,
        check: i === 3 ? { label: `Position pairs for ${n(D.nForMask)} words: full mask, then causal mask (2 numbers)`, expected: [full4, causal4], steps: [`Full: n × n = ${n(D.nForMask)} × ${n(D.nForMask)}.`, `Causal: n(n+1)/2 for the lower triangle.`] } : null,
      })),
    });
  const toy = (el, c) =>
    examItem(c, el, {
      ...b,
      prompt: `A ${n(D.nForExam)}-word sentence is processed by a full-attention model and by a causal model. In a toy model the true hidden word has probability ${mlm} with both sides visible and ${ar} with the left side only.`,
      parts: b.parts.map((p, i) => ({
        ...p,
        answer: [`Full: ${n(D.nForExam)} × ${n(D.nForExam)} = ${n(full6)}. Causal: ${n(D.nForExam)}(${n(D.nForExam)}+1)/2 = ${n(causal6)}. Share kept: ${n(causal6)}/${n(full6)} = ${fmt(causal6 / full6, 4)}, about ${pc(causal6 / full6)}.`, `-ln ${mlm} = ${lossM} and -ln ${ar} = ${lossA}. The left-only loss is larger because the true word got a smaller probability.`, p.answer][i],
        check: [
          { label: "Full pairs, causal pairs, then the share of the grid kept as a fraction (3 numbers)", expected: [full6, causal6, causal6 / full6], steps: ["Full: n × n. Causal: n(n+1)/2.", "Share = causal / full."] },
          { label: "Loss −ln p for the both-sides probability, then for the left-only one (2 numbers)", expected: [nll(d.pMLM), nll(d.pAR)], steps: ["Loss = −ln p of the true word.", "A smaller probability gives a larger loss."] },
          null,
        ][i],
      })),
    });
  const lab = (el, c) => {
    const body = c.sections.collapsible(el, "Try your own sentence: hide any word");
    const visual = (parent, kind, { title, caption } = {}) => {
      const fig = c.sections.visual(parent, kind, { title });
      if (caption) fig.parentElement.append(h("figcaption", { html: caption }));
      return fig;
    };
    buildMlmLab(body, { ctx: c, visual, track: c.track });
  };

  mountU5(
    root,
    ctx,
    subject,
    "Masked modelling hides a word and reads both sides; autoregressive modelling predicts the next word from the left. The same blocks, a different attention mask.",
    [theoryPart(theory, objectivesFigure, { points }), examPart(compare, toy, lab), trainerPart(subject.trainer.question, mlmAnswer())],
    { frag: true },
  );
}
