// 2.4.2 Word2Vec: CBOW and skip-gram: window figure, data flow on a typed sentence, pair-by-pair stepper, old and text-file exam items, trainer.
import { sgnsUpdate } from "../core/embeddings.js";
import { W2V_FLOW_LABELS, w2vFacts, w2vFigure, w2vFlowDef, w2vStepper, w2vSteps } from "../units/u2/figures/embed.js";
import { bullets, examPart, f4, flowItem, flowPart, int, join, mountSubject, oldCards, plain, stepPart, textItem, textTrainer, theoryOf } from "../units/u2/kit.js";
import { subject } from "../units/u2/text/u2-4-2.js";

export { glossary } from "../modules/embeddings/content.js";

export const css = true;

const vec = (v) => `[${v.map((x) => f4(x)).join(", ")}]`;
const FLOW_BODIES = [
  "Pick the centre word; its index is its row number.",
  "Read that row of E.",
  "Read the candidate context word's row of U.",
  "Take the dot product of the two rows.",
  "Pass the score through the sigmoid.",
];

export function mount(root, ctx) {
  const f = w2vFacts();
  const D = subject.data;
  const items = subject.exam;
  const { e, uPos, uNeg, lr } = D.sgns;
  const r = sgnsUpdate(e, uPos, [uNeg], lr);
  const g = [r.probs[0] - 1, r.probs[1]];
  const pairs = f.sat.map((c) => `(sat, ${c})`).join(", ");
  const flow = flowPart([{ label: "Sentence", value: D.sentences[0] }], w2vFlowDef, W2V_FLOW_LABELS, FLOW_BODIES);
  // the flow item's pitfall sits on the Row of U beat
  flow.beats[2].pitfalls = flowItem(subject).pitfalls;
  mountSubject(root, ctx, subject, "Word2Vec learns a vector for every word by training a tiny model to predict a word from its neighbours, or the neighbours from a word.", [
    theoryOf(subject, w2vFigure, {
      points: bullets(subject, {
        1: {
          2: () => `In the fox sentence, CBOW takes ${join(f.fox)} and predicts fox.`,
          3: () => `Skip-gram takes fox and predicts ${join(f.fox)}.`,
        },
        2: {
          0: () => `A window of C words on each side gives a window of 2C + 1 words, so C = ${int(f.C)} gives ${int(f.win)}.`,
          1: () => `In ${D.targets.sat}, target sat with C = ${int(f.C)} has context ${f.sat.join(", ")}.`,
          2: () => `Skip-gram makes the pairs ${pairs}.`,
        },
        3: {
          0: () => `For the ${int(f.cbow)}-word sentence ${D.targets.sat}, window 1 gives ${int(f.p1)} skip-gram pairs and window 2 gives ${int(f.p2)}.`,
          1: () => `CBOW makes one example per target, ${int(f.cbow)}.`,
        },
      }),
      pitfalls: {
        2: { 0: () => `Window ${int(f.C)} means ${int(f.C)} on each side. C counts words on each side of the target, so the window holds 2C + 1 = ${int(f.win)} words. A target at the edge of a sentence has fewer context words. Listing only cat and on for sat is a window of one word each side, not ${int(f.C)}: a window of ${int(f.C)} gives ${int(f.sat.length)} context words, ${f.sat.join(", ")}.` },
      },
    }),
    flow,
    stepPart("step", w2vStepper, w2vSteps()),
    examPart(
      textItem(items[0], {
        0: { label: "Skip-gram pairs, then CBOW examples (2 numbers)", expected: [f.p2, f.cbow], steps: [`Window ${int(f.C)}: ${int(f.p2)} pairs.`, "CBOW makes one example per target word."] },
        1: { label: "Window length", expected: f.win, steps: ["2C + 1."] },
      }),
      oldCards("pb-embeddings-09"),
      textItem(items[1]),
    ),
    textTrainer(subject.trainer, {
      "Worked numeric": `Scores e·u₊ = ${plain(r.scores[0])} and e·u₋ = ${plain(r.scores[1])}. Probabilities σ(${plain(r.scores[0])}) = ${f4(r.probs[0])} and σ(${plain(r.scores[1])}) = ${f4(r.probs[1])}. Loss J = -ln ${f4(r.probs[0])} - ln(1 - ${f4(r.probs[1])}) = ${f4(r.loss)}. The gradient on e is ${f4(g[0])} u+ + ${f4(g[1])} u- = ${vec(r.gE)}; with learning rate ${plain(lr)}, e moves to ${vec(r.e)}.`,
    }),
  ]);
}
