// 3.4.1 figures: sequence shapes, language-model probability, cross-entropy over a sequence, teacher forcing, bidirectional reading.
import { fmtVec } from "../../../ui/format.js";
import { seqFacts } from "../calc.js";
import { f4, plain } from "../kit.js";
import { box, circ, line, scene, sceneFigure, sceneState, txt } from "./scene.js";

const chip = (t, o = {}) => ({ t, ...o });
const words = (ws, o) => ws.map((t) => chip(t, o));
const LEN = { input: 10, output: 7 }; // the translation example's lengths, as written in the text file
const SUB = ["₁", "₂", "₃", "₄"];

function bidirScene() {
  const ws = ["w1", "w2", "w3", "w4"];
  const x = (i) => 40 + i * 150;
  const items = [txt("tf", 20, 24, "Forward chain: each state sees the words to its left", { hue: "hidden" }), txt("tb", 20, 256, "Backward chain: each state sees the words to its right", { hue: "ctx" })];
  ws.forEach((w, i) => {
    items.push(box(`fw${i}`, x(i), 40, 90, 40, `forward ${SUB[i]}`, { hue: "hidden" }), box(`bw${i}`, x(i), 210, 90, 40, `backward ${SUB[i]}`, { hue: "ctx" }), box(`w${i}`, x(i), 130, 90, 36, w), circ(`m${i}`, x(i) + 45, 148, 0.1, ""));
    items.push(line(`uf${i}`, [[x(i) + 30, 130], [x(i) + 30, 82]], { cls: "is-dash" }), line(`ub${i}`, [[x(i) + 60, 166], [x(i) + 60, 208]], { cls: "is-dash" }));
    if (i < ws.length - 1) items.push(line(`f${i}`, [[x(i) + 90, 60], [x(i + 1), 60]], { hue: "hidden" }), line(`b${i}`, [[x(i + 1), 230], [x(i) + 90, 230]], { hue: "ctx" }));
  });
  items.push(txt("note", 20, 292, "At each word the two states are joined, so the tag for w3 uses both its left and its right context.", { muted: true }));
  return scene(x(ws.length) + 10, 310, "A bidirectional RNN: a forward chain reading left to right and a backward chain reading right to left over the same four words, joined at each word.", items);
}

export function seqStates() {
  const F = seqFacts();
  const { lm, ce, teacher } = F;
  const mx = Math.max(...ce.losses);
  const shape = (label, ins, outs, cls) => ({ label, chips: [...words(ins, { cls: "is-on" }), chip("to", { cls: "is-off" }), ...words(outs, { cls })] });
  return [
    {
      rows: [
        shape("One to many: image captioning", ["image"], ["w1", "w2", "w3"], "is-new"),
        shape("Many to one: sentiment of a sentence", ["w1", "w2", "w3"], ["label"], "is-win"),
        shape("Many to many, synced: a tag for every word", ["w1", "w2", "w3"], ["t1", "t2", "t3"], "is-sub"),
        shape("Many to many, different lengths: translation", ["w1", "w2", "w3"], ["v1", "v2", "v3", "v4", "v5"], "is-merged"),
      ],
      note: "Compare how the inputs and outputs line up in each shape.",
    },
    {
      rows: [
        { label: "Each word's probability given the words before it", chips: lm.probs.map((p, i) => chip(`w${SUB[i]}`, { sub: `P = ${plain(p)}`, cls: "is-on" })) },
        { chips: [chip(f4(lm.product), { sub: `${lm.probs.map(plain).join(" × ")}`, cls: "is-win" })] },
      ],
      note: `The sentence probability is the product of the step probabilities: ${f4(lm.product)}.`,
    },
    {
      rows: [
        { label: "Probability given to each correct token", bars: ce.probs.map((p, i) => ({ id: `p${i}`, label: `token ${i + 1}`, value: p, max: 1, text: plain(p) })) },
        { label: "Loss of each token: −ln p", bars: ce.losses.map((l, i) => ({ id: `l${i}`, label: `token ${i + 1}`, value: l, max: mx, text: f4(l), fmt: f4 })) },
        { chips: [chip(f4(ce.sum), { sub: "sum", cls: "is-win" }), chip(f4(ce.mean), { sub: "mean per token", cls: "is-new" })] },
      ],
      note: `The 0.25 token has the tallest loss bar. Sum ${f4(ce.sum)}, mean ${f4(ce.mean)}.`,
    },
    {
      legend: [{ t: "read first", cls: "is-on" }, { t: "generated after", cls: "is-new" }],
      rows: [
        { label: `Input: ${LEN.input} words`, chips: Array.from({ length: LEN.input }, (_, i) => chip(`e${i + 1}`, { cls: "is-on" })) },
        { label: "Bridge", chips: [chip("whole input read, then generate", { cls: "is-win" })] },
        { label: `Output: ${LEN.output} words`, chips: Array.from({ length: LEN.output }, (_, i) => chip(`f${i + 1}`, { cls: "is-new" })) },
      ],
      note: `Read all ${LEN.input} input words first, then write ${LEN.output} output words.`,
    },
    {
      rows: [
        { label: "Decoder inputs (true previous token)", chips: teacher.inputs.map((t) => chip(t, { cls: "is-on" })) },
        { label: "Targets (the same sentence, shifted by one)", chips: teacher.target.map((t) => chip(t, { cls: "is-new" })) },
        { label: "Each input predicts the target below it", table: { caption: "Teacher forcing pairs", head: ["step", "input", "target"], rows: teacher.inputs.map((t, k) => [k + 1, t, teacher.target[k]]) } },
      ],
      note: "In training, each decoder input is the true previous token and the target is the next one.",
    },
    {
      legend: [{ t: "short window", cls: "is-miss" }, { t: "whole sentence", cls: "is-win" }],
      rows: [
        { label: "Rules, HMM and n-gram", chips: [chip("rule-based", { cls: "is-off" }), chip("HMM", { cls: "is-miss", sub: "previous few items" }), chip("n-gram", { cls: "is-miss", sub: "previous few items" })] },
        { label: "Recurrent networks", chips: [chip("learned representations", { cls: "is-win" }), chip("hidden state across the sentence", { cls: "is-win" })] },
      ],
      note: "The HMM and n-gram look at a short window; the recurrent hidden state runs across the whole sentence.",
    },
    sceneState(bidirScene(), { legend: [{ t: "forward chain", cls: "is-sub" }, { t: "backward chain", cls: "is-merged" }], note: "The forward and backward states are combined at each word." }),
  ];
}

