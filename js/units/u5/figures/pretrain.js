// 5.1.1 figure: pretraining then fine-tuning. Sizes come from js/core/lm.js modelParams and loraSummary.
import { loraSummary, modelParams } from "../../../core/lm.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n, pct } from "../kit.js";
import { subject } from "../text/u5-1-1.js";

const D = subject.data;
const HEAD_CLASSES = 2;
const LEGEND = [{ t: "pretraining", hue: "pre" }, { t: "adaptation", hue: "ft" }, { t: "frozen", hue: "frozen" }, { t: "trained", hue: "train" }];

export function pretrainFacts() {
  const m = modelParams(D.model);
  const d = D.model.dModel;
  const head = d * HEAD_CLASSES + HEAD_CLASSES;
  const lora = loraSummary({ d, k: d, r: 8, targets: 2, layers: D.model.layers }).total;
  return { m, head, lora, quoted: 110e6 };
}

const num = (id, label, v, max) => ({ id, label, value: v, max, text: n(v), fmt: (x) => n(x) });

const table = (caption, head, rows) => ({ table: { caption, head, rows } });

/** states for beats 0..6. */
export function pretrainStates() {
  const f = pretrainFacts();
  const m = f.m;
  const sentence = ["The", "cat", "sat", "on", "the"];
  return [
    {
      legend: LEGEND,
      rows: [
        { label: "Pretraining: one model from unlabelled text", chips: [{ t: "books, web text, code", sub: "huge, unlabelled", cls: "is-on", hue: "pre" }, { t: "model θ0", sub: "general language", cls: "is-win", hue: "pre" }] },
        { label: "Adaptation: one small step per task", chips: [{ t: "sentiment", hue: "ft", cls: "is-on" }, { t: "NER", hue: "ft", cls: "is-on" }, { t: "question answering", hue: "ft", cls: "is-on" }] },
      ],
    },
    {
      rows: [
        { label: "Hide a word", chips: [...sentence.map((t) => ({ t, cls: "is-on" })), { t: "[MASK]", sub: "hidden", cls: "is-new", hue: "pre" }] },
        { label: "The label is read from the same text", chips: [{ t: "mat", sub: "target, already in the text", cls: "is-win", fx: "tag" }] },
      ],
      note: "Hide the word, then read the target from the same sentence.",
    },
    {
      legend: LEGEND,
      rows: [
        { label: "Fine-tuning: every box is trained", chips: [{ t: "embeddings", sub: "trained", hue: "train", cls: "is-on" }, { t: `blocks 1 to ${n(D.model.layers)}`, sub: "trained", hue: "train", cls: "is-on" }, { t: "task head", sub: "new, trained", hue: "train", cls: "is-new" }] },
        { label: "The five steps", chips: D.steps.map((t, i) => ({ t, sub: `step ${i + 1}`, cls: "is-on", hue: "ft" })) },
        { label: "Learning rate", chips: [{ t: `η = ${D.lr.toExponential(0)}`, sub: "small step", cls: "is-on" }] },
      ],
    },
    {
      legend: LEGEND,
      rows: [
        {
          label: `Numbers trained, out of ${n(m.total)} in BERT-base`,
          bars: [
            { ...num("fe", "Feature extraction: new head only", f.head, m.total), text: `${n(f.head)} (${pct(f.head / m.total)})`, fmt: undefined },
            { ...num("lora", "LoRA: query and value, r = 8", f.lora, m.total), text: `${n(f.lora)} (${pct(f.lora / m.total)})`, fmt: undefined },
            num("full", "Full fine-tuning: every weight", m.total, m.total),
          ],
        },
      ],
      note: "Each bar counts the numbers that are updated; the rest stay frozen.",
    },
    {
      rows: [
        { label: "Labelled examples needed (no numbers: only the order)", chips: [{ t: "from scratch", sub: "millions", cls: "is-miss" }, { t: "from a checkpoint", sub: "thousands", cls: "is-win" }] },
        { label: "What the checkpoint already knows", chips: ["spelling", "grammar", "many facts"].map((t) => ({ t, cls: "is-on", hue: "pre" })) },
      ],
    },
    {
      legend: [{ t: "per layer", hue: "pre" }, { t: "whole model", hue: "ft" }],
      rows: [
        {
          label: `BERT-base: ${n(D.model.layers)} layers, d = ${n(D.model.dModel)}, feed-forward ${n(D.model.dff)}, vocabulary ${n(D.model.vocab)}`,
          bars: [
            num("attn", "Attention in one layer (4d²)", m.attn, m.total),
            num("ff", "Feed-forward in one layer (2·d·$d_{\\text{ff}}$)", m.ff, m.total),
            num("body", `All ${n(D.model.layers)} layers`, m.body, m.total),
            num("emb", "Embedding table (V·d)", m.emb, m.total),
            num("total", "Total by the formula", m.total, m.total),
          ],
        },
      ],
      note: `${n(m.perLayer)} per layer × ${n(D.model.layers)} layers + ${n(m.emb)} embedding = ${n(m.total)}.`,
    },
    {
      rows: [
        table("Pretraining against fine-tuning", ["", "Pretraining", "Fine-tuning"], [
          ["Data", "unlabelled text", "small labelled set"],
          ["Size", "web scale", "thousands of examples"],
          ["Cost", "weeks, many accelerators", "minutes to hours"],
          ["How often", "once", "per task"],
          ["Learning rate", "high", `small, such as ${D.lr.toExponential(0)}`],
          ["Goal", "general language", "one task"],
        ]),
      ],
    },
  ];
}

export const pretrainFigure = rowsFigure(() => pretrainStates());
