// 6.2.3 figures: a ranked list whose top-K slider ticks Recall, Precision, reciprocal rank and nDCG; MRR rows; the DCG table; both IDCG forms; the nDCG stepper.
// Numbers: js/core/rag.js (dcgTerms, idealRels, reciprocalRank, mrr, ...) and retrieval.js metricsSweep. Data from the text file.
import { dcgAt, dcgTerms, hitRateAtK, idcgAt, idealRels, mrr, ndcgAt, precisionAtK, recallAtK, reciprocalRank, relevantIn } from "../../../core/rag.js";
import { metricsSweep } from "../../../core/retrieval.js";
import { T as TEX, h } from "../../../ui/dom.js";
import { rangeField } from "../../../ui/forms.js";
import { renderRows, rowsFigure } from "../../u1/figures/rows.js";
import { subject } from "../text/u6-2-3.js";
import { bar, chip, f2, f4 } from "../kit.js";

const D = subject.data;
const RC = D.recallExample;
const ND = D.ndcgExample;
const MS = D.missedChunk;
const L2 = D.list2;
const L3 = D.list3;
const rr = (rels, K) => reciprocalRank(rels.slice(0, K));
const grades = (rels) => `[${rels.join(", ")}]`;

/** Numbers the page text, pitfalls and exam checks quote. */
export function metricsFacts() {
  const terms = dcgTerms(ND.rels, ND.K);
  const ideal = dcgTerms(idealRels(ND.rels), ND.K);
  return {
    recall: recallAtK(RC.rels, RC.K, RC.total),
    recallHalf: recallAtK(RC.rels, RC.K, 4),
    precision: precisionAtK(RC.rels, RC.K),
    hit: hitRateAtK(L2.rels, L2.K),
    hitList: hitRateAtK(RC.rels, RC.K),
    mrr: mrr(D.mrrExample.ranks),
    terms,
    ideal,
    dcg: dcgAt(ND.rels, ND.K),
    idcg: idcgAt(ND.rels, ND.K),
    ndcg: ndcgAt(ND.rels, ND.K),
    idcgBook: idcgAt(MS.rels, MS.K, MS.allRels),
    ndcgBook: ndcgAt(MS.rels, MS.K, MS.allRels),
    list2: { recall: recallAtK(L2.rels, L2.K, L2.total), precision: precisionAtK(L2.rels, L2.K), mrr: mrr(L2.ranks) },
    list3: { dcg: dcgAt(L3.rels, L3.K), idcg: idcgAt(L3.rels, L3.K), ndcg: ndcgAt(L3.rels, L3.K) },
    list3terms: dcgTerms(L3.rels, L3.K),
    slide5: { dcg: dcgAt(D.ndcgSlide5.rels, D.ndcgSlide5.K), idcg: idcgAt(D.ndcgSlide5.rels, D.ndcgSlide5.K), ndcg: ndcgAt(D.ndcgSlide5.rels, D.ndcgSlide5.K) },
  };
}

// metrics bars at one K; ids stay fixed so a slider move ticks the same bars
function metricBars(rels, total, K, keys) {
  const sw = metricsSweep(rels, total)[K - 1];
  const all = {
    recall: bar(`Recall@${K}`, sw.recall, 1, { id: "recall" }),
    precision: bar(`Precision@${K}`, sw.precision, 1, { id: "precision" }),
    rr: bar(`Reciprocal rank in top ${K}`, rr(rels, K), 1, { id: "rr" }),
    ndcg: bar(`nDCG@${K}`, sw.ndcg, 1, { id: "ndcg" }),
  };
  return { bars: keys.map((k) => all[k]), sw };
}

