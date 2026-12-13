// 4.1.1 limits of recurrence and 4.1.2 the attention mechanism: row figures, one state per beat.
import { dot, softmax } from "../../../core/attention.js";
import { fmt } from "../../../ui/format.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { arrow, barsRow, chain, chipRow, lineRow, matRow, vec } from "./blocks.js";

const SENT = ["The", "cat", "is", "sleepy"];
const steps = (words) => words.map((t, i) => ({ t, sub: `step ${i + 1}` }));

/** 4.1.1; c = c411 values. */
export const limitsFigure = (c) =>
  rowsFigure(() => [
    { note: "Each state is computed from its token and the previous state, one token after another.", rows: [chipRow("Recurrent network, one token per step", chain(steps(["I", "love", "deep", "learning"])))] },
    {
      note: "Same four tokens: four steps in a row, or one step for all of them.",
      rows: [chipRow("Recurrent layer", chain(["1", "2", "3", "4"].map((t) => ({ t: `step ${t}` })))), chipRow("Self-attention layer", [{ t: "all 4 tokens", sub: "one step", cls: "is-win" }])],
    },
    {
      note: "Each step multiplies the signal by λ; the bars show what is left after 10 and 50 steps.",
      legend: [{ t: "gradient (shrinking signal)", hue: "grad" }],
      rows: [
        barsRow("λ = 0.9", [{ label: "after 10 steps", value: c.decayNear, c: "grad" }, { label: "after 50 steps", value: c.decayFar, c: "grad" }]),
        barsRow("λ = 1.1", [{ label: "after 50 steps", value: c.growFar, max: c.growFar, c: "grad", text: fmt(c.growFar, 4) }]),
      ],
    },
    { note: "Each cell is still computed after the previous cell.", rows: [chipRow("LSTM", chain(["cell 1", "cell 2", "cell 3", "cell 4"].map((t) => ({ t, sub: "gated memory" }))))] },
    {
      note: "The encoder compresses the whole source into one fixed vector; the decoder reads only that vector.",
      rows: [chipRow("Encoder to decoder", [...SENT.map((t) => ({ t })), arrow, { t: "one fixed vector", sub: "detail lost", cls: "is-miss" }, arrow, ...["Le", "chat", "dort"].map((t) => ({ t }))])],
    },
    {
      note: `${c.pairs4} scores for 4 tokens (4 × 4), and any two tokens are one step apart.`,
      rows: [matRow("Who can read whom in one layer (1 = directly)", SENT.map(() => SENT.map(() => 1)), { c: "attn", dec: 0, domain: [0, 1], rows: SENT, cols: SENT, caption: "All-to-all links between 4 tokens" })],
    },
  ]);

/** 4.1.2; c = c412 values, ex = lookup example. */
export const lookupFigure = (c, ex) => {
  const s3 = softmax([2, 1, 0]);
  const key = ex.scores.map((_, i) => `key ${i + 1}`);
  return rowsFigure(() => [
    {
      note: "A hard lookup takes one value. A soft lookup takes a share of every value.",
      legend: [{ t: "attention weight", hue: "attn" }],
      rows: [
        barsRow("Hard lookup", ["value 1", "value 2", "value 3"].map((label, i) => ({ label, value: i === 1 ? 1 : 0, c: "attn" }))),
        barsRow("Soft lookup", s3.map((value, i) => ({ label: `value ${i + 1}`, value, c: "attn" }))),
      ],
    },
    {
      note: "Scores become shares with softmax, and the output is the share-weighted blend of the values.",
      legend: [{ t: "attention weight", hue: "attn" }, { t: "value", hue: "v" }],
      rows: [
        barsRow("Weights from scores", c.lookupWeights.map((value, i) => ({ label: `${key[i]} (score ${ex.scores[i]})`, value, c: "attn" }))),
        chipRow("Values", ex.values.map((x) => ({ t: String(x), hue: "v" }))),
        chipRow("Output", [{ t: fmt(c.lookupOutput, 4), hue: "v", cls: "is-win" }]),
      ],
    },
    {
      note: "The output is placed on the number line between the two values.",
      legend: [{ t: "value", hue: "v" }, { t: "output", hue: "ctx" }],
      rows: [lineRow("Values and output", { min: ex.values[0], max: ex.values[1], points: [{ x: ex.values[0], label: String(ex.values[0]), c: "v" }, { x: c.lookupOutput, label: `output ${fmt(c.lookupOutput, 4)}`, c: "ctx" }, { x: ex.values[1], label: String(ex.values[1]), c: "v" }] })],
    },
    {
      note: "Dot product of the query with each key, read off the bars.",
      legend: [{ t: "query", hue: "q" }, { t: "key", hue: "k" }],
      rows: [
        chipRow("Query q", [{ t: vec([1, 0], 0), hue: "q" }]),
        barsRow("Score q · k", [[1, 0], [0.7, 0.7], [0, 1]].map((k) => ({ label: `k = ${vec(k, 1)}`, value: dot([1, 0], k), max: 1, dec: 2 }))),
      ],
    },
    {
      note: "Timeline: attention added to an RNN in 2014, attention alone in 2017.",
      rows: [chipRow("Timeline", chain([{ t: "2014", sub: "attention added to an RNN", cls: "is-new" }, { t: "2017", sub: "attention only: the Transformer", cls: "is-win" }]))],
    },
  ]);
};
