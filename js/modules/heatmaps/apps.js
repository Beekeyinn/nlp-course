// Three more applications: correlation matrix, embedding cosine matrix (with draggable vectors), word frequency by document.
import { transpose } from "../../core/attention.js";
import { argmaxRows, correlationMatrix, cosineMatrix, strongestPair, termDocMatrix } from "../../core/heatmaps.js";
import { dfn, h, setText, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, matrixEditor, textField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { mapSlot } from "./legend.js";

export const CORR_X = [[3, 1, 4], [5, 2, 3], [6, 4, 3], [8, 5, 1], [9, 7, 1]];
export const CORR_COLS = ["length", "rare", "typos"];
export const WORDS = ["cat", "dog", "car", "bus"];
export const EMB = [[2, 1], [1.8, 1.4], [-0.5, 2.2], [-0.8, 1.9]];
export const DOCS = [
  "attention helps the model focus and attention helps the model learn",
  "the model learns word order from position and the position helps the model",
  "a heatmap shows attention as colour and the colour shows how much",
];

const pairText = (p, labels) => (p ? `${labels[p.i]} and ${labels[p.j]}: ${fmt(p.value, 4)}` : "—");

function buildCorrelation(body, env) {
  const { ctx } = env;
  const st = store({ X: CORR_X.map((r) => r.slice()) });
  const fig = env.visual(body, "correlation-matrix", {
    title: "Correlation matrix: which features move together?",
    caption: `Each cell is the ${dfn("Pearson correlation")} of two columns, from −1 (opposite) through 0 (unrelated) to +1 (together). The scale is ${dfn("diverging scale", "diverging")}, so zero stays blank. Edit the five sample rows.`,
  });
  const ed = matrixEditor("Samples (5 documents; length, rare words, typos)", st.get().X, { name: "Sample", rowLabels: ["s1", "s2", "s3", "s4", "s5"], min: -1e6, max: 1e6, onChange: (X) => st.set({ X }) });
  const slot = mapSlot(ctx, env);
  const dl = h("dl", { class: "st-values" });
  const note = h("p", { class: "trap-note", role: "status" });
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, ed), h("div", {}, slot.el, note)), dl);
  slot.leg.update({ domain: [-1, 1], diverging: true, colorVar: "--c-scale-pos", negVar: "--c-scale-neg", decimals: 2 });
  let map = null;
  function render() {
    const R = correlationMatrix(st.get().X);
    const safe = R.map((r) => r.map((v) => (Number.isNaN(v) ? 0 : v))); // heatmap needs finite cells; the note says which are undefined
    const bad = [];
    R.forEach((r, i) => r.forEach((v, j) => Number.isNaN(v) && j >= i && bad.push(i === j ? CORR_COLS[i] : `${CORR_COLS[i]} and ${CORR_COLS[j]}`)));
    setText(note, bad.length ? `Not defined, drawn as 0: ${bad.join("; ")}. A column that never changes has no correlation.` : "");
    const o = { rowLabels: CORR_COLS, colLabels: CORR_COLS, colorVar: "--c-scale-pos", negVar: "--c-scale-neg", domain: [-1, 1], decimals: 2, caption: "Correlation matrix, diverging scale from −1 to +1" };
    if (!map) map = ctx.plots.heatmap(slot.mapEl, safe, o);
    else map.update(safe, o);
    renderValues(dl, { "correlation matrix": R, "strongest pair (by size)": pairText(strongestPair(R, { byAbs: true }), CORR_COLS) }, ["strongest pair (by size)"]);
  }
  st.on(render);
  render();
  env.track(() => map?.destroy());
}

