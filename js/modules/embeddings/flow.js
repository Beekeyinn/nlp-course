// Data-flow: the skip-gram network. one-hot -> W_in lookup -> dot with W_out rows -> sigmoid -> loss. Numbers from js/core via the lab's live weights.
import { makeRng, oneHot, sampleNegatives, sgnsGrad } from "../../core/embeddings.js";
import { T, dfn, h, store } from "../../ui/dom.js";
import { controls, numInput, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

const sh = (...d) => `[${d.join(", ")}]`;
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar, math });
const E = (from, to, shape, extra = {}) => ({ from, to, shape, ...extra });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });
const list = (words, idx) => idx.map((i) => words[i]).join(", ");

/** Everything the diagram shows for one centre word, one true context word and k sampled negatives. */
function derive(model, fs) {
  const V = model.words.length;
  const c = Math.min(fs.center, V - 1);
  const o = Math.min(fs.context, V - 1);
  const negs = sampleNegatives(model.probs, fs.k, makeRng(fs.seed), o);
  const targets = [o, ...negs];
  const e = model.E[c];
  const U = targets.map((i) => model.U[i]);
  return { V, d: model.dim, k: fs.k, seed: fs.seed, words: model.words, probsTable: model.probs, c, o, negs, targets, x: oneHot(c, V), e, U, ...sgnsGrad(e, U[0], U.slice(1)) };
}

const boxes = () => [
  B("x", "Centre word x (one-hot)", 0, 0, "--c-emb", (s) => M(T`x\in\{0,1\}^{1\times V}`, "a row of V numbers: a 1 at the centre word's position and 0 elsewhere.", { "centre word": s.words[s.c], "x (one-hot)": s.x.join(" ") })),
  B("lookup", "W_in lookup: e = x W_in", 1, 0, "--c-emb", (s) => M(T`\emb{e}=x\,W_{\text{in}}=W_{\text{in}}[c,:]`, "multiplying a one-hot row by the table just picks one row, so the 'network' is a lookup.", { e: s.e })),
  B("dot", "Dot with context rows", 2, 0, null, (s) => M(T`s=\emb{e}\,U_{\text{ctx}}^{\top}`, "one dot product per context vector: how well the centre word matches each candidate.", { scores: s.scores })),
  B("sig", "Sigmoid", 3, 0, null, (s) => M(T`p=\sigma(s)=\dfrac{1}{1+e^{-s}}`, "squeeze each score into (0, 1), read as the chance the pair is a real neighbour.", { p: s.probs })),
  B("ctx", "True context word o", 0, 1, null, (s) => M(T`o\in\{1,\dots,V\}`, "the word that really appeared next to the centre word. Its label is 1.", { "context word": s.words[s.o], index: String(s.o) })),
  B("samp", "Sample k negatives", 1, 1, null, (s) => M(T`n_j\sim P_n(w)=\dfrac{U(w)^{3/4}}{\sum_v U(v)^{3/4}}`, "draw k random words, favouring frequent ones a little less than raw counts do. Their label is 0.", { seed: String(s.seed), negatives: list(s.words, s.negs), "P_n of each": s.negs.map((i) => s.probsTable[i]) })),
  B("gather", "Gather W_out rows", 2, 1, "--c-ctx", (s) => M(T`U_{\text{ctx}}=W_{\text{out}}[o,n_1,\dots,n_k]\in\mathbb{R}^{(k+1)\times d}`, "copy the context vector of the true word and of each negative into one small table.", { rows: s.targets.map((i) => s.words[i]).join(", "), "U rows": s.U })),
  B("loss", "Loss J and labels", 3, 1, null, (s) => M(T`J=-\ln p_0-\sum_{j=1}^{k}\ln(1-p_j),\quad y=[1,0,\dots,0]`, "reward a high p for the true word and a low p for each negative. Smaller J is better.", { labels: s.labels.join(" "), J: s.loss, "∂J/∂e": s.gE })),
];

const edges = () => [
  E("x", "lookup", (s) => sh(1, s.V)),
  E("lookup", "dot", (s) => sh(1, s.d)),
  E("ctx", "gather", () => "index o", { via: [[70, 300], [590, 300]] }),
  E("samp", "gather", (s) => sh(s.k)),
  E("gather", "dot", (s) => sh(s.k + 1, s.d)),
  E("dot", "sig", (s) => sh(1, s.k + 1)),
  E("sig", "loss", (s) => sh(1, s.k + 1)),
];

