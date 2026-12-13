// Two data-flow animations: the TF-IDF pipeline and the perplexity pipeline. Numbers come from js/core via derive*().
import { cosineMatrix, tfidf } from "../../core/tfidf.js";
import { buildModel, sentencePerplexity, sentenceTokens } from "../../core/ngram.js";
import { T, dfn, h, store } from "../../ui/dom.js";
import { rangeField } from "../../ui/forms.js";
import { EXAM_PP } from "./data.js";
import { CAP_HINT, cappedInput } from "./lists.js";

const TOY_DOCS = ["the cat sat", "the dog sat", "the cat and the dog"];
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, colorVar, math }); // 260 pitch = 120-unit edges
const E = (from, to, shape) => ({ from, to, shape });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });
const sh = (...d) => `[${d.join(", ")}]`;
const list = (v) => v.join(", ");

// ---- TF-IDF pipeline ----
const deriveTf = (s) => {
  const m = tfidf(s.docs);
  return { m, sim: cosineMatrix(m.tfidf), D: m.N, V: m.V };
};

export function tfidfSpec() {
  const boxes = [
    B("corpus", "Corpus: D documents", 0, 0, null, (s) => M(T`\text{corpus}=\{d_1,\dots,d_D\}`, "a small list of documents, one sentence each.", { documents: s.docs.join(" | ") })),
    B("tok", "Tokenize", 1, 0, null, (s) => M(T`d\;\mapsto\;[w_1,\dots,w_L]`, "lowercase the text and cut it into words.", { tokens: deriveTf(s).m.tokens.map((t) => t.join(" ")).join(" | ") })),
    B("count", "Count matrix", 2, 0, null, (s) => M(T`C_{dj}=\#\{\text{times word }j\text{ occurs in doc }d\}`, "one row per document, one column per distinct word; each cell is a count.", { vocabulary: list(deriveTf(s).m.vocab), C: deriveTf(s).m.counts })),
    B("tf", "TF = count / words", 3, 0, null, (s) => M(T`\mathrm{TF}_{dj}=\dfrac{C_{dj}}{L_d}`, "divide each count by the number of words in its document, so long documents do not win by length.", { "words per document": list(deriveTf(s).m.lengths), TF: deriveTf(s).m.tf })),
    B("df", "DF per word", 2, 1, null, (s) => M(T`\mathrm{DF}_j=\#\{d:C_{dj}>0\}`, "for each word, in how many documents does it appear at least once?", { DF: deriveTf(s).m.df })),
    B("idf", "IDF = log₁₀(N / DF)", 3, 1, null, (s) => M(T`\mathrm{IDF}_j=\log_{10}\dfrac{N}{\mathrm{DF}_j}`, "rare words get a big number, a word in every document gets 0.", { N: String(deriveTf(s).D), IDF: deriveTf(s).m.idf })),
    B("tfidf", "TF × IDF", 4, 0, "--c-cat-1", (s) => M(T`\htmlClass{c-cat-1}{W_{dj}}=\mathrm{TF}_{dj}\times\mathrm{IDF}_j`, "multiply each TF by the IDF of its column. Each row is now that document's vector.", { W: deriveTf(s).m.tfidf })),
    B("cos", "Cosine similarity", 4, 1, "--c-cat-1", (s) => M(T`\cos(d_a,d_b)=\dfrac{W_a\cdot W_b}{\lVert W_a\rVert\,\lVert W_b\rVert}`, "the angle between two document vectors: 1 means the same direction, 0 means no shared weighted word.", { S: deriveTf(s).sim })),
    B("sim", "Similarity matrix", 4, 2, "--c-cat-1", (s) => M(T`S\in\mathbb{R}^{D\times D}`, "how alike every pair of documents is.", { S: deriveTf(s).sim })),
  ];
  const edges = [
    E("corpus", "tok", (s) => `${deriveTf(s).D} documents`),
    E("tok", "count", (s) => `${deriveTf(s).D} token lists`),
    E("count", "tf", (s) => sh(deriveTf(s).D, deriveTf(s).V)),
    E("count", "df", (s) => sh(deriveTf(s).D, deriveTf(s).V)),
    E("df", "idf", (s) => sh(deriveTf(s).V)),
    E("tf", "tfidf", (s) => sh(deriveTf(s).D, deriveTf(s).V)),
    E("idf", "tfidf", (s) => sh(deriveTf(s).V)),
    E("tfidf", "cos", (s) => sh(deriveTf(s).D, deriveTf(s).V)),
    E("cos", "sim", (s) => sh(deriveTf(s).D, deriveTf(s).D)),
  ];
  const steps = (s) => {
    const { m, sim, D, V } = deriveTf(s);
    return [
      { caption: `${D} documents enter the pipeline as plain text.`, active: ["corpus"], packets: [pk("corpus>tok", "docs", null, `${D} texts`)], values: { documents: s.docs.join(" | "), "N (documents)": String(D) } },
      { caption: "Tokenize: lowercase every document and split it into words.", active: ["tok"], packets: [pk("tok>count", "tokens", null, `${D} lists`)], values: { tokens: m.tokens.map((t) => t.join(" ")).join(" | "), "words per document": list(m.lengths) } },
      { caption: `Count: each document becomes a row of ${V} counts, one per distinct word. The counts go two ways.`, active: ["count"], packets: [pk("count>tf", "C", null), pk("count>df", "C", null)], values: { vocabulary: list(m.vocab), C: m.counts } },
      { caption: "TF: divide every count by the length of its own document.", active: ["tf"], packets: [pk("tf>tfidf", "TF", null)], values: { "words per document": list(m.lengths), TF: m.tf } },
      { caption: "DF: for each word, count the documents it appears in.", active: ["df"], packets: [pk("df>idf", "DF", null)], values: { vocabulary: list(m.vocab), DF: m.df } },
      { caption: "IDF: take log₁₀(N / DF). A word in every document scores 0.", active: ["idf"], packets: [pk("idf>tfidf", "IDF", null)], values: { N: String(D), IDF: m.idf } },
      { caption: "Multiply TF by IDF, cell by cell. Each row is now a document vector.", active: ["tfidf"], packets: [pk("tfidf>cos", "W", "--c-cat-1")], values: { W: m.tfidf } },
      { caption: "Cosine similarity compares every pair of document vectors and fills a D by D table.", active: ["cos", "sim"], packets: [pk("cos>sim", "S", "--c-cat-1")], values: { S: sim } },
    ];
  };
  return { boxes, edges, steps };
}

