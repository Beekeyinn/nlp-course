// 3.1.1 and 3.1.2 figures: network basics. Rows states and SVG scenes; every number comes from js/core through ../calc.js.
import { fmt, fmtVec } from "../../../ui/format.js";
import { texRow } from "../../../ui/katex.js";
import { sigmoid } from "../../../core/lstm.js";
import { dlFacts, ffnFacts } from "../calc.js";
import { f4, plain, thou } from "../kit.js";
import { at, box, circ, line, plotRow, scene, sceneFigure, sceneState, seg, txt } from "./scene.js";

const chip = (t, o = {}) => ({ t, ...o });
const words = (ws, o) => ws.map((t) => chip(t, o));
const vecChips = (v, o = {}) => v.map((x) => chip(f4(x), o));

// ---- 3.1.1 Deep learning for NLP ----

export function dlStates() {
  const f = dlFacts();
  const A = ["dog", "bites", "man"];
  const B = ["man", "bites", "dog"];
  const count = (ws, w) => ws.filter((x) => x === w).length;
  const [size, dim] = [f.vocab.size, f.vocab.dim];
  const sum = f.probs.reduce((a, p) => a + p, 0);
  const shape = (label, ins, outs, outCls) => ({ label, chips: [...words(ins, { cls: "is-on" }), chip("to", { cls: "is-off" }), ...words(outs, { cls: outCls })] });
  const fixed = Array.from({ length: 5 }, (_, i) => `w${i + 1}`);
  const long = Array.from({ length: 12 }, (_, i) => `w${i + 1}`);
  return [
    {
      legend: [{ t: "word in a new place", cls: "is-new" }],
      rows: [
        { label: "Sentence A", chips: A.map((t, i) => chip(t, { sub: `position ${i + 1}`, cls: "is-on" })) },
        { label: "Sentence B", chips: B.map((t, i) => chip(t, { sub: `position ${i + 1}`, cls: t === "bites" ? "is-on" : "is-new" })) },
        { label: "Word counts", table: { caption: "Counts per sentence", head: ["word", "in A", "in B"], rows: ["bites", "dog", "man"].map((w) => [w, count(A, w), count(B, w)]) } },
      ],
      note: "The two columns of counts are identical.",
    },
    {
      rows: [
        { label: "From a token to a vector", chips: [chip("dog", { sub: "token", cls: "is-on" }), chip("row of E", { sub: "embedding layer", cls: "is-new" }), chip(`${thou(dim)} numbers`, { sub: "vector", cls: "is-win" })] },
        {
          label: "Length of one word's vector",
          bars: [
            { id: "oh", label: "one-hot", value: size, max: size, text: `${thou(size)} entries, one is 1` },
            { id: "em", label: "embedding", value: dim, max: size, text: `${thou(dim)} entries, all used` },
          ],
        },
      ],
      note: `The embedding is ${thou(size / dim)} times shorter than the one-hot vector`,
    },
    {
      rows: [
        { label: "Input", chips: [chip("embedded tokens", { cls: "is-on" })] },
        { label: "Hidden part: one kind of layer", chips: [chip("fully connected", { cls: "is-on" }), chip("recurrent", { sub: "Unit 3", cls: "is-win" }), chip("convolutional", { cls: "is-on" }), chip("transformer", { sub: "Unit 4", cls: "is-on" })] },
        { label: "Output", chips: [chip("output layer matched to the task", { cls: "is-on" })] },
      ],
      legend: [{ t: "covered in this unit", cls: "is-win" }],
      note: "Recurrent layers are this unit; transformer layers are Unit 4.",
    },
    {
      rows: [
        { label: "Scores z, one per class", bars: f.logits.map((z, i) => ({ id: `z${i}`, label: `class ${i + 1}`, value: z, max: Math.max(...f.logits, 1), text: f4(z) })) },
        { label: "Softmax probabilities", bars: f.probs.map((p, i) => ({ id: `p${i}`, label: `class ${i + 1}`, value: p, max: 1, text: f4(p), fmt: f4 })) },
        { chips: [chip(f4(sum), { sub: "sum of the probabilities", cls: "is-win" })] },
      ],
      note: "Exponentiate each score and divide by the total: the three probabilities add up to 1.",
    },
    {
      rows: [shape("Sentiment: many words, one label", ["w1", "w2", "w3"], ["positive"], "is-win"), shape("Tagging: one tag per word", ["w1", "w2", "w3"], ["tag1", "tag2", "tag3"], "is-new"), shape("Translation: a different length out", ["w1", "w2", "w3"], ["v1", "v2", "v3", "v4", "v5"], "is-sub")],
      note: "Compare how many items go in with how many come out in each diagram.",
    },
    {
      legend: [{ t: "does not fit the input", cls: "is-miss" }, { t: "read with the same weights", cls: "is-new" }],
      rows: [
        { label: "A fixed-size input with 5 slots", chips: words(fixed, { cls: "is-on" }) },
        { label: "A sentence of 12 words", chips: long.map((t, i) => chip(t, { cls: i < 5 ? "is-on" : "is-miss", sub: i < 5 ? "" : "no slot" })) },
        { label: "A recurrent layer: one step per word", chips: long.map((t) => chip(t, { cls: "is-new" })) },
      ],
      note: "The 5-slot input has no place for words 6 to 12; the recurrent layer runs one step per word.",
    },
  ];
}

