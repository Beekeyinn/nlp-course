// Visuals 5 and 6: analogy arithmetic with hand-made vectors, and an embedding-similarity heatmap.
import { analogyVector, rankBy, similarityMatrix } from "../../core/embeddings.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { checkField, controls, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { ROYAL } from "./data.js";

const NAMES = Object.keys(ROYAL);
const opts = NAMES.map((w) => [w, w]);
const METRICS = [["cosine", "cosine similarity"], ["dot", "dot product"], ["euclidean", "Euclidean distance"]];
// Slide arithmetic writes man and woman with Royalty 0; the slide table says 1. The answer is the same either way.
const table = (zero) => Object.fromEntries(NAMES.map((w) => [w, zero && (w === "man" || w === "woman") ? [ROYAL[w][0], ROYAL[w][1], 0] : ROYAL[w]]));

export function buildAnalogy(body, env) {
  const { ctx } = env;
  const st = store({ a: "man", b: "king", c: "woman", exclude: true, metric: "cosine", zero: false });
  const fig = env.visual(body, "analogy", {
    title: "Analogy by vector arithmetic",
    caption: `"a is to b as c is to ?" becomes b − a + c. The answer is the word whose vector is nearest to that point. The vectors are hand-made (Gender, Age, Royalty from the slides), not learned.`,
  });
  const f = (label, key, init) => selectField(label, opts, init, (v) => st.set({ [key]: v }));
  const metric = selectField("Nearest by", METRICS, "cosine", (v) => st.set({ metric: v }));
  const ex = checkField("Leave out a, b and c from the answer", true, (exclude) => st.set({ exclude }));
  const zero = checkField("Use slide arithmetic (man, woman Royalty = 0)", false, (v) => st.set({ zero: v }));
  const barEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(f("a", "a", "man").el, f("b", "b", "king").el, f("c", "c", "woman").el, metric.el), controls(ex.el, zero.el), dl, barEl);
  const bars = ctx.plots.barChart(barEl, NAMES.map(() => 0), { labels: NAMES, colorVar: "--ink", decimals: 2, title: "Similarity to b − a + c" });

  function render(s) {
    const T = table(s.zero);
    const vecs = NAMES.map((w) => T[w]);
    const target = analogyVector(T[s.a], T[s.b], T[s.c]);
    const rank = rankBy(target, NAMES, vecs, { metric: s.metric, exclude: s.exclude ? [s.a, s.b, s.c] : [] });
    const all = rankBy(target, NAMES, vecs, { metric: s.metric });
    renderValues(
      dl,
      {
        "man, woman in the table": `${fmtVec(T.man, 0)}, ${fmtVec(T.woman, 0)}`,
        "b − a + c": target,
        answer: rank.length ? rank[0].word : "no word left",
        ranking: rank.slice(0, 4).map((r) => `${r.word} ${fmt(r.score, 3)}`).join(", "),
        "closest without leaving anything out": all[0].word,
      },
      ["answer"],
    );
    bars.update(NAMES.map((w) => all.find((r) => r.word === w).score), { labels: NAMES, domain: s.metric === "cosine" ? [0, 1] : undefined });
  }
  st.on(render);
  render(st.get());
}

export function buildHeatmap(body, env, lab) {
  const { ctx } = env;
  const st = store({ source: "royal", metric: "cosine" });
  const fig = env.visual(body, "similarity-heatmap", {
    title: "Embedding-similarity heatmap",
    caption: `Every word against every word. A pale cell is far or unrelated; a strong cell is close. For cosine the diagonal is always 1. Pick the trained lab vectors, train, and watch blocks of related words form. A ${dfn("heatmap")} is a table whose cells are coloured by their value.`,
  });
  const src = selectField("Vectors", [["royal", "Hand-made table"], ["sgns", "Trained in the lab above"]], "royal", (v) => st.set({ source: v }));
  const met = selectField("Measure", METRICS, "cosine", (v) => st.set({ metric: v }));
  const mapEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values st-wide" });
  const pick = h("dl", { class: "st-values st-wide" });
  fig.append(controls(src.el, met.el), mapEl, pick, dl);
  let heat = null;
  let cell = null;

  const view = () => {
    const { source, metric } = st.get();
    const words = source === "royal" ? NAMES : lab.model().words;
    const vecs = source === "royal" ? NAMES.map((w) => ROYAL[w]) : lab.model().E;
    return { words, vecs, source, metric, M: similarityMatrix(vecs, metric) };
  };
  const showCell = (v) => {
    renderValues(pick, cell ? { [`${v.words[cell[0]]} and ${v.words[cell[1]]}`]: v.M[cell[0]]?.[cell[1]] } : { "selected cell": "hover or focus a cell" });
  };

  function render() {
    const v = view();
    const near = v.metric === "euclidean" ? -1 : 1; // which extreme counts as "most similar"
    let best = null;
    let worst = null;
    for (let i = 0; i < v.words.length; i++)
      for (let j = i + 1; j < v.words.length; j++) {
        const x = v.M[i][j];
        if (!Number.isFinite(x)) continue;
        if (!best || near * x > near * best.x) best = { i, j, x };
        if (!worst || near * x < near * worst.x) worst = { i, j, x };
      }
    const name = (p) => (p ? `${v.words[p.i]} and ${v.words[p.j]}: ${fmt(p.x, 3)}` : "—");
    renderValues(dl, { vectors: v.source === "royal" ? "hand-made table" : "trained in the lab", words: String(v.words.length), "most similar pair": name(best), "least similar pair": name(worst) }, ["most similar pair"]);
    const o = {
      rowLabels: v.words,
      colLabels: v.words,
      // cosine and dot run below zero: diverging scale. Euclidean distance is never negative: one-hue embedding scale.
      colorVar: v.metric === "euclidean" ? "--c-emb" : "--c-scale-pos",
      negVar: v.metric === "euclidean" ? undefined : "--c-scale-neg",
      domain: v.metric === "cosine" ? [-1, 1] : undefined,
      decimals: v.metric === "dot" ? 1 : 2,
      caption: `${v.metric} between every pair of words`,
      onHover: (i, j) => {
        if (i === null) return;
        cell = [i, j];
        showCell(view());
      },
    };
    if (heat) heat.update(v.M, o);
    else heat = ctx.plots.heatmap(mapEl, v.M, o);
    if (cell && (cell[0] >= v.words.length || cell[1] >= v.words.length)) cell = null;
    showCell(v);
  }
  st.on(render);
  const off = lab.on(() => st.get().source === "sgns" && render());
  render();
  env.track(() => {
    off();
    heat?.destroy();
  });
}
