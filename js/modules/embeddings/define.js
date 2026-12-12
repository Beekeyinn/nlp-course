// Visual 1: one-hot versus dense. Two words, two representations, live cosine and table sizes.
import { cosine, oneHotMatrix, tableEntries } from "../../core/embeddings.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { PETS } from "./data.js";

const DENSE_N = 300; // slide figure for a real embedding size

export function buildDefine(body, env) {
  const words = Object.keys(PETS);
  const dense = Object.values(PETS);
  const hot = oneHotMatrix(words.length);
  const st = store({ a: 0, b: 1, V: 50000 });
  const fig = env.visual(body, "onehot-dense", {
    title: "One-hot versus dense",
    caption: `A ${dfn("one-hot")} vector has one 1 and V−1 zeros, so every pair of different words looks equally unrelated. A ${dfn("dense vector")} packs meaning into a few real numbers. Dense values here are from the course exercise.`,
  });
  const opts = words.map((w, i) => [i, w]);
  const sa = selectField("Word A", opts, 0, (v) => st.set({ a: Number(v) }));
  const sb = selectField("Word B", opts, 1, (v) => st.set({ b: Number(v) }));
  const sv = selectField("Vocabulary size V", [[1000, "1,000"], [50000, "50,000 (slides)"], [1000000, "1,000,000"]], 50000, (v) => st.set({ V: Number(v) }));
  const hotEl = h("div", { class: "plot-slot" });
  const denseEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(
    controls(sa.el, sb.el, sv.el),
    h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "One-hot (4 words, V = 4 here)"), hotEl), h("div", {}, h("p", { class: "mini-h" }, "Dense (3 numbers per word)"), denseEl)),
    dl,
  );
  env.ctx.plots.heatmap(hotEl, hot, { rowLabels: words, colLabels: words, colorVar: "--c-emb", domain: [0, 1], decimals: 0, caption: "One-hot vectors, one row per word" });
  env.ctx.plots.heatmap(denseEl, dense, { rowLabels: words, colLabels: ["f1", "f2", "f3"], colorVar: "--c-scale-pos", negVar: "--c-scale-neg", domain: [-1, 1], decimals: 2, caption: "Dense vectors, one row per word" });

  function render({ a, b, V }) {
    renderValues(
      dl,
      {
        pair: `${words[a]} and ${words[b]}`,
        "cosine, one-hot": cosine(hot[a], hot[b]),
        "cosine, dense": cosine(dense[a], dense[b]),
        "numbers per word, one-hot": String(V),
        [`numbers per word, dense (N = ${DENSE_N})`]: String(DENSE_N),
        "one-hot table V × V": fmt(tableEntries(V, V), 0),
        "dense table V × N": fmt(tableEntries(V, DENSE_N), 0),
      },
      ["cosine, one-hot", "cosine, dense"],
    );
  }
  st.on(render);
  render(st.get());
}
