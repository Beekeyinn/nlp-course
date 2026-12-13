// Data flows of 2.2.4 (perplexity) and 2.3.2 (TF-IDF): def(texts) -> { boxes, edges, steps } for flowWithInputs. Ported from the old module's pipelines; every value from js/core.
import { sentencePerplexity, sentenceTokens } from "../../../core/ngram.js";
import { cosineMatrix, tfidf } from "../../../core/tfidf.js";
import { T } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { B, E, M, pk, shape } from "../kit.js";
import { model } from "./lang.js";
import { disp } from "./lm.js";
import { subject as ppText } from "../text/u2-2-4.js";
import { subject as tfText } from "../text/u2-3-2.js";

const int = (x) => fmt(x, 0);
const f4 = (x) => fmt(x, 4);
const list = (v) => v.join(", ");
/** A number as text; an infinite one (unseen pair) or an undefined one (word outside the training text) reads as words. */
const num = (x) => (Number.isFinite(x) ? f4(x) : Number.isNaN(x) ? "not defined (a word is not in the training text)" : "∞ (a pair has P = 0)");

// ---- 2.2.4: test sentence through the model trained on the text file's corpus ----
const PP = ppText.data;
const PP_MODEL = model(PP.corpus.sentences, PP.corpus.boundary);
export const PP_DEFAULT = PP.tests.find((t) => t.id === "like-nlp").text;
export const PP_FLOW_LABELS = ["Mark the sentence", "Look up each pair", "Take the logs", "Average", "Exponentiate", "Read the result"];

function ppOf(text) {
  const toks = sentenceTokens(text.trim() || PP_DEFAULT, { boundary: true });
  const r = sentencePerplexity(PP_MODEL, toks, 0);
  return { toks, r, ps: r.factors.map((x) => x.p) };
}

export function ppFlowDef([text]) {
  const d = () => ppOf(text);
  const pairName = (x) => `P(${disp(x.next)} | ${disp(x.prev)})`;
  const boxes = [
    B("tok", "Sentence + markers", 0, 0, () => M(T`W=\langle s\rangle,w_1,\dots,w_n,\langle/s\rangle`, "mark where the sentence starts and ends, so the first and last word get a probability too.", { tokens: d().toks.map(disp).join(" ") })),
    B("prob", "P(w | previous)", 1, 0, () => M(T`\htmlClass{c-prob}{P}(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}w_i)}{C(w_{i-1})}`, "how often this word followed the previous one in training, over how often the previous word occurred.", Object.fromEntries(d().r.factors.map((x, i) => [`${i + 1}. ${pairName(x)}`, num(x.p)]))), "--c-prob"),
    B("log", "ln P", 2, 0, () => M(T`\ln P(w_i\mid w_{i-1})`, "logs turn the product into a sum; a probability of 0 gives minus infinity.", { "ln P": list(d().ps.map((p) => (p > 0 ? f4(Math.log(p)) : "−∞"))) })),
    B("avg", "Average: −(1/N) Σ", 2, 1, () => M(T`H=-\dfrac1N\sum_{i=1}^{N}\ln P(w_i\mid w_{i-1})`, "the average surprise per word, in nats. Divide by ln 2 for bits.", { N: int(d().r.N), "H, nats": num(d().r.crossEntropyNats), "H, bits": num(d().r.crossEntropyBits) })),
    B("exp", "exp(H)", 1, 1, () => M(T`\mathrm{PP}=e^{H}=2^{H_{\text{bits}}}`, "undo the log: perplexity is the exponential of the cross-entropy.", { PP: num(d().r.perplexity) })),
    B("pp", "Perplexity", 0, 1, () => M(T`\mathrm{PP}=P(w_1\dots w_N)^{-1/N}`, "the same number, read as a branching factor: as unsure as a fair die with PP faces.", { "P(sentence)": num(d().r.prob), PP: num(d().r.perplexity) }), "--c-prob"),
  ];
  const edges = [
    E("tok", "prob", () => `${int(d().toks.length)} tokens`),
    E("prob", "log", () => shape(d().r.N)),
    E("log", "avg", () => shape(d().r.N)),
    E("avg", "exp", () => "1 number"),
    E("exp", "pp", () => "1 number"),
  ];
  const r = d().r;
  const steps = [
    { caption: `The test sentence gets boundary marks: ${d().toks.map(disp).join(" ")}.`, active: ["tok"], packets: [pk("tok>prob", "tokens", null, `${int(d().toks.length)} tokens`)], values: { tokens: d().toks.map(disp).join(" ") } },
    { caption: `Each of the ${int(r.N)} predicted words gets P(word | previous word) from the training counts.`, active: ["prob"], packets: [pk("prob>log", "P", "--c-prob")], values: { "P(w | previous)": list(d().ps.map(num)), "P(sentence)": num(r.prob) } },
    { caption: "Take the natural log of each probability.", active: ["log"], packets: [pk("log>avg", "ln P")], values: { "ln P": list(d().ps.map((p) => (p > 0 ? f4(Math.log(p)) : "−∞"))) } },
    { caption: "Average the logs and flip the sign: the surprise per word.", active: ["avg"], packets: [pk("avg>exp", "H")], values: { N: int(r.N), "H, nats": num(r.crossEntropyNats), "H, bits": num(r.crossEntropyBits) } },
    { caption: "Exponentiate: perplexity = e^H.", active: ["exp"], packets: [pk("exp>pp", "PP", "--c-prob")], values: { PP: num(r.perplexity) } },
    { caption: Number.isFinite(r.perplexity) ? `The model is as unsure as a fair die with ${f4(r.perplexity)} faces.` : Number.isNaN(r.perplexity) ? "A word is not in the training text, so perplexity is not defined." : "One pair was never seen, so perplexity is infinite.", active: ["pp"], packets: [], values: { PP: num(r.perplexity), "P(sentence)": num(r.prob) } },
  ];
  return { boxes, edges, steps };
}