// Ranked list + top-K slider + live bars. rels = grades best-effort in rank order; ids = chunk names; total = relevant chunks that exist.
function rankedEl({ rels, ids, total, K0, keys, graded = false }) {
  return (ctx, info) => {
    const list = h(
      "ol",
      { class: "u6-ranked", "aria-label": "Ranked retrieved chunks" },
      ...rels.map((g, i) =>
        h(
          "li",
          { class: `u6-rk ${g > 0 ? "is-rel" : "is-nrel"}` },
          h("span", { class: "u6-rk-n" }, `Rank ${i + 1}`),
          h("span", { class: "u6-rk-t" }, ids ? `Chunk ${ids[i]}` : `Result ${i + 1}`),
          h("span", { class: "u6-rk-m" }, g > 0 ? (graded ? `relevant, grade ${g}` : "relevant") : graded ? "not relevant, grade 0" : "not relevant"),
        ),
      ),
    );
    const barsHost = h("div", { class: "u6-rk-bars" });
    const status = h("p", { class: "sr-only", role: "status" });
    let seen = new Map();
    const paint = (K, animate) => {
      [...list.children].forEach((li, i) => li.classList.toggle("is-in", i < K));
      const { bars } = metricBars(rels, total, K, keys);
      seen = renderRows(barsHost, { rows: [{ bars }] }, { prev: seen, ctx, animate });
      status.textContent = `Top ${K}: ${relevantIn(rels, K)} of ${total} relevant found. ${bars.map((b) => `${b.label} ${b.text}`).join(", ")}.`;
    };
    const slider = rangeField("Top K (how many results are kept)", { min: 1, max: rels.length, value: K0, show: (v) => `K = ${v}` }, (K) => paint(K, true));
    paint(K0, false);
    if (info.animate) info.later(() => paint(K0, true));
    return h("div", { class: "u6-rkbox" }, list, slider.el, barsHost, status);
  };
}

const LEG_REL = [{ t: "relevant", cls: "is-win" }, { t: "not relevant", cls: "is-off" }];