// ---- perplexity pipeline ----
const MODEL = buildModel(EXAM_PP.sents.map((x) => sentenceTokens(x, { boundary: true })));
const derivePp = (s) => {
  const tokens = sentenceTokens(s.test, { boundary: true });
  return { tokens, r: sentencePerplexity(MODEL, tokens, s.k) };
};

export function ppSpec() {
  const boxes = [
    B("tok", "Sentence + <s> </s>", 0, 0, null, (s) => M(T`W=\langle s\rangle,w_1,\dots,w_n,\langle/s\rangle`, "mark where the sentence starts and ends, so the first and last word get a probability too.", { tokens: derivePp(s).tokens.join(" ") })),
    B("prob", "P(wᵢ | wᵢ₋₁)", 1, 0, "--c-prob", (s) => M(T`\htmlClass{c-prob}{P}(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}w_i)+k}{C(w_{i-1})+kV}`, "look up how often this word followed the previous one in training; k = 0 is plain MLE.", Object.fromEntries(derivePp(s).r.factors.map((f, i) => [`${i + 1}. P(${f.next} | ${f.prev})`, f.p])))),
    B("log", "ln P", 2, 0, null, (s) => M(T`\ln P(w_i\mid w_{i-1})`, "logs turn the product into a sum and give 0 probability a value of −∞.", { "ln P": derivePp(s).r.factors.map((f) => Math.log(f.p)) })),
    B("avg", "Average: −(1/N) Σ", 2, 1, null, (s) => M(T`H=-\dfrac1N\sum_{i=1}^{N}\ln P(w_i\mid w_{i-1})`, "the average surprise per word, in nats. Divide by ln 2 for bits.", { N: String(derivePp(s).r.N), "H, nats": derivePp(s).r.crossEntropyNats, "H, bits": derivePp(s).r.crossEntropyBits })),
    B("exp", "exp(H)", 1, 1, null, (s) => M(T`\mathrm{PP}=e^{H}=2^{H_{\text{bits}}}`, "undo the log: perplexity is the exponential of the cross-entropy.", { PP: derivePp(s).r.perplexity })),
    B("pp", "Perplexity", 0, 1, "--c-prob", (s) => M(T`\mathrm{PP}=P(w_1\dots w_N)^{-1/N}`, "the same number, read as a branching factor: as unsure as a fair die with PP faces.", { "P(sentence)": derivePp(s).r.prob, PP: derivePp(s).r.perplexity })),
  ];
  const edges = [
    E("tok", "prob", (s) => `${derivePp(s).tokens.length} tokens`),
    E("prob", "log", (s) => sh(derivePp(s).r.N)),
    E("log", "avg", (s) => sh(derivePp(s).r.N)),
    E("avg", "exp", () => "1 number"),
    E("exp", "pp", () => "1 number"),
  ];
  const steps = (s) => {
    const { tokens, r } = derivePp(s);
    const ps = r.factors.map((f) => f.p);
    return [
      { caption: `The test sentence gets boundary marks: ${tokens.join(" ")}.`, active: ["tok"], packets: [pk("tok>prob", "tokens", null, `${tokens.length} tokens`)], values: { tokens: tokens.join(" "), "smoothing k": s.k } },
      { caption: `Each of the ${r.N} words gets P(word | previous word) from the training counts (k = ${s.k.toFixed(2)}).`, active: ["prob"], packets: [pk("prob>log", "P", "--c-prob")], values: { "P(w | previous)": ps, "P(sentence)": r.prob } },
      { caption: "Take the natural log of each probability.", active: ["log"], packets: [pk("log>avg", "ln P", null)], values: { "ln P": ps.map(Math.log), "ln P(sentence)": r.logProb } },
      { caption: "Average the logs and flip the sign: the surprise per word.", active: ["avg"], packets: [pk("avg>exp", "H", null)], values: { N: String(r.N), "H, nats": r.crossEntropyNats, "H, bits": r.crossEntropyBits } },
      { caption: "Exponentiate: perplexity = e^H.", active: ["exp"], packets: [pk("exp>pp", "PP", "--c-prob")], values: { PP: r.perplexity } },
      { caption: `The model is as unsure as a fair die with ${Number.isFinite(r.perplexity) ? r.perplexity.toFixed(2) : "infinitely many"} faces.`, active: ["pp"], packets: [], values: { PP: r.perplexity, "P(sentence)": r.prob } },
    ];
  };
  return { boxes, edges, steps };
}