export const dlFigure = sceneFigure(() => dlStates());

// ---- 3.1.2 Feedforward networks ----

const SUB = ["₁", "₂", "₃"];

/** One neuron: inputs, weights, the sum with its bias, then two activations. */
export function neuronScene(F) {
  const nu = F.neuron;
  const X = [[60, 70], [60, 170]];
  const S = [270, 120];
  const items = [];
  X.forEach((p, i) => {
    items.push(circ(`x${i}`, p[0], p[1], 30, `x${SUB[i]}\n${f4(nu.x[i])}`));
    const [a, b] = seg(p, S, 30, 40);
    const m = at(a, b, 0.4);
    items.push(line(`w${i}`, [a, b], { lab: { x: m[0], y: m[1] - 6, text: `w = ${plain(nu.w[i])}` } }));
  });
  items.push(circ("sum", S[0], S[1], 40, `z\n${f4(nu.z)}`, { cls: "is-on" }), txt("bias", S[0], S[1] + 62, `plus bias b = ${plain(nu.b)}`, { anchor: "middle", muted: true }));
  items.push(box("tanh", 420, 70, 150, 44, `tanh\n${f4(nu.tanh)}`, { hue: "accent" }), box("sig", 420, 130, 150, 44, `sigmoid\n${f4(nu.sig)}`, { hue: "prob" }));
  items.push(line("to-tanh", [[310, 108], [418, 92]]), line("to-sig", [[310, 132], [418, 152]]));
  items.push(txt("cap-in", 60, 28, "inputs", { anchor: "middle", muted: true }), txt("cap-act", 495, 28, "activation", { anchor: "middle", muted: true }));
  return scene(600, 230, `One neuron: inputs ${fmtVec(nu.x)}, weights ${fmtVec(nu.w)}, bias ${plain(nu.b)}. The sum is ${f4(nu.z)}; tanh gives ${f4(nu.tanh)} and sigmoid ${f4(nu.sig)}.`, items);
}

