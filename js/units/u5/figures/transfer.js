// 5.1.3 figure: transfer learning. What is reused grows from a vector table to the whole network; sizes from js/core/lm.js modelParams.
import { MODEL_PRESETS, modelParams } from "../../../core/lm.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n, pct } from "../kit.js";
import { subject } from "../text/u5-1-3.js";

const S = subject.data.strategies;

/** states for beats 0..4. */
export function transferStates() {
  const m = modelParams(MODEL_PRESETS.bert);
  const nest = (t, sub, cls) => ({ t, sub, cls: `is-on ${cls ?? ""}`.trim() });
  return [
    {
      rows: [
        { label: "Transfer learning: the idea", chips: [nest("reuse what one task learned as the start of another", "the idea", "is-new")] },
        { label: "Fine-tuning: one method", chips: [nest("keep training on the new task", S[1].trains)] },
        { label: "LoRA: a parameter-efficient way to fine-tune", chips: [nest("train a small added update", S[2].trains)] },
      ],
    },
    {
      legend: [{ t: "reused part", hue: "train" }],
      rows: [
        {
          label: "What was reused, in numbers (BERT-base sizes)",
          bars: [
            { id: "vec", label: "Word vectors only (Word2Vec era)", value: m.emb, max: m.total, text: `${n(m.emb)} (${pct(m.emb / m.total, 1)} of the model)`, fmt: undefined },
            { id: "net", label: "The whole pretrained network", value: m.total, max: m.total, text: n(m.total), fmt: (x) => n(x) },
          ],
        },
        { label: "Both feed a task head", chips: [{ t: "task head", sub: "new, small", cls: "is-new", hue: "train" }] },
      ],
      note: "Bars count the numbers reused: the vector table first, then the whole network.",
    },
    {
      rows: S.map((x) => ({ label: x.name, chips: [{ t: `trains: ${x.trains}`, cls: "is-on", hue: "train" }, { t: x.bestWhen, sub: "best when", cls: "is-win" }] })),
    },
    {
      rows: [
        { label: "Wide overlap between source and target text", chips: [{ t: "news to news reviews", sub: "transfer helps", cls: "is-win" }] },
        { label: "Thin overlap", chips: [{ t: "news to clinical notes, legal text or Nepali", sub: "thin overlap", cls: "is-miss" }, { t: "continue pretraining on target-domain text", sub: "narrows the gap", cls: "is-new", hue: "pre" }] },
      ],
    },
    {
      legend: [{ t: "kept", hue: "frozen" }, { t: "lost", hue: "loss" }],
      rows: [
        { label: "Full fine-tuning on a narrow task", chips: [{ t: "new task skill", sub: "rises", cls: "is-win" }, { t: "general language", sub: "can fall: forgetting", cls: "is-miss" }] },
        { label: "LoRA: base weights untouched", chips: [{ t: "new task skill", sub: "rises", cls: "is-win" }, { t: "general language", sub: "kept", cls: "is-win" }] },
        { label: "Other guards", chips: ["small learning rate", "few epochs", "frozen layers", "mix in general data"].map((t) => ({ t, cls: "is-on" })) },
      ],
    },
  ];
}

export const transferFigure = rowsFigure(() => transferStates());