export function metricsStates() {
  const f = metricsFacts();
  const TL = D.ndcgExample.rels;
  const ndcgRows = (terms, ideal) => [
    { label: `DCG@${ND.K}, actual order ${grades(ND.rels)}`, bars: terms.map((t) => bar(`rank ${t.rank}, grade ${t.rel}`, t.term, 7, { id: `a${t.rank}` })) },
    { label: `IDCG@${ND.K}, ideal order ${grades(idealRels(ND.rels))}`, bars: ideal.map((t) => bar(`rank ${t.rank}, grade ${t.rel}`, t.term, 7, { id: `i${t.rank}` })) },
  ];
  return [
    {
      legend: [{ t: "stage", hue: "ctx" }, { t: "metric", hue: "query" }],
      rows: [
        { label: "The pipeline", chips: [chip("retriever", "returns a ranked list", "ctx"), chip("ranked chunks", "scored here", "query", "is-on", "probe"), chip("generator", "writes the answer", "ctx"), chip("final answer", "scored separately", "ctx")] },
        { label: "Four retrieval metrics read the ranked list", chips: [chip("Recall@K", "did we find everything?", "query"), chip("Precision@K", "how pure is the list?", "query"), chip("MRR", "how early is the first hit?", "query"), chip("nDCG", "are the best chunks first?", "query")] },
      ],
    },
    {
      legend: LEG_REL,
      rows: [
        { label: `Recall@K: relevant found / relevant that exist (${RC.total} exist)`, el: rankedEl({ rels: RC.rels, ids: RC.chunkIds, total: RC.total, K0: RC.K, keys: ["recall"] }) },
        { chips: [chip(f4(f.recall), `K = ${RC.K}: ${RC.total} / ${RC.total}`, null, "is-win", "rc"), chip(f4(f.recallHalf), "if 4 had existed: 2 / 4", null, "is-off", "rc4")] },
      ],
    },
    {
      legend: LEG_REL,
      rows: [
        { label: "Precision@K: relevant found / K", el: rankedEl({ rels: RC.rels, ids: RC.chunkIds, total: RC.total, K0: RC.K, keys: ["recall", "precision"] }) },
        { chips: [chip(f2(f.precision), `K = ${RC.K}: ${relevantIn(RC.rels, RC.K)} / ${RC.K}`, null, "is-miss", "pc")] },
      ],
      note: `${relevantIn(RC.rels, RC.K)} of ${RC.K} retrieved chunks are relevant; ${Math.round(100 * (1 - f.precision))}% are not.`,
    },
    {
      legend: [{ t: "first hit", cls: "is-win" }],
      rows: [
        { label: "Rank of the first relevant result, per query", chips: D.mrrExample.ranks.map((r, i) => chip(`rank ${r}`, `query ${i + 1}`, null, "is-on", `q${i}`)) },
        { label: "Reciprocal rank 1 / rank", bars: D.mrrExample.ranks.map((r, i) => bar(`query ${i + 1}`, 1 / r, 1, { id: `r${i}` })) },
        { label: "Mean over the queries", bars: [bar("MRR", f.mrr, 1, { id: "mrr" })] },
      ],
    },
    {
      rows: [
        {
          table: {
            caption: `DCG@${ND.K} for grades ${grades(ND.rels)}`,
            head: ["rank i", "grade", "gain 2ʳᵉˡ − 1", "discount log₂(i + 1)", "term"],
            rows: f.terms.map((t) => [t.rank, t.rel, t.gain, f4(t.discount), f4(t.term)]),
          },
        },
        { label: "Terms add up to DCG", bars: [bar(`DCG@${ND.K}`, f.dcg, f.idcg, { id: "dcg" })] },
      ],
    },
    {
      legend: [{ t: "actual order", cls: "is-on" }, { t: "ideal order", cls: "is-win" }],
      rows: [
        ...ndcgRows(f.terms, f.ideal),
        { label: "Ratio", bars: [bar("DCG", f.dcg, f.idcg, { id: "tdcg" }), bar("IDCG", f.idcg, f.idcg, { id: "tidcg" }), bar("nDCG = DCG / IDCG", f.ndcg, 1, { id: "tn" })] },
      ],
    },
    {
      legend: LEG_REL,
      rows: [
        { label: `One list, four metrics. Grades ${grades(TL)}; ${TL.filter((g) => g > 0).length} relevant chunks exist`, el: rankedEl({ rels: TL, total: TL.filter((g) => g > 0).length, K0: ND.K, keys: ["recall", "precision", "rr", "ndcg"], graded: true }) },
      ],
      note: "Move K and read recall and precision.",
    },
    {
      legend: [{ t: "primary form", cls: "is-win" }, { t: "variant", cls: "is-off" }],
      rows: [
        { label: `Recall on ${grades(L2.rels)} with ${L2.total} relevant existing`, bars: [bar("coverage recall (primary)", f.list2.recall, 1, { id: "cov" }), bar("hit rate (alternative)", f.hit, 1, { id: "hit" })] },
        { label: `IDCG@${MS.K}: retrieved-only against textbook (one missed grade-3 chunk)`, bars: [bar("IDCG, retrieved only (primary)", f.idcg, f.idcgBook, { id: "id1", fmt: f4 }), bar("IDCG, textbook", f.idcgBook, f.idcgBook, { id: "id2", fmt: f4 })] },
        { label: "nDCG", bars: [bar("retrieved-only IDCG", f.ndcg, 1, { id: "nd1" }), bar("textbook IDCG", f.ndcgBook, 1, { id: "nd2" })] },
      ],
    },
  ];
}

export const metricsFigure = rowsFigure(() => metricsStates());