/** The 2-2-1 network. fl.hidden: 0 names only, 1 pre-activations a, 2 tanh values h. fl.out: 0 name, 1 z, 2 sigmoid y. fl.loss: loss line. fl.on: set of active lines. */
export function netScene(F, fl = {}) {
  const n = F.ffn;
  const X = [[70, 95], [70, 205]];
  const H = [[280, 95], [280, 205]];
  const Y = [490, 150];
  const R = 34;
  const items = [];
  items.push(txt("cap-in", 70, 24, "input", { anchor: "middle", muted: true }), txt("cap-h", 280, 24, "hidden (tanh)", { anchor: "middle", muted: true }), txt("cap-o", 490, 24, "output (sigmoid)", { anchor: "middle", muted: true }));
  n.W1.forEach((row, j) =>
    row.forEach((w, i) => {
      const [a, b] = seg(X[i], H[j], R, R);
      const m = at(a, b, 0.24);
      items.push(line(`w1-${j}${i}`, [a, b], { cls: fl.hidden === 1 ? "is-on" : "", lab: { x: m[0], y: m[1] - 6, text: plain(w) } }));
    }),
  );
  n.W2[0].forEach((w, j) => {
    const [a, b] = seg(H[j], Y, R, R);
    const m = at(a, b, 0.5);
    items.push(line(`w2-${j}`, [a, b], { cls: fl.out === 1 ? "is-on" : "", lab: { x: m[0], y: m[1] - 6, text: plain(w) } }));
  });
  X.forEach((p, i) => items.push(circ(`x${i}`, p[0], p[1], R, `x${SUB[i]}\n${f4(n.x[i])}`)));
  H.forEach((p, j) => {
    const text = fl.hidden === 1 ? `a${SUB[j]}\n${f4(n.a1[j])}` : fl.hidden === 2 ? `h${SUB[j]}\n${f4(n.h1[j])}` : `h${SUB[j]}`;
    items.push(circ(`h${j}`, p[0], p[1], R, text, { cls: fl.hidden ? "is-on" : "" }), txt(`b1-${j}`, p[0], p[1] + 52, `bias ${plain(n.b1[j])}`, { anchor: "middle", muted: true }));
  });
  const ot = fl.out === 1 ? `z\n${f4(n.z2[0])}` : fl.out === 2 ? `y\n${f4(n.y[0])}` : "y";
  items.push(circ("y", Y[0], Y[1], R, ot, { cls: fl.out ? "is-on" : "" }), txt("b2", Y[0], Y[1] + 52, `bias ${plain(n.b2[0])}`, { anchor: "middle", muted: true }));
  if (fl.loss) items.push(txt("loss", Y[0], Y[1] + 80, `loss L = −ln y = ${f4(n.loss)}`, { anchor: "middle", hue: "grad" }));
  return scene(580, 300, `Feedforward network 2-2-1. Input ${fmtVec(n.x)}. Hidden activations ${fmtVec(n.h1)}. Output ${f4(n.y[0])}.`, items);
}

const XS = Array.from({ length: 33 }, (_, i) => -4 + i * 0.25);

function activationPlot(F) {
  return plotRow(
    [
      { name: "sigmoid", points: XS.map((x) => [x, sigmoid(x)]), colorVar: "--p-azure" },
      { name: "tanh", points: XS.map((x) => [x, Math.tanh(x)]), colorVar: "--p-amber" },
      { name: "ReLU", points: XS.map((x) => [x, Math.max(0, x)]), colorVar: "--p-teal", dash: true },
    ],
    {
      xLabel: "x",
      yLabel: "f(x)",
      title: "Three activation functions",
      yDomain: [-1.5, 2],
      marks: [
        { x: 0, y: 0.5, label: `sigmoid slope ${fmt(F.slope.sigmoid, 2)}`, colorVar: "--p-azure" },
        { x: 0, y: 0, label: `tanh slope ${fmt(F.slope.tanh, 0)}`, colorVar: "--p-amber" },
      ],
    },
    "Sigmoid, tanh and ReLU",
  );
}

