// Figures of 2.2.2 (estimating probabilities) and 2.2.3 (smoothing). Every number comes from js/core.
import { BOS, EOS, addK, bigramProb, bigramRow, countNgrams, sentenceProb, sentenceTokens, unseenMass } from "../../../core/ngram.js";
import { T, h } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { rangeField } from "../../../ui/forms.js";
import { renderRows, rowsFigure, steppedFigure } from "../../u1/figures/rows.js";
import { subject as mleText } from "../text/u2-2-2.js";
import { subject as smText } from "../text/u2-2-3.js";
import { E, M, B, pk } from "../kit.js";
import { chainRow } from "./chain.js";
import { bar } from "./cosine.js";
import { model } from "./lang.js";

const int = (x) => fmt(x, 0);
const f4 = (x) => fmt(x, 4);
const sum = (v) => v.reduce((a, b) => a + b, 0);
/** Token as written in the exam style: I, NLP, AI keep their capitals; markers stay in angle brackets. */
export const disp = (t) => ({ i: "I", nlp: "NLP", ai: "AI" })[t] ?? t;
const pairLabel = (f) => `P(${disp(f.next)} | ${disp(f.prev)})`;
const corpus = (id) => mleText.data.corpora.find((c) => c.id === id);

// ---- 2.2.2 ----
export function mleFacts() {
  const [a, b, c] = ["ex11", "exam", "trigram"].map(corpus);
  const m11 = model(a.sentences, a.boundary);
  const exam = model(b.sentences, b.boundary);
  const tri = model(c.sentences, c.boundary);
  const test = sentenceProb(exam, sentenceTokens(b.test, { boundary: true }));
  const zero = sentenceProb(exam, sentenceTokens(b.zeroTest, { boundary: true }));
  const tris = countNgrams(c.sentences.map((s) => sentenceTokens(s, { boundary: false })), 3);
  return {
    m11,
    exam,
    like: { row: ["nlp", "python", "coffee"].map((w) => ({ w, p: bigramProb(m11, "like", w), n: m11.bigram.get(`like ${w}`) ?? 0 })), c: m11.context.get("like"), all: m11.N },
    iRow: { like: bigramProb(m11, "i", "like"), love: bigramProb(m11, "i", "love"), c: m11.context.get("i") },
    reverse: bigramProb(m11, "like", "i"),
    test,
    zero,
    iLove: tri.bigram.get("i love"),
    pAIBi: bigramProb(tri, "love", "ai"),
    pAITri: (tris.get("i love ai") ?? 0) / (tri.bigram.get("i love") ?? 1),
  };
}
const factorsOf = (sp) => sp.factors.map((f) => ({ t: pairLabel(f), p: f.p }));

export function mleStates() {
  const f = mleFacts();
  const m = f.exam;
  const hists = [BOS, ...m.vocab.filter((w) => w !== EOS)];
  const table = { caption: "Bigram counts C(history, next) with markers", head: ["history", ...m.vocab.map(disp)], rows: hists.map((hh) => [disp(hh), ...m.vocab.map((w) => int(m.bigram.get(`${hh} ${w}`) ?? 0))]) };
  const ex11 = corpus("ex11").sentences;
  const sentRow = (s, i) => {
    const ws = s.split(/\s+/);
    return { label: i ? "" : "Corpus", chips: ws.map((t, k) => ({ id: `s${i}${k}`, t, cls: t === "like" ? "is-win" : k > 0 && ws[k - 1] === "like" ? "is-new" : "" })) };
  };
  return [
    { rows: [{ table }, { label: "Row of I divided by its total, 3", bars: [bar("l", "P(like | I)", bigramProb(m, "i", "like"), 1), bar("v", "P(love | I)", bigramProb(m, "i", "love"), 1)] }], note: "Each row of counts, divided by its own total, becomes a row of probabilities." },
    {
      legend: [{ t: "like", cls: "is-win" }, { t: "the word after like", cls: "is-new" }],
      rows: [...ex11.map(sentRow), { label: `like starts ${int(f.like.c)} pairs`, bars: f.like.row.map((x) => bar(`k${x.w}`, `P(${disp(x.w)} | like)`, x.p, 1)) }],
      note: `Count(like) = ${int(f.like.c)}, the pairs that start with like. Not all ${int(f.like.all)} words.`,
    },
    {
      legend: [{ t: "marker", cls: "is-new" }],
      rows: [
        { label: "The sentence wrapped in markers", chips: sentenceTokens(corpus("exam").test, { boundary: true }).map((t, i) => ({ id: `w${i}`, t: disp(t), cls: t === BOS || t === EOS ? "is-new" : "" })) },
        { el: chainRow({ factors: factorsOf(f.test), upTo: "factors" }) },
      ],
      note: "One probability sits on every arrow from the start marker to the end marker.",
    },
    { rows: [{ el: chainRow({ factors: factorsOf(f.test), upTo: "product", root: false }) }], note: `P(${corpus("exam").test}) is the product of the pair probabilities: ${f4(f.test.prob)}.` },
    { rows: [{ el: chainRow({ factors: factorsOf(f.zero), upTo: "product", root: false }) }], note: `love AI was never seen, so its probability is 0 and the product collapses to ${f4(f.zero.prob)}.` },
  ];
}
export const mleFigure = rowsFigure(() => mleStates());

