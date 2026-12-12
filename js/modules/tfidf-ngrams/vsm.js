// Vector space model: documents and a query as TF-IDF vectors, cosine ranking, 2D slice. State shared with the TF-IDF lab.
import { cosineMatrix, rankDocuments } from "../../core/tfidf.js";
import { dfn, h } from "../../ui/dom.js";
import { selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { CAP_HINT, cappedInput } from "./lists.js";
import { modelOf } from "./tfidf-lab.js";

const zeroNaN = (M) => M.map((r) => r.map((x) => (Number.isNaN(x) ? 0 : x)));

export function buildVsm(body, env, st) {
  const { ctx } = env;
  const fig = env.visual(body, "vector-space", {
    title: "Documents as vectors",
    caption: `Every document is a ${dfn("tf-idf", "TF-IDF")} vector with one number per word. The ${dfn("cosine similarity", "cosine")} of two vectors is large when they point the same way. The plot shows two words at a time; labels round to one decimal, exact values are listed below.`,
  });

  const query = cappedInput(st.get().query, "Query words", (v) => st.set({ query: v }), { placeholder: "e.g. cat playful" });
  const xSel = selectField("Horizontal axis word", [], "", (v) => st.set({ xTerm: v }));
  const ySel = selectField("Vertical axis word", [], "", (v) => st.set({ yTerm: v }));
  const dl = h("dl", { class: "st-values" });
  const plotEl = h("div", { class: "plot-slot" });
  const barEl = h("div", { class: "plot-slot" });
  const simEl = h("div", { class: "plot-slot" });
  const empty = h("p", { class: "empty-note", hidden: true }, "Add words to the documents above to see their vectors.");

  fig.append(
    h("div", { class: "ctl-row" }, h("label", { class: "fld fld-grow" }, h("span", { class: "fld-l" }, "Query: type words"), query, h("span", { class: "fld-note" }, CAP_HINT)), xSel.el, ySel.el),
    empty,
    h("div", { class: "lab-grid" }, h("div", {}, h("h4", { class: "mini-h" }, "Documents and query in the plane of two words"), plotEl), h("div", {}, h("h4", { class: "mini-h" }, "Cosine similarity to the query"), barEl)),
    h("h4", { class: "mini-h" }, "Cosine similarity between documents"),
    simEl,
    dl,
  );

  let sim = null;
  let bars = null;

  function render(s) {
    const m = modelOf(s);
    const none = m.V === 0;
    empty.hidden = !none;
    if (none) {
      renderValues(dl, { "query words": s.query || "none" });
      return;
    }
    const opts = m.vocab.map((w) => [w, w]);
    const x = m.vocab.includes(s.xTerm) ? s.xTerm : m.vocab[0];
    const y = m.vocab.includes(s.yTerm) ? s.yTerm : (m.vocab[1] ?? m.vocab[0]);
    xSel.setOptions(opts, x);
    ySel.setOptions(opts, y);
    const [xi, yi] = [m.vocab.indexOf(x), m.vocab.indexOf(y)];

    const r = rankDocuments(m, s.query);
    const docSim = cosineMatrix(m.tfidf);
    const rowLabels = s.docs.map((_, i) => `Doc ${i + 1}`);

    const pts = m.tfidf.map((row, i) => ({ id: `d${i}`, label: `D${i + 1}`, x: row[xi], y: row[yi], colorVar: "--c-cat-1", draggable: false }));
    pts.push({ id: "q", label: "q", x: r.vector[xi], y: r.vector[yi], colorVar: "--c-cat-2", draggable: false });
    const top = Math.max(0.1, ...pts.flatMap((p) => [p.x, p.y]));
    const hi = Math.ceil(top * 10) / 10;
    ctx.plots.vectorPlot2D(plotEl, pts, { domain: [0, hi], step: hi / 20, size: 320 });

    const scores = zeroNaN([r.scores])[0];
    if (bars) bars.update(scores, { labels: rowLabels });
    else bars = ctx.plots.barChart(barEl, scores, { labels: rowLabels, colorVar: "--c-cat-1", domain: [0, 1], title: "Cosine similarity to the query" });
    const simM = zeroNaN(docSim);
    if (sim) sim.update(simM, { rowLabels, colLabels: rowLabels });
    else sim = ctx.plots.heatmap(simEl, simM, { rowLabels, colLabels: rowLabels, colorVar: "--c-cat-1", domain: [0, 1], decimals: 4, caption: "Cosine similarity between every pair of documents; an empty document shows 0" });

    const coords = {};
    m.tfidf.forEach((row, i) => (coords[`Doc ${i + 1} at (${x}, ${y})`] = [row[xi], row[yi]]));
    renderValues(
      dl,
      {
        "query words": r.tokens.join(" ") || "none",
        "query words not in the corpus": r.unknown.join(", ") || "none",
        [`query at (${x}, ${y})`]: [r.vector[xi], r.vector[yi]],
        ...coords,
        "cosine of query with each document": r.scores,
        "ranking, best first": r.order.map((i) => `Doc ${i + 1}`).join(" > "),
        "document-to-document cosine": docSim,
      },
      ["ranking, best first"],
    );
  }

  st.on(render);
  render(st.get());
}
