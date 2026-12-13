// 2.2.4 Perplexity: chain-to-root figure, data flow on a typed test sentence, stepper, old perplexity problems, text-file items and trainer.
import { sentenceTokens } from "../core/ngram.js";
import { PP_DEFAULT, PP_FLOW_LABELS, ppFlowDef } from "../units/u2/figures/flows.js";
import { disp } from "../units/u2/figures/lm.js";
import { PP_AB, ppFacts, ppFigure, ppStepper, ppSteps } from "../units/u2/figures/perplexity.js";
import { bullets, examPart, flowPart, int, mountSubject, oldCards, plain, stepPart, textItem, textTrainer, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-2-4.js";

export { glossary } from "../modules/tfidf-ngrams/content.js";

export const css = true;

const FLOW_BODIES = [
  "Type a test sentence; the markers go on both ends.",
  "Look up each pair probability in the model.",
  "Take the natural log of each probability.",
  "Average the logs and flip the sign.",
  "Exponentiate the average.",
  "Read the number as the size of a fair die.",
];
const STEP_BODIES = [
  "Wrap the sentence in markers and count the predicted words.",
  "Look up each pair probability.",
  "Multiply the probabilities.",
  "Take the N-th root of the inverse.",
  "Convert to bits and back.",
  "Score the same sentence with k = 0, 0.1 and 1.",
];

export function mount(root, ctx) {
  const f = ppFacts();
  const fl = (r) => r.factors.map((x) => plain(x.p));
  const items = subject.exam;
  const D = subject.data;
  const toks = sentenceTokens(PP_DEFAULT, { boundary: true });
  const predicted = toks.slice(1).map(disp).join(", ").replace(/, ([^,]*)$/, " and $1");
  mountSubject(root, ctx, subject, "Perplexity is how many equally likely words the model feels it is choosing between at each step. Lower means a better fit.", [
    theoryOf(subject, ppFigure, {
      points: bullets(subject, {
        3: { 1: () => `A fair six-sided die has perplexity ${plain(f.die.six, 0)}; four equally likely words give ${plain(f.four, 0)}.` },
        4: {
          0: () => `The bigram model trained on “I like NLP”; “I like AI”; “I love NLP” with markers gives “I like NLP” the pair probabilities ${fl(f.like).join(", ")}.`,
          1: () => `The product is ${plain(f.like.prob)} and N = ${int(f.like.N)} predicted tokens: ${predicted}.`,
          2: () => `$PP=${plain(f.like.prob)}^{-1/${int(f.like.N)}}=${plain(f.like.perplexity)}$.`,
        },
        5: { 2: () => `With Laplace smoothing (V = ${int(f.V)}) the factors become ${fl(f.loveK1).join(", ")} and PP = ${plain(f.loveK1.perplexity)}.` },
      }),
      pitfalls: {
        0: { 0: () => `A perplexity of ${int(PP_AB.B)} beats ${int(PP_AB.A)}. It means the model is as unsure as an ${int(PP_AB.B)}-sided fair die per word, not that it is ${int(PP_AB.B)} percent correct.` },
        4: { 0: () => `N includes the end marker when it is predicted. In the worked example N = ${int(f.like.N)}, not ${int(f.like.N - 1)}. The start marker is context only and is not predicted.` },
      },
    }),
    flowPart([{ label: "Test sentence", value: PP_DEFAULT }], ppFlowDef, PP_FLOW_LABELS, FLOW_BODIES),
    stepPart("step", ppStepper, ppSteps().map((s, i) => ({ ...s, body: STEP_BODIES[i] }))),
    examPart(
      oldCards("exam-perplexity"),
      textItem(items[1], {
        0: { label: "Sentence probability, then perplexity (2 numbers)", expected: [f.three.product, f.three.pp], steps: [`Multiply: ${D.probs.map(plain).join(" x ")} = ${plain(f.three.product)}.`, `Take the inverse to the power 1/${int(D.probs.length)}.`] },
        1: { label: "Perplexity of four words at 0.25", expected: f.four, steps: ["Every factor is 1/4, so the root cancels the power."] },
        2: { label: "H in bits", expected: f.three.bits, steps: ["H = log2 of the perplexity."] },
      }),
      oldCards("var-tfidf-ngrams-3"),
      textItem(items[2]),
    ),
    textTrainer(subject.trainer, {
      "Worked numeric": `With markers the four probabilities are ${fl(f.like).join(", ")}. P(sentence) = ${plain(f.like.prob)}. PP = $${plain(f.like.prob)}^{-1/${int(f.like.N)}}$ = ${plain(f.like.perplexity)}. With add-one smoothing and V = ${int(f.V)}, P(AI | love) = (0 + 1) / (1 + ${int(f.V)}) = ${plain(1 / (1 + f.V))}.`,
      Conclusion: `On this sentence the model is about as unsure as a ${plain(f.like.perplexity, 1)}-sided die. Report perplexity on held-out text and with smoothing so that unseen pairs do not give infinity.`,
    }),
  ]);
}