/** Data flow of 2.2.2 on three typed sentences; texts[i] are the sentences. */
export const MLE_FLOW_LABELS = ["Corpus in", "Tokenise and add markers", "Count the pairs", "Count the first words", "Divide", "Look up a row"];
export function mleFlowDef(texts) {
  const sents = texts.map((t) => t.trim()).filter(Boolean);
  const m = model(sents.length ? sents : ["I like NLP"], true);
  const hist = m.vocab.includes("i") ? "i" : m.vocab[0];
  const row = m.vocab.map((w) => ({ w, p: bigramProb(m, hist, w), n: m.bigram.get(`${hist} ${w}`) ?? 0 })).filter((x) => x.n > 0);
  const pairs = [...m.bigram.entries()].map(([k, n]) => `${k.split(" ").map(disp).join(" ")} ${int(n)}`).join("; ");
  const firsts = [...m.context.entries()].map(([k, n]) => `${disp(k)} ${int(n)}`).join("; ");
  const rowText = row.map((x) => `${disp(x.w)} ${f4(x.p)}`).join("; ");
  const boxes = [
    B("corpus", "Corpus", 0, 0, () => M(T`\text{corpus}`, "a few sentences.", { sentences: sents.join(" | ") })),
    B("tok", "Tokens + markers", 1, 0, () => M(T`\langle s\rangle\,w_1\dots w_n\,\langle/s\rangle`, "mark where every sentence starts and ends.", { tokens: m.sentences.map((s) => s.map(disp).join(" ")).join(" | ") })),
    B("pairs", "Count C(pair)", 2, 0, () => M(T`C(w_{n-1}\,w_n)`, "how often each neighbouring pair occurs.", { "pair counts": pairs })),
    B("first", "Count C(first word)", 2, 1, () => M(T`C(w_{n-1})`, "how often each word starts a pair.", { "first-word counts": firsts })),
    B("div", "Divide", 3, 0, () => M(T`P=\dfrac{C(w_{n-1}w_n)}{C(w_{n-1})}`, "the share of the history's pairs that continue with this word.", { [`row of ${disp(hist)}`]: rowText })),
    B("table", "Probability table", 4, 0, () => M(T`P(w_n\mid w_{n-1})`, "one row per history; look a row up to predict the next word.", { vocabulary: m.vocab.map(disp).join(", "), V: int(m.V) }), "--c-prob"),
  ];
  const edges = [E("corpus", "tok", () => `${int(sents.length)} sentences`), E("tok", "pairs", () => "pairs"), E("tok", "first", () => "first words"), E("pairs", "div", () => "C(pair)"), E("first", "div", () => "C(first)"), E("div", "table", () => `[${int(m.V)}] per row`)];
  const steps = [
    { caption: `${int(sents.length)} sentences make the corpus.`, active: ["corpus"], packets: [pk("corpus>tok", "text")], values: { sentences: sents.join(" | ") } },
    { caption: "Lower-case, split into words, wrap each sentence in the two markers.", active: ["tok"], packets: [pk("tok>pairs", "tokens"), pk("tok>first", "tokens")], values: { tokens: m.sentences.map((s) => s.map(disp).join(" ")).join(" | ") } },
    { caption: "Count each neighbouring pair.", active: ["pairs"], packets: [pk("pairs>div", "C(pair)")], values: { "pair counts": pairs } },
    { caption: "Count each word as the first word of a pair.", active: ["first"], packets: [pk("first>div", "C(first)")], values: { "first-word counts": firsts } },
    { caption: "Divide the pair count by the count of its first word.", active: ["div"], packets: [pk("div>table", "P", "--c-prob")], values: { [`row of ${disp(hist)}`]: rowText } },
    { caption: `To predict the word after ${disp(hist)}, read its row: the candidates sum to 1.`, active: ["table"], packets: [], values: { [`row of ${disp(hist)}`]: rowText, "row sum": f4(sum(row.map((x) => x.p))) } },
  ];
  return { boxes, edges, steps };
}

