// Data-flow figures for Unit 1: pipeline (1.1.2) and BPE loop (1.2.2) reuse the old module's specs; the toy input sits above the diagram.
import { bpeEncode } from "../../../core/preprocessing.js";
import { h } from "../../../ui/dom.js";
import { rangeField } from "../../../ui/forms.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { createBpeModel } from "../../../modules/preprocessing/bpe-model.js";
import { DEFAULT_SENTENCE } from "../../../modules/preprocessing/data.js";
import { bpeSpec, pipelineSpec } from "../../../modules/preprocessing/flows.js";
import { capField } from "../../../modules/preprocessing/parts.js";

/** Beat labels, one per data-flow step (hand-written; the captions carry the live numbers). */
export const PIPELINE_LABELS = ["Raw text", "Tokenize", "Stem", "Tag", "Lemmatize", "Normalised tokens"];
/** One procedural line per step, same order as the labels. */
export const PIPELINE_BODIES = [
  "The raw string enters as one run of characters.",
  "Split the string into word and punctuation tokens.",
  "Strip endings from each word by fixed rules; no tag is needed.",
  "Give each token a part of speech: lexicon lookup first, then suffix rules.",
  "Use the tag to look each word up and return its dictionary form.",
  "Collect (token, stem, lemma) for each word and pass it on.",
];
export const BPE_BODIES = [
  "Start from the word counts of the training text.",
  "Write each word as single characters plus an end marker.",
  "Count every adjacent symbol pair, weighted by word count.",
  "Choose the pair with the highest count.",
  "Replace that pair by one new symbol in every word.",
  "Recount the pairs and merge again until the merge budget is used.",
  "The vocabulary is the symbols left; the merge list keeps the order.",
  "Encode a new word by applying the merges in order.",
];
export const BPE_LABELS = ["The corpus", "Split with an end marker", "Count the pairs", "Pick the most frequent", "Merge everywhere", "Repeat", "Vocabulary and merge list", "Encode a new word"];

export const pipelineSteps = (text = DEFAULT_SENTENCE) => pipelineSpec().steps({ text });

export function pipelineFlow(host, api) {
  let state = { text: DEFAULT_SENTENCE };
  const root = h("div");
  let fig = null;
  const field = capField("Sentence", state.text, (text) => {
    state = { text };
    fig?.controller.update(state);
  }, { wide: true });
  host.append(h("div", { class: "ctl-row" }, field.el), root);
  fig = dataflowFigure({ ...pipelineSpec(), state })(root, api);
  return { ...fig, destroy: () => (fig.destroy(), root.remove()) };
}

const bpeState = (model) => {
  const v = model.view();
  return { ...v, encoded: v.state.word ? bpeEncode(v.state.word, v.merges, v.opts) : [] };
};

export const bpeSteps = () => bpeSpec().steps(bpeState(createBpeModel(null)));

export function bpeFlow(host, api) {
  const model = createBpeModel(null);
  const root = h("div");
  let fig = null;
  const refresh = () => fig?.controller.update(bpeState(model));
  const trace = rangeField("Merge to trace", { min: 1, max: Math.max(model.view().total, 1), step: 1, value: 1 }, (n) => {
    model.st.set({ trace: n });
    refresh();
  });
  const corpus = capField("Corpus (word*count)", model.st.get().corpus, (c) => {
    model.st.set({ corpus: c });
    const v = model.view();
    trace.input.max = String(Math.max(v.total, 1));
    trace.set(Math.max(v.n, 1));
    refresh();
  }, { wide: true });
  host.append(h("div", { class: "ctl-row" }, corpus.el, trace.el), root);
  fig = dataflowFigure({ ...bpeSpec(), state: bpeState(model) })(root, api);
  return { ...fig, destroy: () => (fig.destroy(), root.remove()) };
}