function buildCosine(body, env) {
  const { ctx } = env;
  const st = store({ V: EMB.map((r) => r.slice()) });
  const fig = env.visual(body, "cosine-matrix", {
    title: "Cosine-similarity matrix of word vectors",
    caption: `Cell (i, j) is the ${dfn("cosine similarity")} of two ${dfn("embedding", "embeddings")}: 1 means the same direction, 0 at right angles. The matrix is symmetric and its diagonal is always 1. Drag a tip or type.`,
  });
  const ed = matrixEditor("Embeddings (2 numbers each)", st.get().V, { cls: "c-emb", name: "Embedding", rowLabels: WORDS, min: -3, max: 3, onChange: (V) => st.set({ V }) });
  const inputs = ed.querySelectorAll("input");
  const plotEl = h("div", { class: "plot-slot" });
  const slot = mapSlot(ctx, env);
  const dl = h("dl", { class: "st-values" });
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, ed, plotEl), slot.el), dl);
  slot.leg.update({ domain: [-1, 1], diverging: true, colorVar: "--c-scale-pos", negVar: "--c-scale-neg", decimals: 2 });
  const vecs = (V) => V.map((v, i) => ({ id: WORDS[i], label: WORDS[i], x: v[0], y: v[1], colorVar: "--c-emb" }));
  let dragging = false;
  const plot = ctx.plots.vectorPlot2D(plotEl, vecs(st.get().V), {
    domain: [-3, 3],
    step: 0.1,
    size: 300,
    onChange(id, { x, y }) {
      dragging = true;
      const i = WORDS.indexOf(id);
      inputs[2 * i].value = x;
      inputs[2 * i + 1].value = y;
      st.set({ V: st.get().V.map((r, k) => (k === i ? [x, y] : r)) });
      dragging = false;
    },
  });
  let map = null;
  function render() {
    const { V } = st.get();
    const S = cosineMatrix(V);
    const safe = S.map((r) => r.map((v) => (Number.isNaN(v) ? 0 : v)));
    const o = { rowLabels: WORDS, colLabels: WORDS, colorVar: "--c-scale-pos", negVar: "--c-scale-neg", domain: [-1, 1], decimals: 2, caption: "Cosine similarity of the word vectors, from −1 to +1" };
    if (!map) map = ctx.plots.heatmap(slot.mapEl, safe, o);
    else map.update(safe, o);
    if (!dragging) plot.setVectors(vecs(V));
    renderValues(dl, { "cosine matrix": S, "most similar pair": pairText(strongestPair(S), WORDS) }, ["most similar pair"]);
  }
  st.on(render);
  render();
  env.track(() => {
    map?.destroy();
    plot.destroy();
  });
}

function buildFrequency(body, env) {
  const { ctx } = env;
  const st = store({ docs: DOCS.slice() });
  const fig = env.visual(body, "word-frequency", {
    title: "Data intensity: word frequency by document",
    caption: `Brighter means the word appears more often. This ${dfn("word-document counts", "term-document matrix")} is the most direct use of a heatmap: colour is the count. The six most frequent words are shown.`,
  });
  const fields = DOCS.map((d, i) => textField(`Document ${i + 1}`, d, (v) => st.set({ docs: st.get().docs.map((x, k) => (k === i ? v : x)) }), { wide: true, maxLength: 300 }));
  const slot = mapSlot(ctx, env);
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(...fields.map((f) => f.el)), slot.el, dl);
  let map = null;
  function render() {
    const { vocab, M, totals } = termDocMatrix(st.get().docs, { topN: 6 });
    const cols = DOCS.map((_, i) => `doc ${i + 1}`);
    const top = Math.max(1, ...M.flat());
    const o = { rowLabels: vocab, colLabels: cols, colorVar: "--ink", domain: [0, top], decimals: 0, caption: "Word counts per document, brighter is more frequent" };
    if (!vocab.length) {
      map?.destroy();
      map = null;
      slot.mapEl.textContent = "No words yet. Type a sentence in a document box.";
    } else if (!map) {
      slot.mapEl.replaceChildren();
      map = ctx.plots.heatmap(slot.mapEl, M, o);
    } else map.update(M, o);
    slot.leg.update({ domain: [0, top], colorVar: "--ink", decimals: 0 });
    renderValues(
      dl,
      {
        "words in each document": totals,
        "most frequent word overall": vocab[0] ?? "—",
        "other words, not drawn": termDocMatrix(st.get().docs, { topN: Infinity }).vocab.slice(6).join(" ") || "none",
        "top word in each document": vocab.length ? argmaxRows(transpose(M)).map((i) => vocab[i]).join(", ") : "—",
      },
      ["most frequent word overall"],
    );
  }
  st.on(render);
  render();
  env.track(() => map?.destroy());
}

export function buildApps(body, env) {
  buildCorrelation(body, env);
  buildCosine(body, env);
  buildFrequency(body, env);
}