// ---- 2.2.3 smoothing ----
export function smoothFacts() {
  const u = smText.data.unigram;
  const b = smText.data.bigram;
  const m = model(b.sentences, b.boundary);
  const row = (k) => bigramRow(m, b.history, k);
  const at = (k, w) => bigramProb(m, b.history, w, k);
  const counts = [...m.bigram.values()];
  const N = sum(counts);
  const nc = (c) => counts.filter((x) => x === c).length;
  return {
    m,
    V: m.V,
    C: m.context.get(b.history),
    uni: { total: sum(u.counts), V: u.counts.length, mle: addK(u.counts, 0), lap: addK(u.counts, 1) },
    at,
    row,
    rowSum: sum(row(1)),
    unseen: unseenMass(m, b.history, 1),
    gt: { N, n1: nc(1), n2: nc(2), unseen: nc(1) / N, cStar: (2 * nc(2)) / nc(1) },
    drop: { from: at(0, "like"), to: at(1, "like") },
  };
}
const nice = (w) => (w === "ai" ? "AI" : w === "nlp" ? "NLP" : w === "i" ? "I" : w);

const kRow = (k0) => (ctx) => {
  const f = smoothFacts();
  const words = smText.data.bigram.words;
  const host = h("div", { class: "u1-stage" });
  let seen = new Map();
  const draw = (k, animate) => {
    seen = renderRows(host, { rows: [{ label: `P(w | I) with k = ${fmt(k, 2)}`, bars: words.map((w) => bar(`k${w}`, nice(w), f.at(k, w), 1)) }], note: `Unseen word (AI) gets ${f4(f.at(k, "ai"))}.` }, { prev: seen, ctx, animate });
  };
  draw(k0, false);
  const slider = rangeField("k", { min: 0, max: 1, step: 0.05, value: k0, show: (v) => fmt(v, 2) }, (k) => draw(k, true));
  return h("div", {}, slider.el, host);
};

