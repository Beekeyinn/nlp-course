// Lab 5: retrieval metrics in the lecturer's forms (RAG_Retrieval_Metrics deck). Editable ranked list of relevance grades.
import { dcgAt, dcgTerms, hitRateAtK, idcgAt, idealRels, mrr, ndcgAt, precisionAtK, recallAtK, reciprocalRank, relevantIn } from "../../core/rag.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, numField, numInput, rangeField, selectField, setNum } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

const N = 6;
const pad = (rels) => rels.concat(Array(N - rels.length).fill(0));
export const PRESETS = {
  slides: { label: "Lecturer slides 1-3: Recall, Precision, MRR (chunks 3, 5, 8, 1, 6)", rels: pad([1, 0, 1, 0, 0]), K: 5, total: 2, ranks: [1, 2, 4] },
  ndcg: { label: "Lecturer slides 4-5: nDCG (relevance 3, 0, 2, 1)", rels: pad([3, 0, 2, 1]), K: 4, total: 3, ranks: [1, 2, 4] },
  practice: { label: "Practice: 5 results, 4 relevant chunks exist", rels: pad([0, 1, 1, 0, 1]), K: 5, total: 4, ranks: [2, 1, 5] },
};

export const createMetrics = () => {
  const p = PRESETS.slides;
  return store({ preset: "slides", rels: p.rels.slice(), K: p.K, total: p.total, ranks: p.ranks.slice(), missed: 0 });
};

export function buildMetricsLab(body, env, m) {
  const fig = env.visual(body, "retrieval-metrics", {
    title: "Retrieval metrics on a ranked list",
    caption: `Edit the relevance of each ranked chunk (0 = irrelevant, 3 = highly relevant). ${dfn("recall@k")} asks "did we find everything?", ${dfn("precision@k")} asks "how pure is the top k?", ${dfn("mrr")} asks "how early is the first hit?", ${dfn("ndcg")} asks "are the best chunks first?".`,
  });
  const s0 = m.get();
  const preset = selectField("Start from", Object.entries(PRESETS).map(([k, p]) => [k, p.label]), s0.preset, (k) => {
    const p = PRESETS[k];
    m.set({ preset: k, rels: p.rels.slice(), K: p.K, total: p.total, ranks: p.ranks.slice(), missed: 0 });
  });
  const kF = rangeField("K (how many results we look at)", { min: 1, max: N, step: 1, value: s0.K }, (K) => m.set({ K }));
  const totalF = numField("Relevant chunks that exist in the collection", s0.total, (v) => m.set({ total: Math.max(0, Math.round(v)) }), { min: 0, max: 20, step: 1 });
  const missedF = numField("Variant IDCG: grade of one relevant chunk the retriever missed (0 = none)", s0.missed, (v) => m.set({ missed: Math.max(0, Math.min(3, Math.round(v))) }), { min: 0, max: 3, step: 1 });
  const rankIn = s0.ranks.map((r, i) => numField(`Query ${i + 1}: rank of first relevant (0 = none)`, r, (v) => m.set({ ranks: m.get().ranks.map((x, j) => (j === i ? Math.max(0, Math.round(v)) : x)) }), { min: 0, max: 20, step: 1 }));

  const relIn = s0.rels.map((r, i) => numInput(r, `Relevance of rank ${i + 1} (0 to 3)`, (v) => m.set({ rels: m.get().rels.map((x, j) => (j === i ? Math.max(0, Math.min(3, Math.round(v))) : x)) }), { min: 0, max: 3, step: 1 }));
  const cell = () => h("td", { "data-output": "" });
  const rows = relIn.map((input, i) => ({ input, relevant: cell(), gain: cell(), disc: cell(), term: cell(), tr: null }));
  rows.forEach((r, i) => (r.tr = h("tr", {}, h("th", { scope: "row" }, `Rank ${i + 1}`), h("td", {}, r.input), r.relevant, r.gain, r.disc, r.term)));
  const tbl = h(
    "table",
    { class: "mt" },
    h("thead", {}, h("tr", {}, ...["Position", "Relevance", "Relevant?", "Gain 2^rel − 1", "Discount log2(i + 1)", "Term"].map((x) => h("th", { scope: "col" }, x)))),
    h("tbody", {}, ...rows.map((r) => r.tr)),
  );
  const dl = h("dl", { class: "st-values" });
  const undef = h("p", { class: "note", hidden: true }, "Recall is not defined when no relevant chunk exists in the collection.");
  fig.append(controls(preset.el, kF.el, totalF.el, missedF.el), h("div", { class: "grid-wrap" }, tbl), controls(...rankIn.map((x) => x.el)), undef, dl);

  function render(s) {
    const { rels, K, total, ranks, missed } = s;
    const allRels = missed > 0 ? rels.concat([missed]) : rels;
    const all = dcgTerms(rels, rels.length);
    rows.forEach((r, i) => {
      const inK = i < K;
      r.tr.classList.toggle("is-out", !inK);
      r.relevant.textContent = rels[i] > 0 ? "yes" : "no";
      r.gain.textContent = fmt(all[i].gain, 0);
      r.disc.textContent = fmt(all[i].discount, 4);
      r.term.textContent = inK ? fmt(all[i].term, 4) : "not in top K";
    });
    undef.hidden = total > 0;
    renderValues(
      dl,
      {
        "relevant chunks in the top K": String(relevantIn(rels, K)),
        "Recall@K = found / exist": recallAtK(rels, K, total),
        "Precision@K = found / K": precisionAtK(rels, K),
        "Variant: hit rate@K (RAG deck's “Recall@k”)": hitRateAtK(rels, K),
        "reciprocal rank of this list": reciprocalRank(rels),
        "MRR over the three queries": mrr(ranks),
        "DCG@K": dcgAt(rels, K),
        "ideal order of the same results": idealRels(rels).slice(0, K),
        "IDCG@K": idcgAt(rels, K),
        "nDCG@K = DCG / IDCG": ndcgAt(rels, K),
        "Variant: IDCG@K with the missed chunk counted": idcgAt(rels, K, allRels),
        "Variant: nDCG@K with that textbook IDCG": ndcgAt(rels, K, allRels),
      },
      ["Recall@K = found / exist", "Precision@K = found / K", "nDCG@K = DCG / IDCG"],
    );
  }
  const sync = (s) => {
    preset.sync(s.preset);
    kF.sync(s.K);
    totalF.sync(s.total);
    missedF.sync(s.missed);
    rankIn.forEach((f, i) => f.sync(s.ranks[i]));
    relIn.forEach((inp, i) => {
      if (inp.value !== String(s.rels[i])) setNum(inp, s.rels[i]);
    });
  };
  env.track(m.on((s) => (sync(s), render(s))));
  render(s0);
}