export function ffnStates() {
  const F = ffnFacts();
  const { ffn: n, collapse: c, sm } = F;
  const params = n.W1.length * n.W1[0].length + n.b1.length;
  const sentence = ["the", "animal", "that", "I", "saw", "yesterday", "was", "very", "hungry"];
  return [
    sceneState(neuronScene(F), { note: `A weighted sum plus bias gives z = ${f4(F.neuron.z)}. The activation then squashes it.` }),
    {
      rows: [
        { label: "Input x", chips: vecChips(n.x, { cls: "is-on" }) },
        { label: "Weight matrix W1: one row per neuron", table: { caption: "W1", head: ["neuron", "x₁", "x₂"], rows: n.W1.map((r, j) => [`neuron ${j + 1}`, plain(r[0]), plain(r[1])]) } },
        { label: "W1 x + b1", chips: vecChips(n.a1, { cls: "is-new" }) },
        { label: "tanh(W1 x + b1), the layer's output", chips: vecChips(n.h1, { cls: "is-win" }) },
      ],
      note: `The layer has ${params} learned numbers: ${n.W1.length * n.W1[0].length} weights and ${n.b1.length} biases.`,
    },
    sceneState(netScene(F, { hidden: 2, out: 2 }), { note: `Information moves one way. For x = ${fmtVec(n.x)} the output is ${f4(n.y[0])}.` }),
    {
      rows: [
        { label: "Route A: two linear layers, no biases", chips: [...vecChips(n.x, { cls: "is-on" }), chip("then W1, then W2"), ...vecChips(c.two, { cls: "is-new" })] },
        { label: "Route B: one layer with the product matrix W2 W1", chips: [...vecChips(c.combined[0], { cls: "is-on" }), chip("applied to x"), ...vecChips(c.one, { cls: "is-new" })] },
        { label: "Route C: tanh between the layers", chips: [chip("W2 tanh(W1 x)"), ...vecChips(c.withTanh, { cls: "is-win" })] },
      ],
      legend: [{ t: "A and B agree", cls: "is-new" }, { t: "C differs", cls: "is-win" }],
      note: "Routes A and B give the same result; route C, with tanh between the layers, does not.",
    },
    { rows: [activationPlot(F)], note: `Steepest slopes: sigmoid ${fmt(F.slope.sigmoid, 2)}, tanh ${fmt(F.slope.tanh, 0)}, ReLU 1 for x above 0.` },
    {
      rows: [
        { label: "Softmax probabilities of the scores", bars: sm.probs.map((p, i) => ({ id: `p${i}`, label: `class ${i + 1}`, value: p, max: 1, text: f4(p), fmt: f4 })) },
        { label: "Loss if that class is correct: −ln p", bars: sm.loss.map((l, i) => ({ id: `l${i}`, label: `class ${i + 1}`, value: l, max: Math.max(...sm.loss), text: f4(l), fmt: f4 })) },
      ],
      note: `Loss if class 1 is right: ${f4(sm.loss[0])}; if class 3 is right: ${f4(sm.loss[2])}.`,
    },
    {
      legend: [{ t: "inside the window", cls: "is-on" }, { t: "outside the window", cls: "is-off" }],
      rows: [{ label: "A window of three words", chips: sentence.map((t, i) => chip(t, { cls: i >= sentence.length - 3 ? "is-on" : "is-off" })) }],
      note: "The window holds the last three words; animal lies outside it.",
    },
  ];
}

export const ffnFigure = sceneFigure(() => ffnStates());

/** Stepper steps for one forward pass of the 2-2-1 network (3.1.2 Step). */
export function ffnSteps() {
  const F = ffnFacts();
  const n = F.ffn;
  const mk = (label, caption, latex, values, highlight, fl) => ({ label, caption, latex, values, highlight, scene: netScene(F, fl) });
  return [
    mk("The input and the weights", `The input is x = ${fmtVec(n.x)}. The hidden layer has two tanh neurons and the output layer one sigmoid neuron.`, null, { x: n.x }, ["x"], {}),
    mk("Hidden pre-activations", `a = W1 x + b1 = ${fmtVec(n.pre1)} + ${fmtVec(n.b1)} = ${fmtVec(n.a1)}.`, `\\mathbf{a}=W_1\\mathbf{x}+\\mathbf{b}_1=${texRow(n.pre1, 4)}+${texRow(n.b1, 4)}=${texRow(n.a1, 4)}`, { "W1 x": n.pre1, a: n.a1 }, ["a"], { hidden: 1 }),
    mk("Hidden activations", `Apply tanh to each entry: h = ${fmtVec(n.h1)}.`, `\\mathbf{h}=\\tanh(\\mathbf{a})=${texRow(n.h1, 4)}`, { h: n.h1 }, ["h"], { hidden: 2 }),
    mk("Output pre-activation", `z = W2 h + b2 = ${f4(n.z2[0])}.`, `z=W_2\\mathbf{h}+b_2=${f4(n.z2[0])}`, { z: n.z2 }, ["z"], { hidden: 2, out: 1 }),
    mk("Output activation", `y = σ(z) = σ(${f4(n.z2[0])}) = ${f4(n.y[0])}.`, `y=\\sigma(z)=${f4(n.y[0])}`, { y: n.y }, ["y"], { hidden: 2, out: 2 }),
    mk("Cross-entropy loss", `The correct label is ${n.label}, so L = −ln y = −ln ${f4(n.y[0])} = ${f4(n.loss)}.`, `L=-\\ln y=${f4(n.loss)}`, { y: n.y, L: n.loss }, ["L"], { hidden: 2, out: 2, loss: true }),
  ];
}