// ---- 2.3.2: three typed documents to a TF-IDF matrix and a similarity table ----
export const TF_DEFAULT = tfText.data.docs;
export const TF_FLOW_LABELS = ["Documents in", "Tokenise", "Count matrix", "TF", "DF", "IDF", "TF × IDF", "Cosine similarity"];

function tfOf(texts) {
  const docs = texts.map((t, i) => (t.trim() ? t : TF_DEFAULT[i]));
  const m = tfidf(docs);
  return { docs, m, sim: cosineMatrix(m.tfidf), D: m.N, V: m.V };
}

export function tfFlowDef(texts) {
  const d = () => tfOf(texts);
  const boxes = [
    B("corpus", "Corpus: D documents", 0, 0, () => M(T`\text{corpus}=\{d_1,\dots,d_D\}`, "a small list of documents, one sentence each.", { documents: d().docs.join(" | ") })),
    B("tok", "Tokenise", 1, 0, () => M(T`d\;\mapsto\;[w_1,\dots,w_L]`, "lower-case the text and cut it into words.", { tokens: d().m.tokens.map((t) => t.join(" ")).join(" | ") })),
    B("count", "Count matrix", 2, 0, () => M(T`C_{dj}=\#\{\text{times word }j\text{ occurs in doc }d\}`, "one row per document, one column per distinct word; each cell is a count.", { vocabulary: list(d().m.vocab), C: d().m.counts })),
    B("tf", "TF = count / words", 3, 0, () => M(T`\mathrm{TF}_{dj}=\dfrac{C_{dj}}{L_d}`, "divide each count by the number of words in its document, so a long document does not win by length.", { "words per document": list(d().m.lengths), TF: d().m.tf })),
    B("df", "DF per word", 2, 1, () => M(T`\mathrm{DF}_j=\#\{d:C_{dj}>0\}`, "for each word, in how many documents does it appear at least once?", { DF: d().m.df })),
    B("idf", "IDF = log₁₀(N / DF)", 3, 1, () => M(T`\mathrm{IDF}_j=\log_{10}\dfrac{N}{\mathrm{DF}_j}`, "a rare word gets a big number, a word in every document gets 0.", { N: int(d().D), IDF: d().m.idf })),
    B("tfidf", "TF × IDF", 4, 0, () => M(T`W_{dj}=\mathrm{TF}_{dj}\times\mathrm{IDF}_j`, "multiply each TF by the IDF of its column. Each row is now that document's vector.", { W: d().m.tfidf })),
    B("cos", "Cosine similarity", 4, 1, () => M(T`\cos(d_a,d_b)=\dfrac{W_a\cdot W_b}{\lVert W_a\rVert\,\lVert W_b\rVert}`, "the angle between two document vectors: 1 means the same direction, 0 means no shared weighted word.", { S: d().sim })),
  ];
  const edges = [
    E("corpus", "tok", () => `${int(d().D)} documents`),
    E("tok", "count", () => `${int(d().D)} token lists`),
    E("count", "tf", () => shape(d().D, d().V)),
    E("count", "df", () => shape(d().D, d().V)),
    E("df", "idf", () => shape(d().V)),
    E("tf", "tfidf", () => shape(d().D, d().V)),
    E("idf", "tfidf", () => shape(d().V)),
    E("tfidf", "cos", () => shape(d().D, d().V)),
  ];
  const { m, sim, D, V } = d();
  const steps = [
    { caption: `${int(D)} documents enter the pipeline as plain text.`, active: ["corpus"], packets: [pk("corpus>tok", "docs", null, `${int(D)} texts`)], values: { documents: d().docs.join(" | "), "N (documents)": int(D) } },
    { caption: "Tokenise: lower-case every document and split it into words.", active: ["tok"], packets: [pk("tok>count", "tokens", null, `${int(D)} lists`)], values: { tokens: m.tokens.map((t) => t.join(" ")).join(" | "), "words per document": list(m.lengths) } },
    { caption: `Count: each document becomes a row of ${int(V)} counts, one per distinct word. The counts go two ways.`, active: ["count"], packets: [pk("count>tf", "C"), pk("count>df", "C")], values: { vocabulary: list(m.vocab), C: m.counts } },
    { caption: "TF: divide every count by the length of its own document.", active: ["tf"], packets: [pk("tf>tfidf", "TF")], values: { "words per document": list(m.lengths), TF: m.tf } },
    { caption: "DF: for each word, count the documents it appears in.", active: ["df"], packets: [pk("df>idf", "DF")], values: { vocabulary: list(m.vocab), DF: m.df } },
    { caption: "IDF: take log₁₀(N / DF). A word in every document scores 0.", active: ["idf"], packets: [pk("idf>tfidf", "IDF")], values: { N: int(D), IDF: m.idf } },
    { caption: "Multiply TF by IDF, cell by cell. Each row is now a document vector.", active: ["tfidf"], packets: [pk("tfidf>cos", "W", "--c-cat-1")], values: { W: m.tfidf } },
    { caption: "Cosine similarity compares every pair of document vectors and fills a D by D table.", active: ["cos"], packets: [], values: { S: sim } },
  ];
  return { boxes, edges, steps };
}