/** nDCG one step at a time (Step part). */
export function ndcgSteps() {
  const f = metricsFacts();
  const gains = f.terms.map((t) => String(t.gain));
  const chipsOf = (vals, sub, cls) => vals.map((v, i) => chip(String(v), `${sub} ${i + 1}`, null, cls, `c${i}`));
  const [t, ti] = [f.terms, f.ideal];
  return [
    {
      label: "Read the grades",
      caption: `The four results have grades ${grades(ND.rels)}.`,
      latex: TEX`rel=${grades(ND.rels).replace(/[[\]]/g, "")}`,
      values: { grades: grades(ND.rels), K: String(ND.K) },
      rows: [{ label: "Grade at each rank", chips: chipsOf(ND.rels, "rank", "is-on") }],
    },
    {
      label: "Gain 2ʳᵉˡ − 1",
      caption: `A grade-3 result is worth 7, not 3: ${gains.join(", ")}.`,
      latex: TEX`2^{rel}-1\ \to\ ${gains.join(",\\,")}`,
      values: { gains: gains.join(", ") },
      highlight: "gains",
      rows: [{ label: "Gain at each rank", chips: chipsOf(gains, "rank", "is-on") }],
    },
    {
      label: "Discount log₂(i + 1)",
      caption: `Lower ranks are divided by a growing number: ${t.map((x) => f4(x.discount)).join(", ")}.`,
      latex: TEX`\log_2(i+1)\ \to\ ${t.map((x) => f4(x.discount)).join(",\\,")}`,
      values: { discounts: t.map((x) => f4(x.discount)).join(", ") },
      highlight: "discounts",
      rows: [{ label: "Discount at each rank", chips: chipsOf(t.map((x) => f4(x.discount)), "rank", "is-on") }],
    },
    {
      label: "Terms and DCG",
      caption: `Gain divided by discount: ${t.map((x) => f4(x.term)).join(", ")}. They add up to DCG@${ND.K} = ${f4(f.dcg)}.`,
      latex: TEX`\text{DCG@}${ND.K}=${t.map((x) => f4(x.term)).join("+")}=${f4(f.dcg)}`,
      values: { "DCG@4": f4(f.dcg) },
      highlight: "DCG@4",
      rows: [{ label: "Term at each rank", bars: t.map((x) => bar(`rank ${x.rank}, grade ${x.rel}`, x.term, 7, { id: `a${x.rank}` })) }],
    },
    {
      label: "The ideal order",
      caption: `Sort the grades best first: ${grades(idealRels(ND.rels))}. The same arithmetic gives IDCG@${ND.K} = ${f4(f.idcg)}.`,
      latex: TEX`\text{IDCG@}${ND.K}=${ti.map((x) => f4(x.term)).join("+")}=${f4(f.idcg)}`,
      values: { "DCG@4": f4(f.dcg), "IDCG@4": f4(f.idcg) },
      highlight: "IDCG@4",
      rows: [
        { label: "Actual order", bars: t.map((x) => bar(`rank ${x.rank}, grade ${x.rel}`, x.term, 7, { id: `a${x.rank}` })) },
        { label: "Ideal order", bars: ti.map((x) => bar(`rank ${x.rank}, grade ${x.rel}`, x.term, 7, { id: `i${x.rank}` })) },
      ],
    },
    {
      label: "Divide: nDCG",
      caption: `nDCG@${ND.K} = ${f4(f.dcg)} / ${f4(f.idcg)} = ${f4(f.ndcg)}. If the retriever missed a grade-3 chunk, the textbook IDCG is ${f4(f.idcgBook)} and nDCG falls to ${f4(f.ndcgBook)}.`,
      latex: TEX`\text{nDCG@}${ND.K}=\dfrac{${f4(f.dcg)}}{${f4(f.idcg)}}=${f4(f.ndcg)}`,
      values: { "nDCG@4": f4(f.ndcg), "textbook IDCG": f4(f.idcgBook), "textbook nDCG": f4(f.ndcgBook) },
      highlight: "nDCG@4",
      legend: [{ t: "primary form", cls: "is-win" }, { t: "variant", cls: "is-off" }],
      rows: [
        {
          label: "Both forms, side by side",
          chips: [chip(f4(f.ndcg), `retrieved-only IDCG ${f4(f.idcg)}`, null, "is-win", "n1"), chip(f4(f.ndcgBook), `textbook IDCG ${f4(f.idcgBook)}`, null, "is-off", "n2")],
        },
      ],
    },
  ];
}
