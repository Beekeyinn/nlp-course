// 6.1.2 figure states and Step data: prompt anatomy, zero-shot against few-shot (demonstrations slot in), token budget, toy distribution.
// Numbers: js/core/lm.js promptLogits (hand-made toy), js/core/genai.js promptTokens, maxExamples.
import { PROMPT_CLASSES, promptLogits } from "../../../core/lm.js";
import { maxExamples, promptTokens } from "../../../core/genai.js";
import { T as TEX } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-1-2.js";
import { PROMPT_LEGEND, bar, chip, grp } from "../kit.js";

const D = subject.data;
const TK = D.tokens;
const WEAK = "Explain overfitting.";
const SLOTS = [
  ["role", "You are a technical writing tutor."],
  ["context", "The reader is a first-year engineering student."],
  ["task", "Explain overfitting."],
  ["constraints", "120 words or fewer. No equations."],
  ["format", "Definition, analogy, one ML example."],
];
const tokLabel = (n) => `${grp(n)} tokens`;
const classBars = (probs) => PROMPT_CLASSES.map((c, i) => bar(c, probs[i], 1, { id: `c${i}` }));
const toy = (demos) => promptLogits(D.toy.query, { demos }).probs;

/** Numbers the page text and pitfalls quote. */
export function promptFacts() {
  const base = { instructions: TK.instructions, example: TK.example, query: TK.query };
  const zero = promptTokens(base, 0);
  const few = promptTokens(base, TK.k);
  const fit = maxExamples(TK);
  const [z, two, four] = D.toy.variants.map((v) => promptLogits(D.toy.query, { demos: v.demos }).probs);
  return { zero, few, ratio: few / zero, fit, window: TK.window, reserve: TK.reserve, z, two, four };
}

export function promptStates() {
  const zp = D.zeroShotPrompt;
  const fp = D.fewShotPrompt;
  const base = { instructions: TK.instructions, example: TK.example, query: TK.query };
  const sizes = [0, 2, TK.k];
  const fit = maxExamples(TK);
  return [
    {
      legend: PROMPT_LEGEND.slice(0, 2),
      rows: [
        { label: "What the model reads, and what stays fixed", chips: [chip("instruction", "added", "instr", null, "b-i"), chip("example 1", "added", "demo", null, "b-e1"), chip("example 2", "added", "demo", null, "b-e2"), chip("model weights", "unchanged", null, "is-off", "b-w")] },
        { label: "p(y | x): the query alone", bars: classBars(toy([])) },
        { label: "p(y | instructions, examples, x): two examples added", bars: classBars(toy([0, 1])) },
      ],
    },
    {
      legend: [{ t: "slot of a strong prompt", hue: "instr" }, { t: "weak prompt", cls: "is-miss" }],
      rows: [
        { label: "Weak prompt", chips: [chip(WEAK, "weak prompt", null, "is-miss", "weak")] },
        { label: "Strong prompt: five slots", chips: SLOTS.map(([slot, t]) => chip(t, slot, "instr", null, `slot-${slot}`)) },
      ],
    },
    {
      legend: PROMPT_LEGEND,
      rows: [
        {
          label: "Zero-shot prompt",
          chips: [
            chip(zp.task, "task", "instr", null, "p-task"),
            chip("no examples", "demonstrations", null, "is-off", "p-d0"),
            chip(`Email: ${zp.email}`, "input", "query", null, "p-q"),
            chip(zp.format, "output format", "instr", null, "p-fmt"),
          ],
        },
        { label: "Model output", chips: [chip(zp.output, "output", "out", "is-win", "p-out")] },
      ],
    },
    {
      legend: PROMPT_LEGEND,
      rows: [
        {
          label: "Few-shot prompt",
          chips: [
            chip(fp.instruction, "task", "instr", null, "p-task"),
            ...fp.examples.map((e, i) => chip(`Review: ${e.review} Label: ${e.label}`, `example ${i + 1}`, "demo", null, `p-d${i}`)),
            chip(`Review: ${fp.query} Label:`, "query, left open", "query", null, "p-q"),
          ],
        },
        { label: "Model output", chips: [chip(fp.output, "output", "out", "is-win", "p-out")] },
      ],
    },
    {
      rows: [
        {
          label: "The ladder, top rung last. Stop as soon as the output is good enough.",
          chips: [...D.ladder].reverse().map((t, i) => chip(t, `rung ${D.ladder.length - i}`, "instr", null, `rung${D.ladder.length - i}`)).concat([chip("stop here when the output is good enough", "stop", null, "is-win", "stop")]),
        },
      ],
    },
    {
      rows: [
        ...sizes.map((k) => ({ label: `${k} example${k === 1 ? "" : "s"}`, bars: [bar("prompt", promptTokens(base, k), TK.window, { id: "n", fmt: tokLabel })] })),
        { label: `${fit} examples, the most that fit`, bars: [bar("prompt", promptTokens(base, fit), TK.window, { id: "n", fmt: tokLabel })] },
      ],
      note: `Every bar is drawn against the ${grp(TK.window)}-token window. ${grp(TK.reserve)} tokens stay free for the answer.`,
    },
    {
      legend: [{ t: "failure", cls: "is-miss" }],
      rows: [
        {
          label: "Failure modes",
          chips: [
            chip("ambiguous labels", "failure", null, "is-miss"),
            chip("examples in another format", "failure", null, "is-miss"),
            chip("unbalanced examples", "failure", null, "is-miss"),
            chip("order effects", "failure", null, "is-miss"),
            chip("conflicting constraints", "failure", null, "is-miss"),
            chip("no output format or check", "failure", null, "is-miss"),
          ],
        },
      ],
    },
    {
      rows: D.toy.variants.map((v) => ({ label: v.label, bars: classBars(toy(v.demos)) })),
      note: "A hand-made toy for the review The battery died after one hour. Read the direction, not the values.",
    },
  ];
}

