// node:test for js/core/tfidf.js. Expected values come from tests/fixtures/reference/tfidf.json (NumPy), one entry per case
// in tests/cases/tfidf.json. Tolerance 1e-9. Golden checks at the end use the lecturer's and problem bank's printed values.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/tfidf.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/tfidf.json"), "utf8"));
const refP = runReference("tfidf");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// The reference writes NaN and +-Infinity as strings; the actual side gets the same encoding before comparing.
const enc = (x) => {
  if (Array.isArray(x)) return x.map(enc);
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enc(v)]));
  if (typeof x === "number") return Number.isNaN(x) ? "NaN" : x === Infinity ? "Infinity" : x === -Infinity ? "-Infinity" : x;
  return x;
};

const check = async (fn, id, actual) => assertClose(enc(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};
const modelOf = (c) => core.tfidf(c.docs, c.model ?? {});

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
});

// ---- scalar and token helpers ----
cover("logBase", (c) => core.logBase(c.x, c.base));
cover("tokenize", (c) => core.tokenize(c.text, { minLen: c.minLen ?? 1, punct: c.punct ?? false }));
cover("vocabulary", (c) => core.vocabulary(c.tokenLists, { sort: c.sort ?? false }));
cover("countMatrix", (c) => core.countMatrix(c.tokenLists, c.vocab));
cover("termFrequency", (c) => core.termFrequency(c.counts, c.mode));
cover("documentFrequency", (c) => core.documentFrequency(c.counts));
cover("idf", (c) => core.idf(c.df, c.N, { smooth: c.smooth ?? false, base: c.base ?? 10 }));
cover("l2Normalize", (c) => core.l2Normalize(c.rows));

// ---- pipeline ----
cover("tfidf", (c) => core.tfidf(c.docs, c.opts ?? {}));
cover("cosine", (c) => core.cosine(c.a, c.b));
cover("cosineMatrix", (c) => core.cosineMatrix(c.rows ?? core.tfidf(c.docs, c.opts ?? {}).tfidf));
cover("vectorizeQuery", (c) => core.vectorizeQuery(modelOf(c), c.query, { punct: c.punct ?? false }));
cover("rankDocuments", (c) => core.rankDocuments(modelOf(c), c.query, { punct: c.punct ?? false }));
cover("cooccurrence", (c) => core.cooccurrence(c.sentences, c.vocab, c.window));

// ---- determinism: the same call twice gives the same result ----
test("tfidf and rankDocuments are deterministic: two calls match", () => {
  const docs = ["The cat sat.", "Dogs are great.", "The cat and dog."];
  assert.deepEqual(core.tfidf(docs), core.tfidf(docs));
  assert.deepEqual(core.rankDocuments(core.tfidf(docs), "cat dog"), core.rankDocuments(core.tfidf(docs), "cat dog"));
});

// ---- golden: lecturer's five-document corpus (notes/notation.md 4.1; Embeddings_Fundamentals p.24-27) ----
const LECT = ["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."];

test("golden: lecturer IDF(cat) = log10(5/3) = 0.2218 and IDF(the) = log10(5/4) = 0.0969", () => {
  const m = core.tfidf(LECT);
  const cat = m.idf[m.vocab.indexOf("cat")];
  const the = m.idf[m.vocab.indexOf("the")];
  assert.ok(Math.abs(cat - Math.log10(5 / 3)) < TOL, `cat ${cat}`);
  assert.ok(Math.abs(the - Math.log10(5 / 4)) < TOL, `the ${the}`);
  assert.ok(Math.abs(cat - 0.2218) < 5e-5, `cat rounds to 0.2218, got ${cat}`);
  assert.ok(Math.abs(the - 0.0969) < 5e-5, `the rounds to 0.0969, got ${the}`);
});

test("golden: base e variant gives ln(5/3) = 0.5108 and ln(5/4) = 0.2231 (PB-tfidf-ngrams-11 note)", () => {
  const m = core.tfidf(LECT, { base: Math.E });
  assert.ok(Math.abs(m.idf[m.vocab.indexOf("cat")] - 0.5108) < 5e-5);
  assert.ok(Math.abs(m.idf[m.vocab.indexOf("the")] - 0.2231) < 5e-5);
});

