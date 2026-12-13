// 6.1.1 figure states: predictive against generative, next-token training, the generation loop, temperature, top-k and top-p, context window.
// Numbers: js/core/genai.js (tempSoftmax, topK, topP). Logits and next-token table come from the text file's data.
import { tempSoftmax, topK, topP } from "../../../core/genai.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-1-1.js";
import { STATUS_LEGEND, bar, chip, f2, f4 } from "../kit.js";

const D = subject.data;
const WORDS = D.nextToken.probs.map(([w]) => w);
const P = D.nextToken.probs.map(([, p]) => p);

// cumulative best-first mass after each token, to say where top-p stops
const cumulative = (probs) => {
  let c = 0;
  return probs.map((p) => (c += p));
};

// kept tokens first (is-win), then the cut ones (is-off); sub = probability after renormalising, or "cut"
const keptRow = (cut) => [
  ...cut.keep.map((i) => chip(WORDS[i], f4(cut.probs[i]), null, "is-win", `k|${WORDS[i]}`)),
  ...P.map((_, i) => i).filter((i) => !cut.keep.includes(i)).map((i) => chip(WORDS[i], "cut", null, "is-off", `k|${WORDS[i]}`)),
];

export function generativeStates() {
  const k = 2;
  const p = 0.9;
  const byK = topK(P, k);
  const byP = topP(P, p);
  const cum = cumulative(P);
  const trueIdx = 0;
  return [
    {
      rows: [
        { label: "Predictive: P(y | x)", chips: [chip("Your invoice is overdue. Pay today.", "input x"), chip("Spam", "one label y", null, "is-win")] },
        { label: "Generative: P(x | context)", chips: [chip("Write a reply to this email.", "prompt"), chip("Thanks for your note. I will send the file by Friday.", "new text", null, "is-new")] },
      ],
    },
    {
      rows: [
        { label: `Context: ${D.nextToken.context} ...`, bars: WORDS.map((w, i) => bar(w, P[i], 1, { id: `p|${w}` })) },
        { chips: [chip(WORDS[trueIdx], "true next word", null, "is-win")] },
      ],
      note: `Cross-entropy for the true word ${WORDS[trueIdx]} is −ln ${f2(P[trueIdx])} = ${f4(-Math.log(P[trueIdx]))}.`,
    },
    {
      rows: [
        { label: "Each pass", chips: [chip("prompt", "text"), chip("tokenizer", "ids"), chip("embeddings", "vectors"), chip("Transformer", "hidden states"), chip("softmax", "probabilities"), chip("sampling", "one token", null, "is-new")] },
        { chips: [chip("append the token to the prompt, then repeat", "the loop", null, "is-on")] },
      ],
    },
    {
      rows: D.temperatures.map((T) => ({ label: `T = ${T}`, bars: tempSoftmax(D.logits, T).map((q, i) => bar(`token ${i + 1} (logit ${D.logits[i].toFixed(1)})`, q, 1, { id: `t${i}` })) })),
      note: "Same logits, three temperatures.",
    },
    {
      legend: [{ t: "kept", cls: "is-win" }, { t: "cut", cls: "is-off" }],
      rows: [
        { label: "All tokens, best first", bars: WORDS.map((w, i) => bar(w, P[i], 1, { id: `p|${w}` })) },
        { label: `Top-k, k = ${k}`, hint: `Keeps ${f4(byK.mass)} of the probability, then renormalises.`, chips: keptRow(byK) },
        { label: `Top-p, p = ${p}`, hint: `Cumulative ${cum.slice(0, byP.keep.length).map(f2).join(", ")}: stop once it reaches ${p}.`, chips: keptRow(byP) },
      ],
    },
    {
      rows: [
        { label: "The window holds", chips: [chip("system prompt", "instructions", "instr"), chip("examples", "demonstrations", "demo"), chip("question", "query", "query"), chip("room for the answer", "reserved", null, "is-off")] },
        { label: "A longer text", chips: [chip("first part", "inside the window", null, "is-win"), chip("the rest", "outside", null, "is-off")] },
      ],
      legend: [{ t: "instruction", hue: "instr" }, { t: "example", hue: "demo" }, { t: "query", hue: "query" }],
    },
    {
      legend: STATUS_LEGEND.slice(0, 2),
      rows: [{ label: "A fluent answer", chips: [chip("The review deadline is 14 days.", "answer", null, "is-on"), chip("fluent", "text", null, "is-win"), chip("not supported by the handbook", "unsupported", null, "is-miss")] }],
    },
  ];
}

export const generativeFigure = rowsFigure(() => generativeStates());
