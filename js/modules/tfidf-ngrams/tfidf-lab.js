// TF-IDF lab: editable mini-corpus -> count, TF, IDF, TF-IDF matrices, live shapes and numbers from js/core.
import { tfidf } from "../../core/tfidf.js";
import { dfn, h } from "../../ui/dom.js";
import { button, checkField, controls, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { DOC_PRESETS } from "./data.js";
import { listEditor, pairs } from "./lists.js";

const VARIANT_OPTS = [
  ["lecturer", "Lecturer: TF = count / words, IDF = log(N / DF)"],
  ["sklearn", "scikit-learn: raw counts, smoothed IDF, rows scaled to length 1"],
];
const BASE_OPTS = [
  ["10", "log base 10 (the lecturer's numbers)"],
  [String(Math.E), "natural log (ln)"],
  ["2", "log base 2"],
];

export const initialTfidf = () => ({
  docs: DOC_PRESETS[0].docs.slice(),
  variant: "lecturer",
  base: 10,
  sort: false,
  query: DOC_PRESETS[0].query,
  xTerm: "cat",
  yTerm: "dog",
});

/** TF-IDF model for the lab state. Shared by the lab, vector-space view and step-through. */
export const modelOf = (s) => tfidf(s.docs, { variant: s.variant, base: s.base, sort: s.sort });

const shape = (...d) => `[${d.join(", ")}]`;

export function buildTfidfLab(body, env, st) {
  const { ctx } = env;
  const fig = env.visual(body, "tfidf-lab", {
    title: "Mini-corpus to TF-IDF",
    caption: `Edit the documents. Each word is counted (${dfn("term frequency", "TF")}), weighed by how rare it is across documents (${dfn("inverse document frequency", "IDF")}), and multiplied. Darker cells are bigger numbers.`,
  });

  const editor = listEditor({ label: "Document", min: 2, max: 6, placeholder: "Type a sentence", onChange: (docs) => st.set({ docs }) });
  editor.draw(st.get().docs);

  const variant = selectField("Formula", VARIANT_OPTS, st.get().variant, (v) => st.set({ variant: v }));
  const base = selectField("Log base for IDF", BASE_OPTS, String(st.get().base), (v) => st.set({ base: Number(v) }));
  const sort = checkField("Sort words A to Z", st.get().sort, (v) => st.set({ sort: v }));
  const presets = h(
    "div",
    { class: "ctl-row", role: "group", "aria-label": "Load an example corpus" },
    ...DOC_PRESETS.map((p) =>
      button(p.label, () => {
        editor.draw(p.docs);
        st.set({ docs: p.docs.slice(), variant: p.variant, query: p.query });
      }),
    ),
  );

  const dl = h("dl", { class: "st-values" });
  const empty = h("p", { class: "empty-note", hidden: true }, "No words yet. Type a sentence in a document box.");
  const blocks = {};
  const mats = h("div", { class: "mat-stack" });
  for (const [id, title] of [["counts", ""], ["tf", ""], ["idf", ""], ["tfidf", ""]]) {
    const slot = h("div", { class: "plot-slot" });
    const head = h("h4", { class: "mini-h" }, title);
    blocks[id] = { head, slot, plot: null };
    mats.append(h("div", { class: "mat-block" }, head, slot));
  }

  fig.append(
    h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, presets, editor.el, controls(variant.el, base.el, sort.el)), dl),
    empty,
    mats,
  );

  const heat = (id, M, opts) => {
    const b = blocks[id];
    if (b.plot) b.plot.update(M, opts);
    else b.plot = ctx.plots.heatmap(b.slot, M, opts);
  };

  function render(s) {
    const m = modelOf(s);
    const sk = s.variant === "sklearn";
    // controls follow state (a preset can flip them)
    variant.select.value = s.variant;
    base.select.value = String(s.base);
    base.select.disabled = sk;
    sort.input.checked = sk || s.sort;
    sort.input.disabled = sk;

    const rowLabels = s.docs.map((_, i) => `Doc ${i + 1}`);
    const none = m.V === 0;
    empty.hidden = !none;
    mats.hidden = none;

    const at = (w) => m.vocab.indexOf(w);
    const idfOf = (w) => (at(w) < 0 ? NaN : m.idf[at(w)]);
    const baseName = s.base === 10 ? "log10" : s.base === 2 ? "log2" : "ln";
    renderValues(
      dl,
      {
        "N (documents)": String(m.N),
        "V (distinct words)": String(m.V),
        "vocabulary, column order": m.vocab.join(", ") || "none",
        "words per document": m.lengths.join(", "),
        "DF (documents containing each word)": pairs(m.vocab, m.df) || "none",
        "IDF of each word": m.idf,
        "IDF(cat)": idfOf("cat"),
        "IDF(the)": idfOf("the"),
      },
      ["IDF(cat)", "IDF(the)"],
    );
    dl.children[6]?.querySelector("dd").setAttribute("data-golden", "idf-cat");
    dl.children[7]?.querySelector("dd").setAttribute("data-golden", "idf-the");

    if (none) return;
    const tfTitle = sk ? "raw count" : "count / words in the document";
    blocks.counts.head.textContent = `Count matrix ${shape("D", "V")} = ${shape(m.N, m.V)}`;
    blocks.tf.head.textContent = `TF = ${tfTitle} ${shape(m.N, m.V)}`;
    blocks.idf.head.textContent = sk ? `IDF = ln((1 + N) / (1 + DF)) + 1 ${shape(m.V)}` : `IDF = ${baseName}(N / DF) ${shape(m.V)}`;
    blocks.tfidf.head.textContent = `TF × IDF${sk ? ", each row scaled to length 1" : ""} ${shape(m.N, m.V)}`;
    heat("counts", m.counts, { rowLabels, colLabels: m.vocab, colorVar: "--ink-muted", decimals: 0, caption: "Count of each word in each document" });
    heat("tf", m.tf, { rowLabels, colLabels: m.vocab, colorVar: "--ink-muted", decimals: 4, caption: "Term frequency of each word in each document" });
    heat("idf", [m.idf], { rowLabels: ["IDF"], colLabels: m.vocab, colorVar: "--ink-muted", decimals: 4, caption: "Inverse document frequency of each word" });
    heat("tfidf", m.tfidf, { rowLabels, colLabels: m.vocab, colorVar: "--c-cat-1", decimals: 4, caption: "TF-IDF weight of each word in each document" });
  }

  st.on(render);
  render(st.get());
}