function mountFlow(parent, env, { title, caption, kind, spec, state, editor }) {
  const body = env.ctx.sections.collapsible(parent, title);
  body.parentElement.open = true;
  const fig = env.visual(body, kind, { caption });
  const ed = h("div", { class: "ctl-row" });
  editor(ed);
  ed.append(h("p", { class: "fld-note" }, CAP_HINT));
  const root = h("div");
  fig.append(ed, root);
  const df = env.ctx.dataflow.createDataFlow(root, { ...spec(), state: state.get() });
  const off = state.on((s) => df.update(s));
  env.track(() => {
    off();
    df.destroy();
  });
}

export function buildFlows(body, env) {
  const docs = store({ docs: TOY_DOCS.slice() });
  mountFlow(body, env, {
    title: "1. TF-IDF pipeline",
    kind: "dataflow-tfidf",
    caption: `Documents become ${dfn("tf-idf", "TF-IDF")} vectors: count, divide by length (TF), count document frequency (DF), take the log of N / DF (IDF), multiply, then compare with ${dfn("cosine similarity", "cosine")}. Select any box for its math and numbers.`,
    spec: tfidfSpec,
    state: docs,
    editor: (ed) =>
      TOY_DOCS.forEach((_, i) =>
        ed.append(h("label", { class: "fld fld-grow" }, h("span", { class: "fld-l" }, `Document ${i + 1}`), cappedInput(docs.get().docs[i], `Document ${i + 1}`, (v) => docs.set({ docs: docs.get().docs.map((d, j) => (j === i ? v : d)) })))),
      ),
  });

  const pp = store({ test: EXAM_PP.test, k: 0 });
  mountFlow(body, env, {
    title: "2. Perplexity pipeline",
    kind: "dataflow-perplexity",
    caption: `A test sentence flows through a bigram model trained on: ${EXAM_PP.sents.join(" / ")}. The ${dfn("perplexity")} comes out as an exponentiated average of log probabilities.`,
    spec: ppSpec,
    state: pp,
    editor: (ed) => {
      ed.append(h("label", { class: "fld fld-grow" }, h("span", { class: "fld-l" }, "Test sentence"), cappedInput(pp.get().test, "Test sentence", (v) => pp.set({ test: v }))));
      ed.append(rangeField("Smoothing k", { min: 0, max: 2, step: 0.05, value: 0, show: (v) => v.toFixed(2) }, (k) => pp.set({ k })).el);
    },
  });
}