const steps = (s) => [
  { caption: `The centre word "${s.words[s.c]}" enters as a one-hot row of ${s.V} numbers.`, active: ["x"], packets: [pk("x>lookup", "x", "--c-emb")], values: { "x (one-hot)": s.x.join(" ") } },
  { caption: "Multiplying by W_in picks one row: the centre word's vector e, with d numbers.", active: ["lookup"], packets: [pk("lookup>dot", "e", "--c-emb")], values: { e: s.e } },
  { caption: `The true context word "${s.words[s.o]}" is the positive example, label 1.`, active: ["ctx"], packets: [pk("ctx>gather", "o", null)], values: { "context word": s.words[s.o] } },
  { caption: `Draw ${s.k} negative words from the unigram distribution raised to the power 0.75. Label 0.`, active: ["samp"], packets: [pk("samp>gather", "n", null)], values: { negatives: list(s.words, s.negs), "P_n of each": s.negs.map((i) => s.probsTable[i]) } },
  { caption: `Gather the context vectors of the true word and the ${s.k} negatives.`, active: ["gather"], packets: [pk("gather>dot", "U", "--c-ctx")], values: { "U rows": s.U } },
  { caption: `One dot product of e with each of the ${s.k + 1} context vectors gives ${s.k + 1} scores.`, active: ["dot"], packets: [pk("dot>sig", "s", null)], values: { scores: s.scores } },
  { caption: "The sigmoid turns every score into a probability between 0 and 1.", active: ["sig"], packets: [pk("sig>loss", "p", null)], values: { p: s.probs } },
  { caption: "Compare with the labels 1, 0, ..., 0. The loss J and its gradients say how to move e and each u.", active: ["loss"], packets: [], values: { labels: s.labels.join(" "), J: s.loss, "∂J/∂e": s.gE } },
];

/** lab = { model(), on(fn) } from buildSgnsLab. */
export function buildFlow(body, env, lab) {
  const fs = store({ center: 1, context: 2, k: 3, seed: 1 });
  const fig = env.visual(body, "dataflow", {
    title: "Skip-gram network, one training pair",
    caption: `The same ${dfn("skip-gram")} step as the lab, drawn as a network. It reads the live weights of the lab above, so train there and watch these numbers change. Select any box for its maths.`,
  });
  const words = () => lab.model().words;
  const wordOpts = () => words().map((w, i) => [i, w]);
  const cSel = selectField("Centre word", wordOpts(), fs.get().center, (v) => fs.set({ center: Number(v) }));
  const oSel = selectField("True context word", wordOpts(), fs.get().context, (v) => fs.set({ context: Number(v) }));
  const kSel = selectField("Negatives k", [1, 2, 3, 4, 5].map((k) => [k, String(k)]), 3, (v) => fs.set({ k: Number(v) }));
  const seedIn = numInput(1, "Sampling seed", (v) => fs.set({ seed: Math.max(1, Math.min(99, Math.round(v))) }), { step: 1, min: 1, max: 99, integer: true });
  const seedF = h("div", { class: "fld" }, h("span", { class: "fld-l" }, "Sampling seed"), seedIn);
  const dl = h("dl", { class: "st-values st-wide" });
  const root = h("div");
  fig.append(controls(cSel.el, oSel.el, kSel.el, seedF), dl, root);

  const state = () => derive(lab.model(), fs.get());
  const df = env.ctx.dataflow.createDataFlow(root, { boxes: boxes(), edges: edges(), steps, state: state() });

  let seen = words().join("|");
  function refresh() {
    const w = words().join("|");
    if (w !== seen) {
      seen = w; // corpus changed: rebuild the word menus and keep indices in range
      const n = words().length;
      fs.set({ center: Math.min(fs.get().center, n - 1), context: Math.min(fs.get().context, n - 1) });
      cSel.select.replaceChildren(...wordOpts().map(([v, t]) => h("option", { value: v, selected: v === fs.get().center }, t)));
      oSel.select.replaceChildren(...wordOpts().map(([v, t]) => h("option", { value: v, selected: v === fs.get().context }, t)));
    }
    const s = state();
    df.update(s);
    renderValues(dl, { "negatives drawn": list(s.words, s.negs), "shapes": `[1, ${s.V}] → [1, ${s.d}] → [1, ${s.k + 1}]`, J: s.loss });
  }
  const offFs = fs.on(refresh);
  const offLab = lab.on(refresh);
  refresh();
  env.track(() => {
    offFs();
    offLab();
    df.destroy();
  });
}
