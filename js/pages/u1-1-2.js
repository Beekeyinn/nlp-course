// 1.1.2 The NLP pipeline: theory on one sentence, then the same chain as a data-flow animation you can edit.
import { PIPELINE_BODIES, PIPELINE_LABELS, pipelineFlow, pipelineSteps } from "../units/u1/figures/flows.js";
import { pipelineFacts, pipelineFigure } from "../units/u1/figures/pipeline.js";
import { int, join, mountSubject, stepPart, theoryPart } from "../units/u1/kit.js";
import { porterStem } from "../core/preprocessing.js";
import { subject } from "../units/u1/text/u1-1-2.js";

export const css = true;

export function mount(root, ctx) {
  const f = pipelineFacts();
  const punct = f.run.tokens - f.words.length;
  const kept = f.kept.map((r) => r.token.toLowerCase());
  const row = (w) => f.kept.find((r) => r.token.toLowerCase() === w);
  const points = {
    2: () => [
      "Tokenization cuts each sentence into tokens.",
      `${f.sentence} gives ${int(f.words.length)} words and ${punct === 1 ? "a full stop" : `${int(punct)} punctuation marks`}, so ${int(f.run.tokens)} tokens if the dot counts.`,
      "This is the practice sentence used throughout the unit.",
      "The next subject covers tokenization in detail.",
    ],
    4: () => [
      "Stop words are very common function words such as the, were, than and other.",
      `Removing them shrinks the text: the example keeps ${join(kept)}, ${int(kept.length)} of ${int(f.words.length)} words.`,
      `Common lists also contain not, and dropping it can flip a negated phrase such as ${f.neg.slice(-2).join(" ")} to look positive.`,
    ],
    5: () => [
      `Stemming cuts endings by rule: cats becomes ${row("cats").stem}, running becomes ${row("running").stem} and animals becomes ${row("animals").stem}.`,
      `Lemmatization looks each word up and returns a real word, such as ${row("animals").lemma}.`,
      "A lemmatizer needs the part of speech, so a tagger often runs first.",
      "Details are in 1.2.3.",
    ],
  };
  const steps = pipelineSteps().map((st, i) => ({ ...st, body: PIPELINE_BODIES[i] }));
  mountSubject(root, ctx, subject, "A pipeline is a chain: each step's output is the next step's input, so an early mistake reaches everything after it.", [
    theoryPart(subject, pipelineFigure, {
      points,
      pitfalls: { 0: { 1: () => `Lower-casing before named entity recognition removes capitals such as Apple versus apple, which are strong clues. Stemming before tagging leaves non-words such as ${porterStem("studies").stem} that a tagger cannot read.` } },
    }),
    stepPart("dataflow", pipelineFlow, steps, (_, i) => PIPELINE_LABELS[i]),
  ]);
}
