// Main lab: editable Q, K, V (exam Q1 numbers), draggable vectors, live pipeline and weight bars.
import { attention } from "../../core/attention.js";
import { dfn, h, store } from "../../ui/dom.js";
import { checkField, controls, matrixEditor, rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

export const EXAM_Q1 = { q: [2, 1], K: [[1, 0], [0, 1]], V: [[3, 2], [1, 4]] };
const copy = (g) => ({ q: g.q.slice(), K: g.K.map((r) => r.slice()), V: g.V.map((r) => r.slice()) });

/** Returns { state } (store of q, K, V, scale, tau). */
export function buildLab(body, env) {
  const { ctx } = env;
  const st = store({ ...copy(EXAM_Q1), scale: true, tau: 1 });
  const fig = env.visual(body, "qkv-lab", {
    title: "Query, keys, values",
    caption: `Blue is the ${dfn("query")}, orange the ${dfn("key", "keys")}, green the ${dfn("value", "values")}, purple the ${dfn("softmax")} weights. Drag a tip, click the plot, or type. ${dfn("temperature")} τ divides the scores before softmax.`,
  });

  const edQ = matrixEditor("Q (query)", st.get().q, { cls: "c-q", name: "Q", onChange: (q) => st.set({ q }) });
  const edK = matrixEditor("K (keys, one per row)", st.get().K, { cls: "c-k", name: "K", onChange: (K) => st.set({ K }) });
  const edV = matrixEditor("V (values, one per row)", st.get().V, { cls: "c-v", name: "V", onChange: (V) => st.set({ V }) });
  const qIn = edQ.querySelectorAll("input");
  const kIn = edK.querySelectorAll("input");

  const scaleCb = checkField("Divide by √d_k", true, (scale) => st.set({ scale }));
  const tau = rangeField("Temperature τ", { min: 0.25, max: 4, step: 0.05, value: 1, show: (v) => v.toFixed(2) }, (v) => st.set({ tau: v }));

  const plotEl = h("div", { class: "lab-plot" });
  const dl = h("dl", { class: "st-values" });
  const barEl = h("div", { class: "lab-bars" });
  fig.append(
    h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, edQ, edK, edV, controls(scaleCb.el, tau.el)), plotEl),
    h("div", { class: "lab-grid" }, dl, barEl),
  );

  const vecs = (s) => [
    { id: "q", label: "q", x: s.q[0], y: s.q[1], colorVar: "--c-q" },
    { id: "k1", label: "k₁", x: s.K[0][0], y: s.K[0][1], colorVar: "--c-k" },
    { id: "k2", label: "k₂", x: s.K[1][0], y: s.K[1][1], colorVar: "--c-k" },
  ];
  let dragging = false;
  const plot = ctx.plots.vectorPlot2D(plotEl, vecs(st.get()), {
    domain: [-4, 4],
    step: 0.5,
    onChange(id, { x, y }) {
      dragging = true; // keep the plot alive while a tip is held
      if (id === "q") {
        qIn[0].value = x;
        qIn[1].value = y;
        st.set({ q: [x, y] });
      } else {
        const r = id === "k1" ? 0 : 1;
        kIn[2 * r].value = x;
        kIn[2 * r + 1].value = y;
        st.set({ K: st.get().K.map((row, i) => (i === r ? [x, y] : row)) });
      }
      dragging = false;
    },
  });
  const bars = ctx.plots.barChart(barEl, [0, 0], { labels: ["key 1", "key 2"], colorVar: "--c-attn", domain: [0, 1], title: "Attention weights" });

  function render(s) {
    const opt = { scale: s.scale, temperature: s.tau };
    const exact = attention(s.q, s.K, s.V, opt);
    const hand = attention(s.q, s.K, s.V, { ...opt, roundDigits: 4 });
    const plain = attention(s.q, s.K, s.V, { scale: false, temperature: s.tau });
    renderValues(
      dl,
      {
        "scores q·kᵢ": exact.scores,
        "after scaling": exact.scaled,
        weights: exact.weights,
        "output (exact)": exact.output,
        "output (exam hand method)": hand.output,
        "weights without √d_k": plain.weights,
      },
      ["weights", "output (exact)"],
    );
    bars.update(exact.weights, { labels: s.K.map((_, j) => `key ${j + 1}`) });
  }
  st.on((s) => {
    render(s);
    if (!dragging) plot.setVectors(vecs(s));
  });
  render(st.get());
  return { state: st };
}