export const seqFigure = sceneFigure(() => seqStates());

/** Stepper steps for 3.4.1: chain-rule probability, then cross-entropy token by token. */
export function seqSteps() {
  const { ce, lm } = seqFacts();
  const n = ce.probs.length;
  const mx = Math.max(...ce.losses);
  const pBars = () => ({ label: "Probability of each correct token", bars: ce.probs.map((p, i) => ({ id: `p${i}`, label: `token ${i + 1}`, value: p, max: 1, text: plain(p) })) });
  const lBars = (upTo) => ({ label: "Loss −ln p", bars: ce.losses.map((l, i) => ({ id: `l${i}`, label: `token ${i + 1}`, value: i < upTo ? l : 0, max: mx, text: i < upTo ? f4(l) : "—", fmt: (v) => (v === 0 ? "—" : f4(v)) })) });
  return [
    { label: "Probabilities of the correct tokens", caption: `The model gave the correct tokens ${fmtVec(ce.probs, 2)}.`, values: { p: ce.probs }, highlight: ["p"], rows: [pBars()] },
    { label: "Sentence probability", caption: `Multiply them: ${ce.probs.map(plain).join(" × ")} = ${f4(ce.product)}.`, latex: `P=${ce.probs.map(plain).join("\\cdot")}=${f4(ce.product)}`, values: { P: ce.product }, highlight: ["P"], rows: [pBars(), { chips: [chip(f4(ce.product), { sub: "sentence probability", cls: "is-win" })] }] },
    { label: "Loss of each token", caption: `−ln p for each token: ${ce.losses.map(f4).join(", ")}. The smallest probability gives the largest loss.`, latex: `-\\ln p_t=${ce.losses.map(f4).join(",\\;")}`, values: { losses: ce.losses }, highlight: ["losses"], rows: [pBars(), lBars(n)] },
    { label: "Sum of the losses", caption: `${ce.losses.map(f4).join(" + ")} = ${f4(ce.sum)}. This equals −ln of the sentence probability, −ln ${f4(ce.product)} = ${f4(ce.nllProduct)}.`, latex: `L=\\sum_t -\\ln p_t=${f4(ce.sum)}=-\\ln ${f4(ce.product)}`, values: { L: ce.sum, "−ln P": ce.nllProduct }, highlight: ["L"], rows: [lBars(n), { chips: [chip(f4(ce.sum), { sub: "sum", cls: "is-win" }), chip(f4(ce.nllProduct), { sub: "−ln P", cls: "is-win" })] }] },
    { label: "Mean per token", caption: `Divide by the length: ${f4(ce.sum)} / ${n} = ${f4(ce.mean)} per token.`, latex: `\\bar L=\\dfrac{${f4(ce.sum)}}{${n}}=${f4(ce.mean)}`, values: { "mean loss": ce.mean }, highlight: ["mean loss"], rows: [lBars(n), { chips: [chip(f4(ce.mean), { sub: "mean per token", cls: "is-new" })] }] },
    { label: "A language-model product", caption: `Language-model example: ${lm.probs.map(plain).join(" × ")} = ${f4(lm.product)}.`, values: { P: lm.product }, highlight: ["P"], rows: [{ chips: lm.probs.map((p, i) => chip(`w${SUB[i]}`, { sub: `P = ${plain(p)}`, cls: "is-on" })) }, { chips: [chip(f4(lm.product), { sub: "sentence probability", cls: "is-win" })] }] },
  ];
}