export function smoothStates() {
  const f = smoothFacts();
  const b = smText.data.bigram;
  const ws = f.m.vocab;
  const hw = nice(b.history);
  const cnt = (w) => f.m.bigram.get(`${b.history} ${w}`) ?? 0;
  const u = f.uni;
  const names = smText.data.unigram.words;
  const gtBars = [1, 2].map((c) => bar(`nc${c}`, `N${int(c)}: pairs seen ${int(c)} time${c > 1 ? "s" : ""}`, c === 1 ? f.gt.n1 : f.gt.n2, f.gt.n1, 0));
  return [
    {
      rows: [
        { label: `Before: MLE, P(w | ${hw})`, bars: ws.map((w) => bar(`m${w}`, nice(w), f.at(0, w), 1)) },
        { label: `After: add-one, P(w | ${hw})`, bars: ws.map((w) => bar(`l${w}`, nice(w), f.at(1, w), 1)) },
      ],
      note: `Unseen words sit at 0 before and get a small share after; the seen words give a little up. Each row still sums to ${fmt(f.rowSum, 4)}.`,
    },
    {
      rows: [{ table: { caption: `Laplace for history ${hw}: C(${hw} w) + 1 over C(${hw}) + V = ${int(f.C)} + ${int(f.V)}`, head: ["word w", "count", "count + 1", "probability"], rows: ws.map((w) => [nice(w), int(cnt(w)), int(cnt(w) + 1), f4(f.at(1, w))]) } }],
      note: `The row total grows by V = ${int(f.V)}, so every probability is renormalised.`,
    },
    {
      rows: [{ label: `Counts ${smText.data.unigram.counts.join(", ")}: total ${int(u.total)}, V = ${int(u.V)}`, bars: names.flatMap((w, i) => [bar(`u${w}`, `${w}, unsmoothed`, u.mle[i], 1), bar(`s${w}`, `${w}, Laplace`, u.lap[i], 1)]) }],
      note: `Add 1 to each count and V to the total: ${int(u.total)} + ${int(u.V)} = ${int(u.total + u.V)}.`,
    },
    {
      rows: [{ table: { caption: `History ${hw}: MLE and Laplace, V = ${int(f.V)}`, head: ["word w", "MLE", "Laplace"], rows: [...ws.map((w) => [nice(w), f4(f.at(0, w)), f4(f.at(1, w))]), ["sum", f4(sum(f.row(0))), f4(f.rowSum)]] } }],
      note: `P(like | I) falls from ${f4(f.drop.from)} to ${f4(f.drop.to)}; the unseen P(AI | I) rises from 0 to ${f4(f.at(1, "ai"))}.`,
    },
    { rows: [{ el: kRow(0.1) }] },
    {
      rows: [
        { label: `Frequency of frequencies over ${int(f.gt.N)} bigram tokens`, bars: gtBars },
        { label: "Back-off: when the longer n-gram has count 0", chips: [{ id: "tg", t: "trigram", sub: "count 0", cls: "is-miss" }, { id: "bg", t: "bigram", sub: "try this", cls: "is-new" }, { id: "ug", t: "unigram", sub: "last resort", cls: "is-win" }] },
      ],
      note: `Unseen mass N1 / N = ${int(f.gt.n1)} / ${int(f.gt.N)} = ${f4(f.gt.unseen)}; c = 1 becomes c* = ${f4(f.gt.cStar)}.`,
    },
  ];
}
export const smoothFigure = rowsFigure(() => smoothStates());

/** Step part: Laplace on one row, one operation per step. */
export function smoothSteps() {
  const f = smoothFacts();
  const b = smText.data.bigram;
  const ws = f.m.vocab;
  const hw = nice(b.history);
  const cnt = (w) => f.m.bigram.get(`${b.history} ${w}`) ?? 0;
  const barsOf = (g, max, d = 0) => ws.map((w) => bar(`r${w}`, nice(w), g(w), max, d));
  return [
    { label: "Raw counts", caption: `The pairs that start with ${hw}: three in all.`, values: { [`C(${hw})`]: int(f.C), V: int(f.V) }, highlight: `C(${hw})`, rows: [{ bars: barsOf(cnt, f.C) }] },
    { label: "Add 1 to every count", caption: "Every word gains one pretend occurrence, the unseen ones too.", latex: T`C(${hw}\,w)+1`, values: { "new counts": ws.map((w) => `${nice(w)} ${int(cnt(w) + 1)}`).join(", ") }, highlight: "new counts", rows: [{ bars: barsOf((w) => cnt(w) + 1, f.C + 1) }] },
    { label: "Add V to the total", caption: `${int(f.V)} words each gained 1, so the total grows by ${int(f.V)}.`, latex: T`C(${hw})+V=${int(f.C)}+${int(f.V)}=${int(f.C + f.V)}`, values: { total: int(f.C + f.V) }, highlight: "total", rows: [{ bars: barsOf((w) => cnt(w) + 1, f.C + 1) }] },
    { label: "Divide", caption: "Each new count over the new total.", latex: T`P=\dfrac{C+1}{${int(f.C + f.V)}}`, values: Object.fromEntries(ws.map((w) => [nice(w), f.at(1, w)])), highlight: "AI", rows: [{ bars: barsOf((w) => f.at(1, w), 1, 4) }] },
    { label: "Check the row", caption: "A smoothed row must still add to 1.", values: { "row sum": f.rowSum }, highlight: "row sum", rows: [{ bars: [bar("sum", "sum of the row", f.rowSum, 1)] }] },
  ];
}
export const smoothStepper = steppedFigure(() => smoothSteps());
