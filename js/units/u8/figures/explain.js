// 8.2.1 figures: why explain, routes, families, plausible vs faithful, attention clue, deletion bars; data flow of an explanation; deletion step-through.
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { plain } from "../../u1/kit.js";
import { D, TOP_WORD, explainFacts } from "../facts/explain.js";
import { bar, box, chip, edge, flowFigure, math, numIn, packet, stageFigure, stepFigure } from "./stage.js";
import { deletion } from "../calc.js";

const d2 = (x) => fmt(x, 2);
const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;

function states() {
  const f = explainFacts();
  const { sentence: s, del, att } = f;
  const words = s.text.split(" ");
  const attBars = (w) => att.names.map((k, i) => bar(`weight on ${k}`, w[i], { d: 2 }));
  return [
    {
      rows: [
        { label: "Input", chips: words.map((w, i) => chip(w, "is-on", "?", `w${i}`)) },
        { label: "Output", chips: [chip(`${s.prediction} ${d2(s.probability)}`, "is-new", "prediction", "pred")] },
      ],
      note: `The model outputs ${s.prediction} ${d2(s.probability)} for the sentence.`,
    },
    {
      rows: [
        {
          grid: {
            id: "routes",
            caption: "Two routes to an explanation",
            head: ["", "Interpretable by design", "Explained after the fact"],
            rows: [
              ["Example", "linear classifier, short rule list", "transformer, an explainer beside it"],
              ["What you read", "the word weights themselves", "scores the explainer produces"],
              ["Scope", "global: the whole model", "local: one prediction"],
            ],
          },
        },
      ],
      note: "Route 1: read the model itself. Route 2: run an explainer beside it.",
    },
    {
      rows: [{ label: "Families of methods", chips: D.families.map((x, i) => chip(x, i < 2 ? "is-new" : "is-on", i === 0 ? "next subject" : i === 1 ? "subject after" : "", `fam${i}`)) }],
      note: "The first two are worked in the next two subjects.",
    },
    {
      rows: [
        {
          grid: {
            id: "pf",
            caption: "Plausible against faithful",
            head: ["", "Faithful", "Not faithful"],
            rows: [
              ["Plausible", { t: "ideal", cls: "is-match", sub: "looks right and is right" }, { t: "dangerous", cls: "is-miss", sub: "looks right, is not" }],
              ["Not plausible", { t: "hard to accept", cls: "is-clip", sub: "right but odd to read" }, { t: "useless" }],
            ],
          },
        },
      ],
    },
    {
      rows: [
        { label: "Weights one", bars: attBars(att.w1) },
        { label: "Weights two", bars: attBars(att.w2) },
        { label: "Output of both", chips: [chip(vec(att.out1), "is-match", "weights one", "o1"), chip(vec(att.out2), "is-match", "weights two", "o2")] },
      ],
      note: `Weights one give ${vec(att.out1)} and weights two give ${vec(att.out2)}.`,
    },
    {
      rows: [
        { bars: [bar("Full text", del.full, { d: 2 }), bar("Without the top word", del.withoutTop, { d: 2 }), bar("Only the top word", del.onlyTop, { d: 2 })] },
        { bars: [bar("Comprehensiveness", f.comprehensiveness, { d: 2, cls: "is-out" }), bar("Sufficiency", f.sufficiency, { d: 2, cls: "is-out" })] },
      ],
      note: `Comprehensiveness = ${d2(del.full)} - ${d2(del.withoutTop)} = ${d2(f.comprehensiveness)}; sufficiency = ${d2(del.full)} - ${d2(del.onlyTop)} = ${d2(f.sufficiency)}.`,
    },
    {
      rows: [{ label: "A language model's written explanation", chips: [chip("prompt", "is-on", "", "p"), chip("answer", "is-on", "generated", "a"), chip("rationale", "is-new", "generated text", "r"), chip("hidden computation", "is-off", "not shown ?", "h")] }],
      note: "Prompt in; answer and written rationale out; the computation stays hidden.",
    },
    {
      rows: [{ label: "A good explanation states", chips: [chip("audience", "is-match", "who it is for", "c1"), chip("scope", "is-match", "local or global", "c2"), chip("method", "is-match", "what was done", "c3"), chip("check", "is-match", "how it was tested", "c4"), chip("limits", "is-miss", "what it cannot show", "c5")] }],
    },
  ];
}

export const explainFigure = stageFigure(states);

// ---- data flow: an explanation and its faithfulness test (authored; the text file has no flow) ----
export const EXPLAIN_FLOW_LABELS = ["Review in", "Model predicts", "Explainer ranks words", "Rationale", "Deletion test", "Two scores"];
const dd = (s) => deletion({ full: s.full, withoutTop: s.without, onlyTop: s.only });

