// 5.3.1 figure: instruction tuning. The loss strip counts tokens of the data pair with js/core/lm.js lmTokens.
import { lmTokens } from "../../../core/lm.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n } from "../kit.js";
import { subject } from "../text/u5-3-1.js";

const P = subject.data.pair;
const LEGEND = [{ t: "instruction and input: no loss", hue: "frozen" }, { t: "response: loss", hue: "train" }];
const OTHERS = [
  { task: "Translate", instruction: "Translate to French.", input: "Good morning.", response: "Bonjour." },
  { task: "Classify", instruction: "Is the review positive or negative?", input: "The case arrived broken.", response: "Negative." },
];

export function instructFacts() {
  const [inst, input, resp] = [lmTokens(P.instruction), lmTokens(P.input), lmTokens(P.response)];
  return { prompt: [...inst, ...input], resp, total: inst.length + input.length + resp.length };
}

/** states for beats 0..5. */
export function instructStates() {
  const f = instructFacts();
  const card = (c) => ({ label: `${c.task}`, chips: [{ t: c.instruction, sub: "instruction", cls: "is-on", hue: "frozen" }, { t: c.input, sub: "input", cls: "is-on", hue: "frozen" }, { t: c.response, sub: "response", cls: "is-win", hue: "train" }] });
  const role = (t, sub, cls) => ({ t, sub, cls: cls ?? "is-on" });
  return [
    {
      rows: [
        { label: "Prompt", chips: [{ t: "Write a poem about rain.", cls: "is-on" }] },
        { label: "Base model: continues the text", chips: [{ t: "Write a poem about snow. Write a poem about wind.", sub: "continues the list", cls: "is-miss" }] },
        { label: "Instruction-tuned model: answers", chips: [{ t: "Soft rain on the roof, the street shines clean.", sub: "answers the request", cls: "is-win", fx: "tag" }] },
      ],
    },
    { rows: [card({ task: "Summarise", ...P }), ...OTHERS.map(card)], note: "Each card splits into instruction, input and response." },
    {
      legend: LEGEND,
      rows: [
        { label: "Tokens of the first example", chips: [...f.prompt.map((t) => ({ t, cls: "is-off", sub: "" })), ...f.resp.map((t) => ({ t, cls: "is-win", sub: "loss", hue: "train" }))] },
        { bars: [{ id: "loss", label: "Tokens that carry the loss", value: f.resp.length, max: f.total, text: `${n(f.resp.length)} of ${n(f.total)}`, fmt: (x) => `${n(x)} of ${n(f.total)}` }] },
      ],
      note: "The usual next-token loss, counted on the response only.",
    },
    {
      rows: [
        { label: "Tasks seen in tuning", chips: ["summarise", "translate", "classify", "answer questions"].map((t) => ({ t, cls: "is-on" })) },
        { label: "A task never seen", chips: [{ t: "rewrite this email politely", sub: "followed", cls: "is-win", fx: "tag" }] },
      ],
    },
    {
      rows: [
        { label: "One conversation, with a role marked by special tokens", chips: [role("[SYSTEM]", "rule or persona"), role("be brief", "system message"), role("[USER]", "request"), role("What is a token?", "user message"), role("[ASSISTANT]", "answer in turn", "is-win")] },
      ],
    },
    {
      rows: [
        { label: "What tuning changes", chips: [{ t: "behaviour and format", sub: "", cls: "is-win" }] },
        { label: "What it barely changes", chips: [{ t: "knowledge", sub: "", cls: "is-off" }, { t: "truthfulness", sub: "", cls: "is-miss" }] },
      ],
    },
  ];
}

export const instructFigure = rowsFigure(() => instructStates());
