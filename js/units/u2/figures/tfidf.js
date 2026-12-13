// Figures of 2.3 (bag of words, TF-IDF, vector space model). Table cells fill as TF x IDF multiply; IDF bars shrink for common words.
import { cosine, countMatrix, documentFrequency, rankDocuments, termFrequency, tfidf, tokenize, vocabulary } from "../../../core/tfidf.js";
import { T, h } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { watchOverflow } from "../../../ui/dom.js";
import { rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { subject as bowText } from "../text/u2-3-1.js";
import { subject as tfText } from "../text/u2-3-2.js";
import { subject as vsmText } from "../text/u2-3-3.js";
import { angleState, bar } from "./cosine.js";
import { playSeq, popIn } from "./slide.js";

const int = (x) => fmt(x, 0);
const f4 = (x) => fmt(x, 4);
const nice = (w) => ({ i: "I", nlp: "NLP", ai: "AI" })[w] ?? w;
const chips = (ws, pre, cls = () => "") => ws.map((t, i) => ({ id: `${pre}${i}`, t: nice(t), cls: cls(t, i) }));
export const TFIDF_LEGEND = [{ t: "TF: share of this document", hue: "tf" }, { t: "IDF: rarity across documents", hue: "idf" }, { t: "TF-IDF: the product", hue: "tfidf" }];

// ---- 2.3.1 bag of words and TF ----
export function bowFacts() {
  const toks = tokenize(bowText.data.docs[0]);
  const vocab = vocabulary([toks]);
  const [counts] = countMatrix([toks], vocab);
  const tf = termFrequency([counts])[0];
  const sd = bowText.data.slideDocs.map((d) => tokenize(d));
  const sv = vocabulary(sd);
  const sc = countMatrix(sd, sv);
  const [a, b] = bowText.data.orderDocs.map((d) => tokenize(d));
  const ov = vocabulary([a, b]);
  const [ra, rb] = countMatrix([a, b], ov);
  const cat = tokenize(bowText.data.catDoc[0]);
  const cv = vocabulary([cat]);
  return {
    toks,
    vocab,
    counts,
    tf,
    tfSum: tf.reduce((x, y) => x + y, 0),
    sv,
    sc,
    sdf: documentFrequency(sc),
    ov,
    order: { a: ra, b: rb, same: ra.every((x, i) => x === rb[i]) },
    cat: { toks: cat, vocab: cv, tf: termFrequency(countMatrix([cat], cv))[0] },
  };
}
export function bowStates() {
  const f = bowFacts();
  const N = f.toks.length;
  const names = f.vocab.map(nice);
  return [
    {
      rows: [
        { label: "Document", chips: chips(f.toks, "t") },
        { label: "Bag of words: one slot per vocabulary word", chips: names.map((n, i) => ({ id: `v${i}`, t: n, sub: `count ${int(f.counts[i])}`, hue: "tf" })) },
      ],
      note: "Each word falls into its slot and the slot counts the chips. Order is not kept.",
    },
    {
      legend: [{ t: "in every document", cls: "is-off" }, { t: "in one document only", cls: "is-win" }],
      rows: f.sc.map((row, d) => ({
        label: `Doc ${int(d + 1)}: ${bowText.data.slideDocs[d]}`,
        chips: f.sv.map((w, j) => ({ id: `d${d}${w}`, t: nice(w), sub: int(row[j]), cls: row[j] === 0 ? "is-off" : f.sdf[j] === f.sc.length ? "is-off" : "is-win" })),
      })),
      note: "AI and is have count 1 in every document; changing has count 1 in one.",
    },
    {
      rows: [
        { label: bowText.data.catDoc[0], chips: chips(f.cat.toks, "c", (t) => (t === "cat" ? "is-win" : "")) },
        { label: "TF = count / words in the document", bars: f.cat.vocab.map((w, j) => bar(`tf${w}`, nice(w), f.cat.tf[j], 1)) },
      ],
    },
    {
      rows: [
        { label: `${int(N)} words`, chips: chips(f.toks, "t") },
        { label: "TF of each word (the values add up to 1)", bars: f.vocab.map((w, j) => bar(`tf${w}`, nice(w), f.tf[j], 1)) },
      ],
      note: `Counts add up to ${int(N)}, the TFs to ${f4(f.tfSum)}.`,
    },
    {
      legend: [{ t: "same vector", cls: "is-win" }],
      rows: bowText.data.orderDocs.map((d, i) => ({ label: `"${d}"`, chips: f.ov.map((w, j) => ({ id: `o${i}${w}`, t: w, sub: int((i ? f.order.b : f.order.a)[j]), cls: "is-win" })) })),
      note: f.order.same ? "The two count vectors are identical." : "",
    },
  ];
}
export const bowFigure = rowsFigure(() => bowStates());

export function bowSteps() {
  const f = bowFacts();
  const N = f.toks.length;
  const names = f.vocab.map(nice);
  return [
    { label: "Count the words", caption: `The document has ${int(N)} words.`, values: { "words N": int(N) }, highlight: "words N", rows: [{ chips: chips(f.toks, "t") }] },
    { label: "Count each distinct word", caption: "One count per vocabulary word.", values: Object.fromEntries(names.map((n, j) => [n, int(f.counts[j])])), rows: [{ bars: f.vocab.map((w, j) => bar(`c${w}`, nice(w), f.counts[j], 2, 0)) }] },
    { label: "Divide by N", caption: "Divide each count by the number of words in the document.", latex: T`\mathrm{TF}(\text{I})=\dfrac{${int(f.counts[0])}}{${int(N)}}=${f4(f.tf[0])}`, values: Object.fromEntries(names.map((n, j) => [`TF(${n})`, f.tf[j]])), highlight: "TF(I)", rows: [{ bars: f.vocab.map((w, j) => bar(`t${w}`, nice(w), f.tf[j], 1)) }] },
    { label: "Check the total", caption: "The TF values of one document add up to 1.", values: { "sum of TF": f.tfSum }, highlight: "sum of TF", rows: [{ bars: [bar("s", "sum of TF", f.tfSum, 1)] }] },
  ];
}
export const bowStepper = steppedFigure(() => bowSteps());

// ---- 2.3.2 TF-IDF ----
export function tfidfFacts() {
  const m = tfidf(tfText.data.docs);
  const iv = tfidf(tfText.data.intuitionDocs);
  const v = tfidf(tfText.data.varDocs);
  const lec = tfidf(tfText.data.lecturerDocs);
  const ln = tfidf(tfText.data.lecturerDocs, { base: Math.E });
  const sk = tfidf(tfText.data.lecturerDocs, { variant: "sklearn" });
  const at = (mm, w) => mm.vocab.indexOf(w);
  const cell = (mm, d, w) => ({ tf: mm.tf[d][at(mm, w)], df: mm.df[at(mm, w)], idf: mm.idf[at(mm, w)], w: mm.tfidf[d][at(mm, w)], count: mm.counts[d][at(mm, w)], len: mm.lengths[d] });
  return {
    m,
    iv,
    N: m.N,
    nlp1: cell(m, 0, "nlp"),
    ai3: cell(m, 2, "ai"),
    i1: cell(m, 0, "i"),
    amazing3: cell(m, 2, "amazing"),
    changing: cell(iv, 1, "changing"),
    aiEvery: cell(iv, 1, "ai"),
    var: { idf: Object.fromEntries(v.vocab.map((w, j) => [w, v.idf[j]])), bD1: cell(v, 0, "b"), dD3: cell(v, 2, "d"), aD1: cell(v, 0, "a") },
    lec: { cat: lec.idf[at(lec, "cat")], the: lec.idf[at(lec, "the")], catLn: ln.idf[at(ln, "cat")], theLn: ln.idf[at(ln, "the")], theSk: sk.idf[at(sk, "the")], N: lec.N },
    sk,
    ln,
  };
}

// table whose TF-IDF cells fill one after another: each shows its TF x IDF and counts up to the product; zero cells stay blank
const tfTable = () => (ctx, info) => {
  const f = tfidfFacts();
  const m = f.m;
  const cells = [];
  const body = m.tokens.map((_, d) =>
    h(
      "tr",
      {},
      h("th", { scope: "row" }, `Doc ${int(d + 1)}`),
      ...m.vocab.map((w, j) => {
        if (!m.tf[d][j]) return h("td", { class: "u2-cell is-zero" }, "0");
        const v = h("span", { class: "u2-w" }, f4(m.tfidf[d][j]));
        const td = h("td", { class: `u2-cell${d === 0 && w === "nlp" ? " is-win" : ""}`, "data-hue": "tfidf" }, v, h("span", { class: "u2-op" }, `${f4(m.tf[d][j])} × ${f4(m.idf[j])}`));
        cells.push({ td, v, to: m.tfidf[d][j] });
        return td;
      }),
    ),
  );
  const idfRow = h("tr", { class: "u2-idf-row" }, h("th", { scope: "row" }, "IDF"), ...m.vocab.map((w, j) => h("td", { "data-hue": "idf" }, f4(m.idf[j]))));
  const table = h("table", { class: "data-table u2-tf" }, h("caption", {}, "TF-IDF = TF × IDF, N = 3 documents"), h("thead", {}, h("tr", {}, h("th", { scope: "col" }, ""), ...m.vocab.map((w) => h("th", { scope: "col" }, nice(w))))), h("tbody", {}, ...body, idfRow));
  const wrap = h("div", { class: "u2-scroll" }, table);
  watchOverflow(wrap, "TF-IDF table");
  if (info.animate && ctx.motion.live()) {
    info.later(() => {
      cells.forEach((c) => c.td.classList.add("is-pending"));
      const each = cells.map((c) => () => {
        c.td.classList.remove("is-pending");
        popIn(ctx, c.td);
        ctx.motion.tween(c.v, 0, c.to, { dur: 360, fmt: f4 });
      });
      playSeq(wrap, each, Math.min(220, 2800 / each.length));
    });
  }
  return wrap;
};

export function tfidfStates() {
  const f = tfidfFacts();
  const iv = f.iv;
  const m = f.m;
  const perDoc = iv.tokens.map((toks, d) => ({
    label: `Doc ${int(d + 1)}`,
    chips: toks.map((w, k) => {
      const idf = iv.idf[iv.vocab.indexOf(w)];
      return { id: `d${d}${k}`, t: nice(w), sub: `IDF ${f4(idf)}`, hue: "idf", cls: idf === 0 ? "is-off" : "is-win" };
    }),
  }));
  const top = Math.log10(iv.N);
  const word = (key, name, c, N) => [
    bar(`${key}tf`, `${name}: TF`, c.tf, 1),
    bar(`${key}df`, `${name}: DF / N`, c.df / N, 1),
    bar(`${key}idf`, `${name}: IDF`, c.idf, top),
  ];
  const doc1 = m.vocab.map((w, j) => ({ w, v: m.tfidf[0][j] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  return [
    { legend: [{ t: "common word, IDF 0", cls: "is-off" }, { t: "word of one document", cls: "is-win" }], rows: perDoc, note: "AI and is: IDF 0. changing: the largest IDF." },
    { legend: TFIDF_LEGEND, rows: [{ label: "changing in Doc 2", bars: word("c", "changing", f.changing, iv.N) }, { label: "AI in Doc 2", bars: word("a", "AI", f.aiEvery, iv.N) }], note: `IDF = log10(N / DF) with N = ${int(iv.N)}.` },
    {
      legend: TFIDF_LEGEND,
      rows: [
        { label: "changing in Doc 2: TF × IDF", bars: [bar("ctf", "TF", f.changing.tf, 0.5), bar("cidf", "IDF", f.changing.idf, 0.5), bar("cw", "TF × IDF", f.changing.w, 0.5)] },
        { label: "AI in Doc 2: DF = N, so IDF = 0", bars: [bar("atf", "TF", f.aiEvery.tf, 0.5), bar("aidf", "IDF", f.aiEvery.idf, 0.5), bar("aw", "TF × IDF", f.aiEvery.w, 0.5)] },
      ],
    },
    {
      legend: TFIDF_LEGEND,
      rows: [
        { label: `Documents: ${tfText.data.docs.join(" / ")}`, bars: m.vocab.map((w, j) => bar(`idf${w}`, `IDF of ${nice(w)}`, m.idf[j], Math.max(...m.idf))) },
        { el: tfTable() },
      ],
      note: `Each cell is TF × IDF. NLP in Doc 1 is ${f4(f.nlp1.tf)} × ${f4(f.nlp1.idf)} = ${f4(f.nlp1.w)}.`,
    },
    {
      legend: TFIDF_LEGEND,
      rows: [{ label: "TF-IDF of Doc 1", bars: [...doc1.map((x) => bar(`r${x.w}`, nice(x.w), x.v, doc1[0].v)), bar("rai", "a word in every document (AI, Doc 2)", f.aiEvery.w, doc1[0].v)] }],
      note: "The word that marks the document tops the chart; a word in every document is flat at 0.",
    },
  ];
}
export const tfidfFigure = rowsFigure(() => tfidfStates());

/** Step part: one cell, NLP in Doc 1. Last step compares the three conventions. */
export function tfidfSteps() {
  const f = tfidfFacts();
  const c = f.nlp1;
  const N = f.N;
  const doc = f.m.tokens[0];
  const sk = tfidf(tfText.data.docs, { variant: "sklearn" });
  const sj = sk.vocab.indexOf("nlp");
  const dochips = [{ chips: doc.map((w, i) => ({ id: `w${i}`, t: nice(w), cls: w === "nlp" ? "is-win" : "" })) }];
  const bars = (items) => [...dochips, { bars: items }];
  const tf = bar("tf", "TF", c.tf, 1);
  const idf = bar("idf", "IDF", c.idf, 0.5);
  return [
    { label: "Count", caption: `NLP occurs ${int(c.count)} time in Doc 1.`, latex: T`C=${int(c.count)}`, values: { count: int(c.count) }, rows: dochips },
    { label: "Length", caption: `Doc 1 has ${int(c.len)} words.`, latex: T`L_d=${int(c.len)}`, values: { "words in the document": int(c.len) }, rows: dochips },
    { label: "TF", caption: "Term frequency: the count over the length.", latex: T`\mathrm{TF}=\dfrac{${int(c.count)}}{${int(c.len)}}=${f4(c.tf)}`, values: { TF: c.tf }, highlight: "TF", rows: bars([tf]) },
    { label: "DF", caption: `NLP appears in ${int(c.df)} of the ${int(N)} documents.`, latex: T`\mathrm{DF}=${int(c.df)},\;N=${int(N)}`, values: { DF: int(c.df), N: int(N) }, rows: bars([tf, bar("df", "DF / N", c.df / N, 1)]) },
    { label: "IDF", caption: "Inverse document frequency: log10 of N over DF.", latex: T`\mathrm{IDF}=\log_{10}\dfrac{${int(N)}}{${int(c.df)}}=${f4(c.idf)}`, values: { IDF: c.idf }, highlight: "IDF", rows: bars([tf, idf]) },
    { label: "TF-IDF", caption: "Multiply the two.", latex: T`\mathrm{TF\text{-}IDF}=${f4(c.tf)}\times${f4(c.idf)}=${f4(c.w)}`, values: { "TF-IDF": c.w }, highlight: "TF-IDF", rows: bars([tf, idf, bar("w", "TF × IDF", c.w, 0.5)]) },
    {
      label: "Compare conventions",
      caption: "The same cell under three conventions: base 10, natural log and scikit-learn.",
      values: { "log base 10": c.w, "natural log": f.m.tf[0][f.m.vocab.indexOf("nlp")] * tfidf(tfText.data.docs, { base: Math.E }).idf[f.m.vocab.indexOf("nlp")], "scikit-learn (smoothed IDF, row length 1)": sk.tfidf[0][sj] },
      rows: bars([bar("a", "base 10", c.w, 0.5), bar("b", "natural log", f.m.tf[0][f.m.vocab.indexOf("nlp")] * tfidf(tfText.data.docs, { base: Math.E }).idf[f.m.vocab.indexOf("nlp")], 0.5), bar("c", "scikit-learn", sk.tfidf[0][sj], 0.5)]),
    },
  ];
}
export const tfidfStepper = steppedFigure(() => tfidfSteps());

// ---- 2.3.3 vector space model ----
export function vsmFacts() {
  const d = vsmText.data;
  const slide = d.slideDocs;
  const sv = d.vocab;
  const sc = countMatrix(slide, sv);
  const m = tfidf(d.docs);
  const r = rankDocuments(m, d.queries[0]);
  const cd = d.countDocs.map((x) => tokenize(x));
  const cv = vocabulary(cd);
  const cc = countMatrix(cd, cv);
  const ct = tfidf(d.countDocs);
  const q = r.vector;
  const n = (v) => Math.sqrt(v.reduce((a, x) => a + x * x, 0));
  return {
    sv,
    sc,
    slideCos: cosine(sc[0], sc[1]),
    m,
    rank: r,
    queryNorm: n(q),
    doc3Norm: n(m.tfidf[2]),
    dot3: q.reduce((a, x, i) => a + x * m.tfidf[2][i], 0),
    countCos: cosine(cc[0], cc[1]),
    tfidfCos: cosine(ct.tfidf[0], ct.tfidf[1]),
    cv,
    cc,
  };
}
export function vsmStates() {
  const f = vsmFacts();
  const [u, v] = f.sc;
  const ang = (a) => (Math.acos(Math.max(-1, Math.min(1, a))) * 180) / Math.PI;
  const deg = ang(f.slideCos);
  const spec = { alt: "Two document vectors with the angle between them", arrows: [{ id: "a", label: "cat dog", angle: 0, len: Math.hypot(...u), hue: "a" }, { id: "b", label: "cat bird", angle: deg, len: Math.hypot(...v), hue: "b" }], arc: "b", read: [{ k: "cosine", v: f.slideCos, d: 4 }] };
  const m = f.m;
  const r = f.rank;
  const q = { label: "query: AI amazing", cells: r.vector };
  return [
    angleState(spec, { legend: [{ t: "cat dog = [1, 1, 0]", hue: "a" }, { t: "cat bird = [1, 0, 1]", hue: "b" }], rows: [{ chips: f.sc.map((row, i) => ({ id: `dv${i}`, t: i ? "cat bird" : "cat dog", sub: `[${row.map(int).join(", ")}]`, hue: i ? "b" : "a" })) }] }),
    angleState(spec, { legend: [{ t: "cat dog", hue: "a" }, { t: "cat bird", hue: "b" }], rows: [{ chips: [{ id: "dot", t: "A · B", sub: int(u.reduce((s, x, i) => s + x * v[i], 0)) }, { id: "na", t: "|A|", sub: f4(Math.hypot(...u)) }, { id: "nb", t: "|B|", sub: f4(Math.hypot(...v)) }, { id: "cos", t: "cosine", sub: f4(f.slideCos), cls: "is-win" }] }] }),
    {
      rows: [
        { chips: [{ id: "q", t: "query", sub: "AI amazing", cls: "is-new" }] },
        { label: "Documents ranked by cosine with the query (best first)", bars: r.order.map((i, k) => bar(`rk${i}`, `${int(k + 1)}. Doc ${int(i + 1)}`, Number.isNaN(r.scores[i]) ? 0 : r.scores[i], 1)) },
      ],
      note: "The query becomes a vector over the same vocabulary, then every document is ranked by its angle to it.",
    },
    {
      legend: TFIDF_LEGEND,
      rows: [
        { table: { caption: "TF-IDF weights over the shared vocabulary", head: ["", ...m.vocab.map(nice)], rows: [[q.label, ...q.cells.map(f4)], ...m.tfidf.map((row, i) => [`Doc ${int(i + 1)}`, ...row.map(f4)])] } },
        { label: "Cosine with the query", bars: r.order.map((i) => bar(`c${i}`, `Doc ${int(i + 1)}`, Number.isNaN(r.scores[i]) ? 0 : r.scores[i], 1)) },
      ],
    },
    {
      rows: [
        { label: "Plain counts: the, sat and on are shared", bars: [bar("cc", "cosine of the count vectors", f.countCos, 1)] },
        { label: "TF-IDF vectors", bars: [bar("tc", "cosine of the TF-IDF vectors", f.tfidfCos, 1)] },
      ],
      note: "Cosine of the count vectors, then of the TF-IDF vectors.",
    },
    {
      legend: [{ t: "use", cls: "is-win" }, { t: "limit", cls: "is-miss" }],
      rows: [
        { label: "Used for", chips: ["search engines", "information retrieval", "document clustering", "spam detection", "document similarity"].map((t, i) => ({ id: `u${i}`, t, cls: "is-win" })) },
        { label: "Limits", chips: ["ignores word order", "every word on its own", "no meaning or context", "sparse, high-dimensional"].map((t, i) => ({ id: `l${i}`, t, cls: "is-miss" })) },
      ],
    },
  ];
}
export const vsmFigure = rowsFigure(() => vsmStates());

/** Step part: rank three documents for the query AI amazing. */
export function vsmSteps() {
  const f = vsmFacts();
  const r = f.rank;
  const m = f.m;
  const bars = (ids) => [{ bars: ids.map((i) => bar(`c${i}`, `Doc ${int(i + 1)}`, Number.isNaN(r.scores[i]) ? 0 : r.scores[i], 1)) }];
  const j = (w) => m.vocab.indexOf(w);
  return [
    { label: "Vectorise the query", caption: "The query AI amazing has TF 1/2 for each word, then the document IDF.", latex: T`q=[\,${r.vector.map(f4).join(",\\,")}\,]`, values: { "query vector": r.vector.map(f4).join(", ") }, rows: [{ table: { caption: "Query weights", head: m.vocab.map(nice), rows: [r.vector.map(f4)] } }] },
    { label: "Dot product with Doc 3", caption: "Multiply matching weights and add.", latex: T`q\cdot d_3=${f4(r.vector[j("ai")])}\times${f4(m.tfidf[2][j("ai")])}+${f4(r.vector[j("amazing")])}\times${f4(m.tfidf[2][j("amazing")])}=${f4(f.dot3)}`, values: { "q · d3": f.dot3 }, highlight: "q · d3", rows: bars([]) },
    { label: "Lengths", caption: "The length of the query and of Doc 3.", latex: T`\lVert q\rVert=${f4(f.queryNorm)},\;\lVert d_3\rVert=${f4(f.doc3Norm)}`, values: { "|q|": f.queryNorm, "|d3|": f.doc3Norm }, rows: bars([]) },
    { label: "Cosine with Doc 3", caption: "Divide the dot product by both lengths.", latex: T`\cos(q,d_3)=\dfrac{${f4(f.dot3)}}{${f4(f.queryNorm)}\times${f4(f.doc3Norm)}}=${f4(r.scores[2])}`, values: { "cos(q, d3)": r.scores[2] }, highlight: "cos(q, d3)", rows: bars([2]) },
    { label: "The other documents", caption: "Doc 2 shares only AI; Doc 1 shares no word.", values: { "cos(q, d2)": r.scores[1], "cos(q, d1)": r.scores[0] }, rows: bars([2, 1, 0]) },
    { label: "Rank", caption: `Best first: ${r.order.map((i) => `Doc ${int(i + 1)}`).join(", ")}.`, values: { ranking: r.order.map((i) => `Doc ${int(i + 1)}`).join(", ") }, highlight: "ranking", rows: bars(r.order) },
  ];
}
export const vsmStepper = steppedFigure(() => vsmSteps());