export function explainFlowSpec() {
  const boxes = [
    box("in", "Review text", 0, 0, () => math(T`x=(w_1,\dots,w_n)`, "the input words the model reads.", { review: D.sentence.text })),
    box("model", "Model", 1, 0, (s) => math(T`p(x)=P(\text{negative}\mid x)`, "the probability the model gives to its predicted class.", { "p(x)": s.full })),
    box("expl", "Explainer", 2, 0, () => math(T`r=\text{top-ranked word}`, "any method (attention, gradients, LIME, SHAP) that scores the words; r is its top word.", { method: "an explainer", "top word r": TOP_WORD })),
    box("rat", "Rationale r", 2, 1, () => math(T`r`, "the part of the input the explanation points to.", { "rationale r": TOP_WORD })),
    box("test", "Deletion test", 1, 1, (s) => math(T`p(x\setminus r),\quad p(r)`, "run the model again with r removed, and with only r kept.", { "p(x without r)": s.without, "p(r alone)": s.only })),
    box("out", "Two scores", 0, 1, (s) => math(T`\text{comp}=p(x)-p(x\setminus r),\quad \text{suff}=p(x)-p(r)`, "comp: drop in p when r is removed; suff: drop in p when only r is kept.", { comprehensiveness: dd(s).comprehensiveness, sufficiency: dd(s).sufficiency })),
  ];
  const edges = [
    edge("in", "model", () => "n words"),
    edge("model", "expl", () => "p(x)"),
    edge("expl", "rat", () => "1 word"),
    edge("rat", "test", () => "r"),
    edge("test", "out", () => "2 numbers"),
  ];
  const steps = (s) => [
    { caption: "The review goes into the model as a list of words.", active: ["in"], packets: [packet("in>model", "words")], values: { review: D.sentence.text } },
    { caption: "The model gives the probability of its predicted class for the full text.", active: ["model"], packets: [packet("model>expl", "p(x)")], values: { "p(x)": s.full } },
    { caption: `An explanation method scores every word and names the top one. Here the explainer names "${TOP_WORD}".`, active: ["expl"], packets: [packet("expl>rat", "word scores")], values: { "top word r": TOP_WORD } },
    { caption: "Call that word the rationale r.", active: ["rat"], packets: [packet("rat>test", "r")], values: { "rationale r": TOP_WORD } },
    { caption: "Test the claim: run the model with r removed, then with only r kept.", active: ["test"], packets: [packet("test>out", "p(x∖r), p(r)", "--c-match")], values: { "p(x without r)": s.without, "p(r alone)": s.only } },
    { caption: "Comprehensiveness is the drop when r is removed; sufficiency the drop when only r is kept.", active: ["out"], packets: [], values: { comprehensiveness: dd(s).comprehensiveness, sufficiency: dd(s).sufficiency } },
  ];
  return {
    initial: () => ({ ...D.deletion, without: D.deletion.withoutTop, only: D.deletion.onlyTop }),
    fields: [numIn("P(negative), full text", "full", { min: 0, max: 1, step: 0.01 }), numIn("Without the top word", "without", { min: 0, max: 1, step: 0.01 }), numIn("Only the top word", "only", { min: 0, max: 1, step: 0.01 })],
    spec: { boxes, edges, steps },
  };
}

export const explainFlow = flowFigure(explainFlowSpec());

// ---- step: the deletion test one probability at a time ----
export function explainSteps() {
  const f = explainFacts();
  const { del, comprehensiveness: c, sufficiency: su } = f;
  const words = D.sentence.text.split(" ");
  const sentence = (kind) =>
    words.map((w, i) => {
      const top = w.toLowerCase() === TOP_WORD;
      if (kind === "remove") return top ? chip(w, "is-miss", "removed", `w${i}`) : chip(w, "is-on", "", `w${i}`);
      if (kind === "keep") return top ? chip(w, "is-match", "kept", `w${i}`) : chip(w, "is-clip", "removed", `w${i}`);
      return chip(w, "is-on", "", `w${i}`);
    });
  const full = bar("Full text", del.full, { d: 2 });
  const without = bar("Without the top word", del.withoutTop, { d: 2 });
  const only = bar("Only the top word", del.onlyTop, { d: 2 });
  const row = (kind, bars) => [{ label: `Input words (top word: ${TOP_WORD})`, chips: sentence(kind) }, { bars }];
  return [
    { label: "Full text", caption: "Run the model on the whole review and record the probability of its class.", latex: T`p(x)=${d2(del.full)}`, values: { "p(x)": del.full }, rows: row("full", [full]) },
    { label: "Remove the top word", caption: `Take out the word the explanation ranks first, "${TOP_WORD}", and run the model again.`, latex: T`p(x\setminus r)=${d2(del.withoutTop)}`, values: { "p(x without r)": del.withoutTop }, rows: row("remove", [full, without]) },
    { label: "Comprehensiveness", caption: "Subtract the without-r probability from the full-text probability.", latex: T`\text{comp}=p(x)-p(x\setminus r)=${d2(del.full)}-${d2(del.withoutTop)}=${d2(c)}`, values: { comprehensiveness: c }, highlight: "comprehensiveness", rows: row("remove", [full, without, bar("Comprehensiveness", c, { d: 2, cls: "is-out" })]) },
    { label: "Keep only the top word", caption: "Now delete every other word and run the model on the one that is left.", latex: T`p(r)=${d2(del.onlyTop)}`, values: { "p(r alone)": del.onlyTop }, rows: row("keep", [full, only]) },
    { label: "Sufficiency", caption: "Subtract the only-r probability from the full-text probability.", latex: T`\text{suff}=p(x)-p(r)=${d2(del.full)}-${d2(del.onlyTop)}=${d2(su)}`, values: { sufficiency: su }, highlight: "sufficiency", rows: row("keep", [full, only, bar("Sufficiency", su, { d: 2, cls: "is-out" })]) },
    { label: "Read the two numbers", caption: "Read the two numbers together: comprehensiveness and sufficiency.", latex: T`\text{comp}=${d2(c)}\ (\text{large}),\qquad \text{suff}=${d2(su)}\ (\text{small})`, values: { comprehensiveness: c, sufficiency: su }, rows: row("full", [bar("Comprehensiveness", c, { d: 2, cls: "is-out" }), bar("Sufficiency", su, { d: 2, cls: "is-out" })]) },
  ];
}

export const explainStepper = stepFigure(explainSteps);
