// 5.2.1 figure: BERT and RoBERTa. Sizes from js/core/lm.js modelParams; the encoder drawing is the shared architecture SVG.
import { drawArrows, archSvg, frame } from "./common.js";
import { MODEL_PRESETS, modelParams } from "../../../core/lm.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n } from "../kit.js";
import { subject } from "../text/u5-2-1.js";

const D = subject.data;
/** Published sizes, not computed: Devlin et al. 2019 (about 110 million and 340 million). */
export const PUBLISHED = { base: 110e6, large: 340e6 };
const LEGEND = [{ t: "encoder", hue: "enc" }];

export function bertFacts() {
  const base = modelParams({ ...MODEL_PRESETS.bert, ...D.base });
  const large = modelParams({ ...MODEL_PRESETS.bert, layers: D.large.layers, dModel: D.large.dModel, dff: 4 * D.large.dModel, vocab: D.base.vocab });
  return { base, large, headBase: D.base.dModel / D.base.heads, headLarge: D.large.dModel / D.large.heads };
}

const SEQ = ["[CLS]", "the", "cat", "sat", "[SEP]", "it", "slept", "[SEP]"];
const SEG = ["A", "A", "A", "A", "A", "B", "B", "B"];

/** states for beats 0..6. */
export function bertStates() {
  const f = bertFacts();
  const bar = (id, label, v, max, note) => ({ id, label, value: v, max, text: `${n(v)}${note ? ` (${note})` : ""}`, fmt: note ? undefined : (x) => n(x) });
  return [
    {
      legend: LEGEND,
      rows: [{ el: (ctx, info) => {
        const { svg, arrows } = archSvg(["enc"], "Encoder-only: stacked encoder blocks, one output vector per token.");
        if (info.animate) info.later(() => drawArrows(ctx, arrows));
        return frame("Encoder-only model", svg);
      } }],
    },
    {
      rows: [
        { label: "Token embedding", chips: SEQ.map((t, i) => ({ t, cls: i === 0 ? "is-win" : "is-on", sub: i === 0 ? "feeds the classifier" : "" })) },
        { label: "+ segment embedding", chips: SEG.map((t) => ({ t, cls: "is-on", sub: "" })) },
        { label: "+ position embedding", chips: SEQ.map((_, i) => ({ t: String(i), cls: "is-on", sub: "" })) },
      ],
      note: "The three rows are added, slot by slot, into one input vector per token.",
    },
    {
      rows: [
        { label: "Masked language modelling", chips: [...D.maskedExample.text.replace("[MASK].", "").trim().split(" ").map((t) => ({ t, cls: "is-on" })), { t: "[MASK]", sub: "hidden", cls: "is-new", hue: "enc" }, { t: D.maskedExample.answer, sub: "prediction", cls: "is-win", fx: "tag" }] },
        { label: "Next-sentence prediction: does B follow A?", chips: [{ t: "A: the cat sat", cls: "is-on" }, { t: "B: it slept", sub: "follows A: yes", cls: "is-win" }, { t: "B: stocks fell", sub: "follows A: no", cls: "is-miss" }] },
      ],
    },
    {
      rows: [
        { label: "Classification reads the [CLS] vector", chips: [{ t: "[CLS]", cls: "is-win", hue: "enc" }, { t: "class label", cls: "is-new" }] },
        { label: "Tagging reads every token vector", chips: ["the", "cat", "sat"].map((t, i) => ({ t, sub: ["DET", "NOUN", "VERB"][i], cls: "is-on", hue: "enc" })) },
        { label: "Question answering marks a span", chips: [{ t: "start", sub: "pointer", cls: "is-win" }, { t: "end", sub: "pointer", cls: "is-win" }] },
      ],
    },
    {
      rows: [
        {
          label: "Parameters by the formula (attention + feed-forward + embeddings)",
          bars: [
            bar("base", `BERT-base: ${n(D.base.layers)} layers, d = ${n(D.base.dModel)}, ${n(D.base.heads)} heads`, f.base.total, f.large.total),
            bar("large", `BERT-large: ${n(D.large.layers)} layers, d = ${n(D.large.dModel)}, ${n(D.large.heads)} heads`, f.large.total, f.large.total),
          ],
        },
      ],
      note: `Published: about ${n(PUBLISHED.base / 1e6)} million and ${n(PUBLISHED.large / 1e6)} million. Each head is ${n(f.headBase)} wide in base, ${n(f.headLarge)} in large.`,
    },
    {
      rows: [
        { label: "Limits", chips: [{ t: `${n(D.maxTokens)} tokens at most`, cls: "is-miss" }, { t: "no text generation", cls: "is-miss" }, { t: "[MASK] mismatch", cls: "is-miss" }, { t: "weak signal per pass", cls: "is-miss" }] },
      ],
    },
    {
      rows: [
        {
          table: {
            caption: "BERT against RoBERTa",
            head: ["", "BERT", "RoBERTa"],
            rows: [
              ["Architecture", "encoder-only", "the same"],
              ["Masking", "fixed once", "dynamic: a fresh mask each time"],
              ["Next-sentence task", "used", "dropped"],
              ["Data and training", "baseline", "more data, longer, larger batches"],
            ],
          },
        },
      ],
    },
  ];
}

export const bertFigure = rowsFigure(() => bertStates());
