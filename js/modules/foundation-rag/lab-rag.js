// Lab 3: tiny RAG pipeline you can edit. Chunk, embed (TF-IDF), search (cosine), rerank, prompt, grounded answer. Numbers: js/core/rag.js.
import { chunkCount } from "../../core/rag.js";
import { dfn, h, setText } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { areaField, checkField, controls, rangeField, selectField, textField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { derive } from "./rag-state.js";

// Anchor of the lab figure: the data-flow chips link here (#/foundation-rag/rag-lab).
export const RAG_LAB_ID = "foundation-rag-rag-lab";
// Pause after the last edit before the new answer is spoken once.
const ANNOUNCE_MS = 800;

const wordCount = (t) => t.trim().split(/\s+/).filter(Boolean).length;

/** Editors bound to the shared RAG store. keys pick which; every instance stays in sync with the store. Returns the field elements. */
export function ragFields(rag, keys, env) {
  const s0 = rag.get();
  const clampO = (size, o) => Math.max(0, Math.min(o, size - 1));
  const make = {
    docs: () => areaField("Documents (leave a blank line between documents)", s0.docs, (docs) => rag.set({ docs }), { rows: 7, maxLength: 6000 }),
    query: () => textField("Question", s0.query, (query) => rag.set({ query }), { wide: true, maxLength: 200 }),
    size: () => rangeField("Chunk size (words)", { min: 5, max: 40, step: 1, value: s0.size }, (size) => rag.set({ size, overlap: clampO(size, rag.get().overlap) })),
    overlap: () => rangeField("Overlap (words)", { min: 0, max: s0.size - 1, step: 1, value: s0.overlap }, (o) => rag.set({ overlap: clampO(rag.get().size, o) })),
    k: () => rangeField("Top-k chunks", { min: 1, max: 5, step: 1, value: s0.k }, (k) => rag.set({ k })),
    rerank: () => checkField("Rerank step", s0.rerank, (v) => rag.set({ rerank: v })),
    variant: () => selectField("IDF form", [["lecturer", "Lecturer: log10(N/df)"], ["sklearn", "Smoothed (scikit-learn)"]], s0.variant, (variant) => rag.set({ variant })),
  };
  const fields = keys.map((k) => [k, make[k]()]);
  env.track(
    rag.on((s) =>
      fields.forEach(([k, f]) => {
        if (k === "overlap") f.setMax(s.size - 1);
        f.sync(s[k]);
      }),
    ),
  );
  return fields.map(([, f]) => f.el);
}

function chunkList(ol, D) {
  ol.replaceChildren(
    ...D.chunks.map((c) =>
      h(
        "li",
        { class: "chunk" },
        h("p", { class: "chunk-h" }, h("strong", {}, c.id), ` from ${c.doc}, words ${c.start + 1} to ${c.end}`, c.overlap ? `. The first ${c.overlap} words repeat the previous chunk (dotted).` : ""),
        h("p", { class: "chunk-w" }, ...c.words.map((w, i) => h("span", { class: i < c.overlap ? "w is-overlap" : "w" }, `${w} `))),
      ),
    ),
  );
}

function resultTable(tbl, D, s) {
  const head = ["Final rank", "Chunk", "Cosine", "Coverage", "Rerank score", "Cosine rank"];
  const rows = s.rerank
    ? D.rr.map((r) => [String(r.newRank), r.id, fmt(r.score, 4), fmt(r.coverage, 4), fmt(r.rerankScore, 4), String(r.rank)])
    : D.r.top.map((r) => [String(r.rank), r.id, fmt(r.score, 4), "off", "off", String(r.rank)]);
  tbl.replaceChildren(
    h("thead", {}, h("tr", {}, ...head.map((x) => h("th", { scope: "col" }, x)))),
    h("tbody", {}, ...rows.map((r) => h("tr", {}, ...r.map((x, i) => (i === 1 ? h("th", { scope: "row" }, x) : h("td", { "data-output": "" }, x)))))),
  );
}

export function buildRagLab(body, env, rag) {
  const { ctx } = env;
  const fig = env.visual(body, "rag-lab", {
    title: "Build a tiny RAG pipeline",
    caption: `${dfn("retrieval-augmented generation")} (RAG): cut documents into ${dfn("chunk", "chunks")}, turn each into a ${dfn("tf-idf")} vector, find the chunks whose ${dfn("cosine similarity")} to the question is highest, rerank them, then write an answer that cites the chunks. Every stage is a toy: the answer is copied from the best sentences.`,
  });
  const f = ragFields(rag, ["docs", "query", "size", "overlap", "k", "rerank", "variant"], env);
  const empty = h("p", { class: "note", hidden: true }, "Add at least one document (a blank line separates documents).");
  const chunkOl = h("ol", { class: "chunks" });
  const barEl = h("div", { class: "plot-slot" });
  const tbl = h("table", { class: "mt" });
  const promptPre = h("pre", { class: "prompt", tabindex: "0", "data-output": "" });
  // The visible answer is not a live region: it is rewritten on every keystroke. A separate status line speaks it once, after typing pauses.
  const answerP = h("p", { class: "answer", "data-output": "" });
  const spoken = h("p", { class: "sr-only", role: "status" });
  let speakTimer = 0;
  let painted = false;
  env.track(() => clearTimeout(speakTimer));
  const dl = h("dl", { class: "st-values" });
  const main = h(
    "div",
    {},
    h("h4", {}, "1. Chunks (the unit that gets retrieved)"),
    chunkOl,
    h("h4", {}, "2. Cosine similarity of the question to every chunk"),
    barEl,
    h("h4", {}, "3. Top-k after search and rerank"),
    h("div", { class: "grid-wrap" }, tbl),
    h("h4", {}, "4. The prompt sent to the model"),
    promptPre,
    h("h4", {}, "5. Grounded answer with citations"),
    answerP,
    spoken,
    dl,
  );
  fig.parentElement.id = RAG_LAB_ID;
  fig.append(f[0], controls(...f.slice(1, 5)), controls(...f.slice(5)), empty, main);
  const bar = ctx.plots.barChart(barEl, [0], { labels: ["—"], colorVar: "--ink", domain: [0, 1], title: "Cosine similarity per chunk" });

  function render(s) {
    const D = derive(s);
    empty.hidden = D.chunks.length > 0;
    main.hidden = D.chunks.length === 0;
    if (!D.chunks.length) return;
    chunkList(chunkOl, D);
    bar.update(D.r.scores, { labels: D.chunks.map((c) => c.id) });
    resultTable(tbl, D, s);
    promptPre.textContent = D.prompt;
    setText(answerP, D.answer.text);
    clearTimeout(speakTimer);
    // Not on the first paint: nothing the user did yet.
    if (painted) speakTimer = setTimeout(() => setText(spoken, `Answer: ${D.answer.text}`), ANNOUNCE_MS);
    painted = true;
    const o = Math.min(s.overlap, s.size - 1);
    renderValues(
      dl,
      {
        "characters typed in the documents box": String(s.docs.length),
        "documents": String(D.docs.length),
        "chunks N": String(D.chunks.length),
        "stride (size − overlap)": String(s.size - o),
        "chunks per document, by the formula": D.docs.map((d) => `${d.id}: ${wordCount(d.text)} words, ${chunkCount(wordCount(d.text), s.size, o)} chunks`).join("; "),
        "terms in the index (vector length)": String(D.r.model.V),
        "question words": D.r.tokens.join(" "),
        "question words not in the index": D.r.unknown.join(", ") || "none",
        "top-k after cosine": D.r.top.map((t) => t.id).join(", "),
        "final order": D.ranked.map((t) => t.id).join(", "),
        "rerank changed the order": s.rerank ? (D.moved ? "yes" : "no") : "rerank is off",
        "answer cites": D.answer.cites.join(", ") || "none (abstains)",
      },
      ["final order", "answer cites"],
    );
  }
  env.track(rag.on(render));
  render(rag.get());
}
