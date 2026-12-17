// 2.3.3 bind -> raw values, values.f 4-dp strings, values.s display strings (tests skip them), compute data.
// tfidf.js cosine/tokenize as the old page; embeddings.js only for dot, norm, angleDeg.
import { angleDeg, dot, norm } from "../../../js/core/embeddings.js";
import { cosine, countMatrix, rankDocuments, tfidf, tokenize, vectorizeQuery, vocabulary } from "../../../js/core/tfidf.js";
import { fmt } from "../../../js/ui/format.js";
import { fmtTree } from "./fmt-tree.js";

// Numbers -> fixed-decimal strings, same shape. fill() prints numbers raw, so display needs this.
// The core lower-cases tokens; the page shows these three the way the documents write them.
const SHOWN = { i: "I", nlp: "NLP", ai: "AI" };
const shown =(w) => SHOWN[w] ?? w;

// Compute-question input: not the worked documents, so the answer cannot be recalled.
const ALT = { documentA: "red blue blue", documentB: "red green" };

const present = (v) => v.map((x) => (x > 0 ? 1 : 0));
const round4 = (v) => v.map((x) => Math.round(x * 1e4) / 1e4);

export function bind(subject) {
  const d = subject.data;

  // Two tiny documents over a three-word vocabulary.
  const [docA, docB] = countMatrix(d.slideDocs, d.vocab);
  const docDot = dot(docA, docB);
  const docNormA = norm(docA);
  const docNormB = norm(docB);

  // Ranking: query AI amazing against the three TF-IDF document vectors. Doc 3 = docs[2], the document the exam compares by hand.
  const model = tfidf(d.docs);
  const rank = rankDocuments(model, d.queries[0]);
  const query = vectorizeQuery(model, d.queries[0]);
  const at = (w) => model.vocab.indexOf(w);
  const [iAi, iIs, iAmazing] = ["ai", "is", "amazing"].map(at);
  const q = rank.vector;
  const d3 = model.tfidf[2];
  // Hand method: weights rounded to 4 decimals first, so the printed dot and lengths reproduce the exam answer (exact |d3| rounds to 0.2325).
  const hq = round4(q);
  const h3 = round4(d3);
  const dot3 = dot(hq, h3);
  const normQ = norm(hq);
  const norm3 = norm(h3);
  // Doc 2 by hand: four-decimal weights; dot kept, then dot cut to four decimals; both over the printed lengths.
  const h2 = round4(model.tfidf[1]);
  const dot2 = dot(hq, h2);
  const lens2 = round4([norm(hq)])[0] * round4([norm(h2)])[0];

  // Counts versus TF-IDF on the two sentences that share the, sat and on.
  const countTokens = d.countDocs.map((t) => tokenize(t));
  const [countA, countB] = countMatrix(countTokens, vocabulary(countTokens));
  const countCos = cosine(countA, countB);
  const tfidfCos = cosine(...tfidf(d.countDocs).tfidf);

  // Compute question: same method on other documents. Mistakes: dot only, one length only, word presence instead of counts.
  const altTokens = [ALT.documentA, ALT.documentB].map((t) => tokenize(t));
  const altVocab = vocabulary(altTokens);
  const [altA, altB] = countMatrix(altTokens, altVocab);
  const alt = {
    A: altA,
    B: altB,
    dot: dot(altA, altB),
    normA: norm(altA),
    normB: norm(altB),
    cos: cosine(altA, altB),
    oneLength: dot(altA, altB) / norm(altA),
    presence: cosine(present(altA), present(altB)),
  };

  const raw = {
    docA,
    docB,
    docDot,
    docNormA,
    docNormB,
    docCos: cosine(docA, docB),
    docAngle: angleDeg(docA, docB),
    docOneLength: docDot / docNormA,
    vocabSize: model.vocab.length,
    docsN: d.docs.length,
    queryLen: query.tokens.length,
    queryTf: query.tf[iAi],
    dfAi: model.df[iAi],
    dfAmazing: model.df[iAmazing],
    idfAi: model.idf[iAi],
    idfAmazing: model.idf[iAmazing],
    queryRow: q,
    docRows: model.tfidf,
    qAi: q[iAi],
    qAmazing: q[iAmazing],
    d3Ai: d3[iAi],
    d3Is: d3[iIs],
    d3Amazing: d3[iAmazing],
    dot3,
    normQ,
    norm3,
    norm3Exact: norm(d3),
    len3: model.lengths[2],
    d3Tf: model.tf[2][iAi],
    dfIs: model.df[iIs],
    idfIs: model.idf[iIs],
    d2W: h2[iAi],
    dot2,
    cos2Hand: dot2 / lens2,
    cos2Cut: round4([dot2])[0] / lens2,
    cos3: rank.scores[2],
    scores: rank.scores,
    order: rank.order,
    places: rank.scores.map((_, i) => rank.order.indexOf(i) + 1),
    countA,
    countB,
    countDot: dot(countA, countB),
    countNorm: norm(countA),
    countCos,
    tfidfCos,
    // Exam checker keys: one flat answer per part, in the order the part asks.
    queryWeights: [q[iAi], q[iAmazing]],
    rankedScores: rank.order.map((i) => rank.scores[i]),
    countTfidfCos: [countCos, tfidfCos],
    alt,
  };

  const s = {
    docWords: d.vocab.join(", "),
    docWordList: d.vocab,
    docNames: d.slideDocs.map((t) => t.join(" ")),
    queryText: d.queries[0],
    docs: d.docs,
    // Product of the printed TF and IDF of AI at five decimals: it ends in a 5, so the last printed digit needs a rule.
    // Same for amazing: 0.5000 x 0.4771 ends in a 5 and rounds up to the exact 0.2386.
    qAmTie: fmt(Number(fmt(query.tf[iAmazing])) * Number(fmt(model.idf[iAmazing])), 5),
    qAiTie: fmt(Number(fmt(query.tf[iAi])) * Number(fmt(model.idf[iAi])), 5),
    words: model.vocab.map(shown),
    rank: rank.order.map((i) => `Doc ${i + 1}`).join(", "),
    altWords: altVocab.join(", "),
  };

  // Right value plus three common mistakes, ascending so the position gives nothing away.
  const options = [alt.cos, alt.oneLength, alt.presence, alt.dot].sort((a, b) => a - b);

  // Angle in degrees reads better at two decimals than at four.
  const f = { ...fmtTree(raw, { plainIntegers: false }), docAngle: fmt(raw.docAngle, 2) };

  return { values: { ...raw, f, s }, compute: { input: { ...ALT }, labels: { documentA: "document A", documentB: "document B" }, options } };
}
