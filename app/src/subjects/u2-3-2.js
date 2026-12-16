// 2.3.2 bind: raw values, values.f 4-dp strings, compute data; all numbers from js/core/tfidf.js.
// Strings in raw values (docs, vocab, varDocs) are display text; tests skip them. Tokenizer: tfidf.tokenize.
import { idf, tfidf } from "../../../js/core/tfidf.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// Intuition slider: a collection of this many documents; DF runs 1..SLIDER_N and starts at SLIDER_DF. Text and figure share both.
const SLIDER_N = 10;
const SLIDER_DF = 1;

// Compute-question input: not the worked example, so the answer cannot be recalled.
const ALT = { N: 5, DF: 2, count: 3, words: 12 };

// Old Check questions, kept with their own numbers.
const CAT_Q = { N: 4, df: 1, count: 2, len: 10 };
const BIG_Q = { N: 1000, df: 10 };

const nice = (w) => ({ i: "I", nlp: "NLP", ai: "AI" })[w] ?? w;

// One table cell: row = document index, w = lower-case word from the model vocab.
function cell(m, doc, w) {
  const j = m.vocab.indexOf(w);
  return { count: m.counts[doc][j], len: m.lengths[doc], tf: m.tf[doc][j], df: m.df[j], idf: m.idf[j], w: m.tfidf[doc][j] };
}

export function bind(subject) {
  const d = subject.data;
  const m = tfidf(d.docs);
  const iv = tfidf(d.intuitionDocs);
  const v = tfidf(d.varDocs);
  const lec = tfidf(d.lecturerDocs);
  const ln = tfidf(d.lecturerDocs, { base: Math.E });
  const sk = tfidf(d.lecturerDocs, { variant: "sklearn" });
  const at = (model, w) => model.vocab.indexOf(w);

  const nlp = cell(m, 0, "nlp");
  const ai3 = cell(m, 2, "ai");
  const chg = cell(iv, 1, "changing");
  const aiAll = cell(iv, 1, "ai");
  const varB1 = cell(v, 0, "b");
  const varD3Cell = cell(v, 2, "d");
  const varA1 = cell(v, 0, "a");

  // Old Check numbers, all from the core.
  const catIdf = idf([CAT_Q.df], CAT_Q.N)[0];
  const catTf = CAT_Q.count / CAT_Q.len;
  const catTfOnce = 1 / CAT_Q.len;
  const bigRatio = BIG_Q.N / BIG_Q.df;
  const bigIdf = idf([BIG_Q.df], BIG_Q.N)[0];

  // Compute question: right value plus three common mistakes (count once, natural log, no log).
  const altTf = ALT.count / ALT.words;
  const altIdf = idf([ALT.DF], ALT.N)[0];
  const altIdfLn = idf([ALT.DF], ALT.N, { base: Math.E })[0];
  const altRatio = ALT.N / ALT.DF;
  const altRight = altTf * altIdf;
  const altOnce = (1 / ALT.words) * altIdf;
  const altLn = altTf * altIdfLn;
  const altNoLog = altTf * altRatio;

  const sliderIdf = idf([SLIDER_DF], SLIDER_N)[0];

  const skRow = sk.tfidf[0];
  const raw = {
    // Worked example (three typed documents).
    docs: d.docs,
    vocab: m.vocab.map(nice),
    N: m.N,
    V: m.V,
    nlpCol: at(m, "nlp"),
    counts: m.counts,
    lengths: m.lengths,
    tf: m.tf,
    df: m.df,
    idf: m.idf,
    w: m.tfidf,
    nlp,
    ai3,
    i1: cell(m, 0, "i"),
    amazing3: cell(m, 2, "amazing"),
    // Intuition documents: changing is rare, AI is everywhere.
    chg,
    aiAll,
    slider: { N: SLIDER_N, df: SLIDER_DF, idf: sliderIdf, w: chg.tf * sliderIdf },
    // Variation documents a b b / a c / a b c d (columns a, b, c, d).
    varDocs: d.varDocs,
    varN: v.N,
    varDf: v.df,
    varIdf: v.idf,
    varTf: v.tf[2][0],
    varD3: v.tfidf[2],
    varB1,
    varD3Cell,
    varA1,
    // Five documents: IDF in base 10, natural log and the scikit-learn form.
    lec: {
      N: lec.N,
      catDf: lec.df[at(lec, "cat")],
      theDf: lec.df[at(lec, "the")],
      cat: lec.idf[at(lec, "cat")],
      the: lec.idf[at(lec, "the")],
      catLn: ln.idf[at(ln, "cat")],
      theLn: ln.idf[at(ln, "the")],
      skThe: sk.idf[at(sk, "the")],
      skSat: skRow[at(sk, "sat")],
      skCat: skRow[at(sk, "cat")],
      skThe1: skRow[at(sk, "the")],
      skLength: Math.sqrt(skRow.reduce((t, x) => t + x * x, 0)),
    },
    // Old Check questions.
    catQ: { ...CAT_Q, tf: catTf, idf: catIdf, w: catTf * catIdf, tfOnce: catTfOnce, wOnce: catTfOnce * catIdf },
    big: { N: BIG_Q.N, df: BIG_Q.df, ratio: bigRatio, idf: bigIdf, logDf: Math.log10(BIG_Q.df), invRatio: BIG_Q.df / BIG_Q.N },
    // Compute-question explanations.
    alt: { tf: altTf, tfOnce: 1 / ALT.words, idf: altIdf, idfLn: altIdfLn, ratio: altRatio, w: altRight, wOnce: altOnce, wLn: altLn, wNoLog: altNoLog },
    // Exam checker keys: one flat answer per part, in the order the part asks.
    nlp1Chain: [nlp.tf, nlp.idf, nlp.w],
    ai3Chain: [ai3.tf, ai3.idf, ai3.w],
    varCells: [varB1.w, varD3Cell.w, varA1.w],
    catThe: [lec.idf[at(lec, "cat")], lec.idf[at(lec, "the")]],
  };

  // Ascending, so the position gives nothing away: [once, right, natural log, no log].
  const options = [altOnce, altRight, altLn, altNoLog].sort((a, b) => a - b);

  return { values: { ...raw, f: fmtTree(raw, { plainIntegers: false }) }, compute: { input: { ...ALT }, labels: { N: "number of documents", DF: "documents with the word", count: "word count", words: "words in the document" }, options } };
}
