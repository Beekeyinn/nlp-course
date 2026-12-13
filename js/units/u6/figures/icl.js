// 6.1.4 figure states: in-context learning changes the input, never the weights. Token budget from genai.js; conditioning toy from lm.js (hand-made).
import { PROMPT_CLASSES, promptLogits } from "../../../core/lm.js";
import { maxExamples } from "../../../core/genai.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-1-4.js";
import { subject as shots } from "../text/u6-1-2.js";
import { PROMPT_LEGEND, bar, chip, grp } from "../kit.js";

const B = subject.data.budget;
const TOY = shots.data.toy;
const TOKS = shots.data.tokens; // 6.1.2 budget: instructions, example, query, k
const toy = (demos) => promptLogits(TOY.query, { demos }).probs;
const classBars = (probs) => PROMPT_CLASSES.map((c, i) => bar(c, probs[i], 1, { id: `c${i}` }));

/** Numbers the page text and pitfalls quote. */
export function iclFacts() {
  const fit = maxExamples(B);
  return { zeroTok: TOKS.instructions + TOKS.query, fewTok: TOKS.instructions + TOKS.k * TOKS.example + TOKS.query, fit, used: fit * B.example, left: B.window - B.instructions - B.query - B.reserve - fit * B.example, window: B.window };
}

export function iclStates() {
  const f = iclFacts();
  return [
    {
      legend: [{ t: "example", hue: "demo" }, { t: "query", hue: "query" }, { t: "model weights", cls: "is-off" }],
      rows: [
        { label: "Call 1: examples in the prompt", chips: [chip("two worked examples", "in the prompt", "demo", null, "c1d"), chip(TOY.query, "query", "query", null, "c1q"), chip("answer follows the pattern", "output", "out", "is-win", "c1o")] },
        { label: "Call 2: the examples are gone", chips: [chip(TOY.query, "query", "query", null, "c2q"), chip("back to the default answer", "output", "out", "is-off", "c2o")] },
        { label: "Throughout", chips: [chip("model weights", "unchanged in both calls", null, "is-off", "w")] },
      ],
    },
    {
      legend: [{ t: "setting", cls: "is-on" }],
      rows: [
        { label: "Brown et al. (2020): GPT-3 in three settings", chips: [chip("zero-shot", "instruction only", null, "is-on", "z0"), chip("one-shot", "one example", null, "is-on", "z1"), chip("few-shot", "several examples", null, "is-on", "z2")] },
      ],
    },
    {
      rows: [
        { label: "One example in the prompt", chips: [chip(TOY.query, "input", "demo", "is-win", "t1"), chip(PROMPT_CLASSES.slice(0, 3).join(", "), "label set", "demo", "is-win", "t2")] },
      ],
    },
    {
      rows: [
        {
          label: "Prompt tokens per call, weights unchanged",
          bars: [bar("zero-shot", f.zeroTok, f.fewTok, { id: "z", text: `${f.zeroTok} tokens` }), bar(`${TOKS.k} examples`, f.fewTok, f.fewTok, { id: "f", text: `${f.fewTok} tokens` })],
        },
      ],
    },
    {
      legend: [{ t: "window", cls: "is-on" }],
      rows: [
        { label: `A ${grp(f.window)}-token window: ${B.example}-token examples, ${B.reserve} tokens kept for the answer`, bars: [bar("instructions", B.instructions, f.window, { id: "t-i", text: `${grp(B.instructions)} tokens` }), bar(`${grp(f.fit)} examples`, f.used, f.window, { id: "t-e", text: `${grp(f.used)} tokens` }), bar("query", B.query, f.window, { id: "t-q", text: `${grp(B.query)} tokens` }), bar("answer space", B.reserve, f.window, { id: "t-a", text: `${grp(B.reserve)} tokens` }), bar("left over", f.left, f.window, { id: "t-l", text: `${grp(f.left)} tokens` })] },
        { chips: [chip(`${grp(f.fit)} examples at most`, `floor((${grp(B.window)} − ${B.instructions} − ${B.query} − ${B.reserve}) / ${B.example})`, null, "is-win", "fit")] },
      ],
    },
    {
      legend: PROMPT_LEGEND.slice(0, 3),
      rows: [
        { label: "p(y | query): no examples", bars: classBars(toy([])) },
        { label: "p(y | examples, query): the same weights, a longer input", bars: classBars(toy(TOY.variants[1].demos)) },
      ],
      note: "A hand-made toy for the review The battery died after one hour. Read the direction, not the values.",
    },
  ];
}

export const iclFigure = rowsFigure(() => iclStates());
