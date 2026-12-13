// 3.4.2 figure: encoder reads, the context vector is handed over, the decoder writes. Rows states over the toy LSTM run of calc.js.
import { encdecFacts } from "../calc.js";
import { f4, plain } from "../kit.js";
import { sceneFigure } from "./scene.js";

const chip = (t, o = {}) => ({ t, ...o });
const SUB = ["₁", "₂", "₃"];

export function encdecStates() {
  const { enc, ctx, dec, xs, decXs, context: c } = encdecFacts();
  const m = enc.length;
  const hc = (r) => `h ${f4(r.h)}, C ${f4(r.c)}`;
  const bars = (label, n) => ({
    label,
    bars: [
      { id: `in${n}`, label: "input tokens", value: n, max: c.longInput, text: `${n} tokens` },
      { id: `cx${n}`, label: "context numbers", value: c.size, max: c.longInput, text: `${c.size} numbers` },
    ],
  });
  return [
    {
      legend: [{ t: "reads the input", cls: "is-on" }, { t: "hands over", cls: "is-win" }, { t: "writes the output", cls: "is-new" }],
      rows: [{ label: "Three components, left to right", chips: [chip("encoder", { sub: "reads the input", cls: "is-on" }), chip("context vector", { sub: "the bridge", cls: "is-win" }), chip("decoder", { sub: "writes the output", cls: "is-new" })] }],
      note: "The encoder passes one vector across; the decoder starts from it.",
    },
    {
      rows: [
        { label: "The encoder reads one token at a time", chips: enc.map((r, i) => chip(`x${SUB[i]} = ${plain(xs[i])}`, { sub: hc(r), cls: i === m - 1 ? "is-win" : "is-on" })) },
        { label: "Per-step outputs", chips: enc.slice(0, -1).map((_, i) => chip(`output${SUB[i]}`, { sub: "discarded", cls: "is-off" })) },
      ],
      note: `Only the last pair, h ${f4(ctx.h)} and C ${f4(ctx.c)}, is kept.`,
    },
    {
      rows: [
        { label: "Context vector (h, C)", chips: [chip(f4(ctx.h), { sub: "hidden state h", cls: "is-win" }), chip(f4(ctx.c), { sub: "cell state C", cls: "is-win" })] },
        bars(`Input of ${c.shortInput} tokens`, c.shortInput),
        bars(`Input of ${c.longInput} tokens`, c.longInput),
      ],
      note: `With nₕ = ${c.nh} the context has ${c.size} numbers for both inputs.`,
    },
    {
      rows: [
        { label: "Decoder step 1 starts from the context", chips: [chip(`(${f4(ctx.h)}, ${f4(ctx.c)})`, { sub: "context", cls: "is-win" }), chip(plain(decXs[0]), { sub: "first input", cls: "is-on" }), chip(`h′ ${f4(dec[0].h)}`, { sub: `C′ ${f4(dec[0].c)}`, cls: "is-new" })] },
        { label: "Each step's chosen token is the next input", chips: decXs.map((x, i) => chip(`step ${i + 1}: input ${plain(x)}`, { sub: hc(dec[i]), cls: "is-new" })) },
      ],
      note: "Each decoder step takes the previous token and the previous states.",
    },
    {
      rows: [
        {
          label: "Encoder, then decoder",
          table: {
            caption: "One pass of the toy LSTM",
            head: ["step", "input", "h", "C"],
            rows: [...enc.map((r, i) => [`encoder ${i + 1}`, plain(xs[i]), f4(r.h), f4(r.c)]), ...dec.map((r, i) => [`decoder ${i + 1}`, plain(decXs[i]), f4(r.h), f4(r.c)])],
          },
        },
      ],
      note: `The decoder's first step reads the last encoder pair (${f4(ctx.h)}, ${f4(ctx.c)}).`,
    },
    {
      rows: [
        { label: "Encoder module", chips: [chip("embedded inputs", { cls: "is-on" }), chip("LSTM", { sub: "returns only (h, C)", cls: "is-on" })] },
        { label: "Decoder module", chips: [chip("(h, C) from the encoder", { cls: "is-win" }), chip("LSTM", { sub: "one token at a time", cls: "is-new" }), chip("linear layer", { sub: "scores the next word", cls: "is-new" }), chip("cross-entropy", { sub: "the loss", cls: "is-sub" })] },
      ],
      note: "The encoder returns two tensors; the decoder is built from them.",
    },
    {
      legend: [{ t: "grows with the input", cls: "is-on" }, { t: "stays fixed", cls: "is-win" }],
      rows: [
        { label: "Input length", bars: [c.shortInput, c.longInput].map((n) => ({ id: `len${n}`, label: `${n} tokens`, value: n, max: c.longInput, text: `${n}` })) },
        { label: "Context size", bars: [c.shortInput, c.longInput].map((n) => ({ id: `ctx${n}`, label: `${n} tokens`, value: c.size, max: c.longInput, text: `${c.size}` })) },
      ],
      note: `The input grows from ${c.shortInput} to ${c.longInput} tokens; the context stays at ${c.size} numbers.`,
    },
    {
      rows: [
        { label: "Tasks with a different output length", chips: ["machine translation", "conversational AI", "text summarisation", "question answering", "speech recognition", "text to speech"].map((t) => chip(t, { cls: "is-on" })) },
        { label: "Same pattern each time", chips: [chip("input sequence", { cls: "is-on" }), chip("context vector", { cls: "is-win" }), chip("output sequence", { sub: "any length", cls: "is-new" })] },
      ],
      note: "Each task encodes one sequence and decodes another of a different length.",
    },
  ];
}

export const encdecFigure = sceneFigure(() => encdecStates());