test("golden: TF(the) = 2/6 and 3/11 without the full stop, 2/7 and 3/12 with it (PB-tfidf-ngrams-11)", () => {
  const sents = ["The cat sat on the mat.", "The cat sat on the mat and looked around the house."];
  const words = core.tfidf(sents).tf;
  assert.ok(Math.abs(words[0][core.tfidf(sents).vocab.indexOf("the")] - 2 / 6) < TOL);
  assert.ok(Math.abs(core.tfidf(sents).tf[1][core.tfidf(sents).vocab.indexOf("the")] - 3 / 11) < TOL);
  const withStop = core.tfidf(sents, { punct: true });
  assert.ok(Math.abs(withStop.tf[0][withStop.vocab.indexOf("the")] - 2 / 7) < TOL);
  assert.ok(Math.abs(withStop.tf[1][withStop.vocab.indexOf("the")] - 3 / 12) < TOL);
});

// ---- golden: Exercise 7 (PB-tfidf-ngrams-07), log10 ----
test("golden: Exercise 7 IDF = 0.1761 (DF 2) and 0.4771 (DF 1); TF-IDF I in Doc 1 = 0.0587", () => {
  const m = core.tfidf(["I like NLP", "I like AI", "AI is amazing"]);
  assert.ok(Math.abs(m.idf[m.vocab.indexOf("i")] - 0.1761) < 5e-5);
  assert.ok(Math.abs(m.idf[m.vocab.indexOf("nlp")] - 0.4771) < 5e-5);
  assert.ok(Math.abs(m.tfidf[0][m.vocab.indexOf("i")] - 0.0587) < 5e-5);
  assert.ok(Math.abs(m.tfidf[0][m.vocab.indexOf("nlp")] - 0.1590) < 5e-5);
});

// ---- golden: scikit-learn variant, PB-tfidf-ngrams-12 (printed output reproduced from the formula) ----
test("golden: sklearn IDF for the 3-document PB-12 corpus = [1.6931, 1.2877, 1.2877, 1.6931, 1.6931, 1.6931, 1.6931, 1.0]", () => {
  const m = core.tfidf(["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"], { variant: "sklearn" });
  assert.deepEqual(m.vocab, ["brown", "dog", "fox", "jumped", "lazy", "over", "quick", "the"]);
  const want = [1.6931, 1.2877, 1.2877, 1.6931, 1.6931, 1.6931, 1.6931, 1.0];
  m.idf.forEach((x, j) => assert.ok(Math.abs(x - want[j]) < 5e-5, `idf ${m.vocab[j]} = ${x}`));
  const row1 = [0.3639, 0.2767, 0.2767, 0.3639, 0.3639, 0.3639, 0.3639, 0.4298];
  m.tfidf[0].forEach((x, j) => assert.ok(Math.abs(x - row1[j]) < 5e-5, `row1 ${m.vocab[j]} = ${x}`));
});

test("golden: sklearn formula on the two-sentence slide p.28 corpus (PB-tfidf-ngrams-12)", () => {
  const m = core.tfidf(["The quick brown fox jumps over the lazy dog.", "A journey of a thousand miles begins with a single step."], { variant: "sklearn" });
  // Doc 2: 8 distinct words, each TF-IDF 1/sqrt(8) = 0.3536 (source printed 0.3536, reproduced).
  m.tfidf[1].filter((x) => x > 0).forEach((x) => assert.ok(Math.abs(x - 0.3536) < 5e-5, `doc2 ${x}`));
  // Doc 1: the formula gives 0.3015 and 0.6030 ("the"). The printed 0.3404 / 0.4346 cannot be reproduced (flagged in the problem bank).
  const doc1 = m.tfidf[0];
  assert.ok(Math.abs(doc1[m.vocab.indexOf("dog")] - 0.3015) < 5e-5);
  assert.ok(Math.abs(doc1[m.vocab.indexOf("the")] - 0.6030) < 5e-5);
});

test("sklearn variant: smoothed IDF is ln((1+N)/(1+df)) + 1 and every non-zero row has L2 length 1", () => {
  const docs = ["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"];
  const m = core.tfidf(docs, { variant: "sklearn" });
  m.df.forEach((df, j) => assert.ok(Math.abs(m.idf[j] - (Math.log((1 + m.N) / (1 + df)) + 1)) < TOL));
  for (const row of m.tfidf) {
    const n2 = row.reduce((s, x) => s + x * x, 0);
    if (n2 > 0) assert.ok(Math.abs(n2 - 1) < TOL, `row length^2 ${n2}`);
  }
});

test("exam-style cosine: PB-tfidf-ngrams-10 (e) cos([1,1,0],[1,0,1]) = 0.5", () => {
  assert.ok(Math.abs(core.cosine([1, 1, 0], [1, 0, 1]) - 0.5) < TOL);
});

test("rankDocuments: the document that contains the query words ranks first (Exercise 7, 'AI amazing')", () => {
  const r = core.rankDocuments(core.tfidf(["I like NLP", "I like AI", "AI is amazing"]), "AI amazing");
  assert.equal(r.order[0], 2);
});