export const promptFigure = rowsFigure(() => promptStates());

/** Step part: the token budget, one line at a time. */
export function tokenSteps() {
  const base = { instructions: TK.instructions, example: TK.example, query: TK.query };
  const zero = promptTokens(base, 0);
  const few = promptTokens(base, TK.k);
  const fit = maxExamples(TK);
  const row = (label, bars) => [{ label, bars }];
  const b = (label, value, id = label) => bar(label, value, TK.window, { id, fmt: tokLabel });
  return [
    {
      label: "Zero-shot: instructions and query",
      caption: `${TK.instructions} instruction tokens plus a ${TK.query}-token query give ${zero} tokens.`,
      latex: TEX`n_{\text{prompt}}=${TK.instructions}+0\times${TK.example}+${TK.query}=${zero}`,
      values: { instructions: String(TK.instructions), query: String(TK.query), "zero-shot prompt": String(zero) },
      highlight: "zero-shot prompt",
      rows: row("Tokens in the prompt", [b("instructions", TK.instructions), b("query", TK.query)]),
    },
    {
      label: `Add ${TK.k} examples`,
      caption: `Each example costs ${TK.example} tokens, so ${TK.k} examples add ${TK.k * TK.example}.`,
      latex: TEX`k\,n_{\text{example}}=${TK.k}\times${TK.example}=${TK.k * TK.example}`,
      values: { examples: String(TK.k), "tokens per example": String(TK.example), "example tokens": String(TK.k * TK.example) },
      highlight: "example tokens",
      rows: row("Tokens in the prompt", [b("instructions", TK.instructions), b(`${TK.k} examples`, TK.k * TK.example), b("query", TK.query)]),
    },
    {
      label: "Total with examples",
      caption: `${TK.instructions} + ${TK.k * TK.example} + ${TK.query} = ${few} tokens.`,
      latex: TEX`n_{\text{prompt}}=${TK.instructions}+${TK.k}\times${TK.example}+${TK.query}=${few}`,
      values: { "few-shot prompt": String(few) },
      highlight: "few-shot prompt",
      rows: row("Tokens in the prompt", [b("zero-shot", zero), b(`${TK.k}-shot`, few)]),
    },
    {
      label: "Compare the two",
      caption: `${few} / ${zero} = ${few / zero}: the prompt is ${few / zero} times longer.`,
      latex: TEX`\dfrac{${few}}{${zero}}=${few / zero}`,
      values: { "zero-shot": String(zero), [`${TK.k}-shot`]: String(few), ratio: String(few / zero) },
      highlight: "ratio",
      rows: row("Tokens in the prompt", [b("zero-shot", zero), b(`${TK.k}-shot`, few)]),
    },
    {
      label: "How many examples fit",
      caption: `The window is ${grp(TK.window)} tokens and ${TK.reserve} stay free for the answer, so ${grp(TK.window - TK.instructions - TK.query - TK.reserve)} tokens remain for examples: ${fit} fit.`,
      latex: TEX`k_{\max}=\left\lfloor\dfrac{${TK.window}-${TK.instructions}-${TK.query}-${TK.reserve}}{${TK.example}}\right\rfloor=${fit}`,
      values: { "tokens left for examples": grp(TK.window - TK.instructions - TK.query - TK.reserve), "largest k": String(fit) },
      highlight: "largest k",
      rows: row("The window", [b("instructions", TK.instructions), b(`${fit} examples`, fit * TK.example), b("query", TK.query), b("reserved for the answer", TK.reserve)]),
    },
  ];
}
