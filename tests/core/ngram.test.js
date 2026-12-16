// node:test for js/core/ngram.js. Expected values come from tests/fixtures/reference/ngram.json (NumPy), one entry per case
// in tests/cases/ngram.json. Tolerance 1e-9. Golden checks at the end use the problem bank's corrected values.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import * as core from "../../js/core/ngram.js";
import { ROOT } from "../lib/modules.js";
import { assertClose, runReference } from "../lib/reference.js";

const TOL = 1e-9;
const cases = JSON.parse(readFileSync(path.join(ROOT, "tests/cases/ngram.json"), "utf8"));
const refP = runReference("ngram");
refP.catch(() => {}); // each test reports the failure itself; avoid an unhandled-rejection crash

// NaN and +-Infinity travel as strings in the reference JSON; the actual side gets the same encoding.
const enc = (x) => {
  if (Array.isArray(x)) return x.map(enc);
  if (x instanceof Map) return Object.fromEntries([...x].map(([k, v]) => [k, enc(v)]));
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, enc(v)]));
  if (typeof x === "number") return Number.isNaN(x) ? "NaN" : x === Infinity ? "Infinity" : x === -Infinity ? "-Infinity" : x;
  return x;
};
const plainModel = (m) => ({
  vocab: m.vocab,
  V: m.V,
  N: m.N,
  unigram: Object.fromEntries(m.unigram),
  bigram: Object.fromEntries(m.bigram),
  context: Object.fromEntries(m.context),
});

const check = async (fn, id, actual) => assertClose(enc(actual), (await refP)[fn][id], TOL, `${fn}/${id}`);
const cover = (fn, run) => {
  for (const c of cases[fn] ?? []) test(`${fn} / ${c.id}`, () => check(fn, c.id, run(c)));
};
// Model-based cases: sentences are tokenised with the case's boundary flag, then the model is built.
const toks = (c) => c.sents.map((s) => core.sentenceTokens(s, { boundary: c.boundary }));
const modelOf = (c) => core.buildModel(toks(c));
const tokensOf = (c) => c.tokens ?? core.sentenceTokens(c.test, { boundary: c.boundary });

test("every export has a reference case, and every case names an export", () => {
  const exported = Object.keys(core).filter((k) => typeof core[k] === "function").sort();
  assert.deepEqual(Object.keys(cases).sort(), exported);
  assert.equal(core.BOS, "<s>");
  assert.equal(core.EOS, "</s>");
});

cover("sentenceTokens", (c) => core.sentenceTokens(c.text, c.boundary === undefined ? undefined : { boundary: c.boundary }));
cover("ngrams", (c) => core.ngrams(c.tokens, c.n));
cover("countNgrams", (c) => core.countNgrams(toks(c), c.n));
cover("buildModel", (c) => plainModel(core.buildModel(toks(c))));
cover("unigramProb", (c) => core.unigramProb(modelOf(c), c.w, c.k));
cover("bigramProb", (c) => core.bigramProb(modelOf(c), c.prev, c.next, c.k));
cover("bigramRow", (c) => core.bigramRow(modelOf(c), c.prev, c.k));
cover("bigramMatrix", (c) => core.bigramMatrix(modelOf(c), c.prevs, c.k));
cover("unseenMass", (c) => core.unseenMass(modelOf(c), c.prev, c.k));
cover("addK", (c) => core.addK(c.counts, c.k));
cover("sentenceProb", (c) => core.sentenceProb(modelOf(c), tokensOf(c), c.k));
cover("unknownTokens", (c) => core.unknownTokens(modelOf(c), c.tokens));
cover("perplexity", (c) => core.perplexity(c.probs));
cover("crossEntropy", (c) => core.crossEntropy(c.probs, c.base));
cover("sentencePerplexity", (c) => core.sentencePerplexity(modelOf(c), tokensOf(c), c.k));
cover("perplexityCurve", (c) => core.perplexityCurve(modelOf(c), tokensOf(c), c.ks));
cover("entropy", (c) => core.entropy(c.probs, c.base));
cover("effectiveBranching", (c) => core.effectiveBranching(c.probs));
cover("loadedDie", (c) => core.loadedDie(c.sides, c.pFirst));
cover("possibleNgrams", (c) => core.possibleNgrams(c.V, c.n));

// ---- determinism: the same call twice gives the same result ----
test("buildModel and sentencePerplexity are deterministic: two calls match", () => {
  const sents = [["<s>", "i", "like", "nlp", "</s>"], ["<s>", "i", "love", "ai", "</s>"]];
  assert.deepEqual(plainModel(core.buildModel(sents)), plainModel(core.buildModel(sents)));
  const m = core.buildModel(sents);
  assert.deepEqual(core.sentencePerplexity(m, sents[0], 1), core.sentencePerplexity(m, sents[0], 1));
});

// ---- golden: problem bank corrected values (notes/problem-bank.md, flagged source errors) ----
const EX5 = { counts: [4, 3, 1] }; // cat 4, dog 3, bird 1 (2_exercises.pdf Ex 5)
const EX6 = ["I like NLP", "I like Python", "I like coffee", "I love NLP"]; // 2_exercises.pdf Ex 6
const EX11 = ["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"]; // Ex 11 / PB-09
const EX10 = ["I love NLP", "I love AI", "AI loves Python", "Python loves data"]; // Ex 10 / PB-08

test("golden PB-tfidf-ngrams-05 (Ex 5): Laplace with V=3 gives 0.4545, 0.3636, 0.1818 (not the printed 0.50/0.40/0.20)", () => {
  const p = core.addK(EX5.counts, 1);
  assert.ok(Math.abs(p[0] - 5 / 11) < TOL && Math.abs(p[1] - 4 / 11) < TOL && Math.abs(p[2] - 2 / 11) < TOL);
  assert.ok(Math.abs(p[0] - 0.4545) < 5e-5 && Math.abs(p[1] - 0.3636) < 5e-5 && Math.abs(p[2] - 0.1818) < 5e-5);
  assert.ok(Math.abs(p.reduce((a, b) => a + b, 0) - 8 / 11 - 3 / 11) < TOL); // sums to 1 (3 types, V=3)
  const mle = core.addK(EX5.counts, 0);
  assert.ok(Math.abs(mle[0] - 0.5) < TOL && Math.abs(mle[1] - 0.375) < TOL && Math.abs(mle[2] - 0.125) < TOL);
});

test("golden PB-tfidf-ngrams-06 (Ex 6): P(NLP|like) = P(Python|like) = P(coffee|like) = 1/3 (not the printed 0.4/0.3/0.2)", () => {
  const m = core.buildModel(EX6.map((s) => core.sentenceTokens(s, { boundary: false })));
  const row = core.bigramRow(m, "like");
  const at = (w) => row[m.vocab.indexOf(w)];
  for (const w of ["nlp", "python", "coffee"]) assert.ok(Math.abs(at(w) - 1 / 3) < TOL, `${w} = ${at(w)}`);
  assert.equal(at("i"), 0);
  assert.equal(at("love"), 0);
});

test("golden PB-tfidf-ngrams-09 (Ex 11): P(coffee|like)=0.5, P(Python|like)=0.25, P(NLP|like)=0.25, P(like|I)=0.75, P(love|I)=0.25", () => {
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s, { boundary: true })));
  assert.ok(Math.abs(core.bigramProb(m, "like", "coffee") - 0.5) < TOL);
  assert.ok(Math.abs(core.bigramProb(m, "like", "python") - 0.25) < TOL);
  assert.ok(Math.abs(core.bigramProb(m, "like", "nlp") - 0.25) < TOL);
  assert.ok(Math.abs(core.bigramProb(m, "i", "like") - 0.75) < TOL);
  assert.ok(Math.abs(core.bigramProb(m, "i", "love") - 0.25) < TOL);
});

test("golden PB-tfidf-ngrams-08: Laplace unigram (count+1)/(12+7) gives 0.1579 (I) and 0.1053 (NLP); P(NLP|love) = P(AI|love) = 0.5", () => {
  const m = core.buildModel(EX10.map((s) => core.sentenceTokens(s, { boundary: false })));
  assert.equal(m.N, 12);
  assert.equal(m.V, 7);
  assert.ok(Math.abs(core.unigramProb(m, "i", 1) - 3 / 19) < TOL && Math.abs(core.unigramProb(m, "i", 1) - 0.1579) < 5e-5);
  assert.ok(Math.abs(core.unigramProb(m, "nlp", 1) - 2 / 19) < TOL && Math.abs(core.unigramProb(m, "nlp", 1) - 0.1053) < 5e-5);
  assert.ok(Math.abs(core.bigramProb(m, "love", "nlp") - 0.5) < TOL);
  assert.ok(Math.abs(core.bigramProb(m, "love", "ai") - 0.5) < TOL);
  const total = m.vocab.reduce((s, w) => s + core.unigramProb(m, w, 1), 0);
  assert.ok(Math.abs(total - 1) < TOL, `Laplace unigram sums to ${total}`);
});

test("golden PB-tfidf-ngrams-10 (b): MLE P(cat) in 'cat cat dog cat bird' = 3/5; (a) 'cat cat dog bird' = 2/4", () => {
  const b = core.buildModel([core.sentenceTokens("cat cat dog cat bird", { boundary: false })]);
  assert.ok(Math.abs(core.unigramProb(b, "cat") - 0.6) < TOL);
  const a = core.buildModel([core.sentenceTokens("cat cat dog bird", { boundary: false })]);
  assert.ok(Math.abs(core.unigramProb(a, "cat") - 0.5) < TOL);
});

test("golden PB-tfidf-ngrams-13: 'I love studying NLP' has 3 bigrams, 2 trigrams, 1 four-gram", () => {
  const t = core.sentenceTokens("I love studying NLP", { boundary: false });
  assert.equal(core.ngrams(t, 2).length, 3);
  assert.equal(core.ngrams(t, 3).length, 2);
  assert.equal(core.ngrams(t, 4).length, 1);
});

test("golden worked PB-09 sentence: P('I like NLP') = 4/5 * 3/4 * 1/4 * 1 = 0.15", () => {
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s)));
  const r = core.sentenceProb(m, core.sentenceTokens("I like NLP"));
  assert.ok(Math.abs(r.prob - 0.15) < TOL, `prob ${r.prob}`);
  assert.ok(Math.abs(r.logProb - Math.log(0.15)) < TOL);
});

test("golden: vocabulary counts </s> when it is in the model (V = 8 for Ex 11 with boundaries)", () => {
  // Textbook Laplace uses V = unique words. This module adds </s> to V, so boundary-model Laplace differs.
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s)));
  assert.equal(m.V, 8);
  assert.equal(m.vocab.at(-1), "</s>");
});

test("consistency: perplexity(probs) = (prod p)^(-1/N) = 2^(cross-entropy bits) = sentencePerplexity", () => {
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s)));
  const tokens = core.sentenceTokens("I like NLP");
  const r = core.sentencePerplexity(m, tokens, 0);
  const probs = r.factors.map((f) => f.p);
  assert.equal(r.N, probs.length);
  assert.ok(Math.abs(r.perplexity - core.perplexity(probs)) < TOL);
  assert.ok(Math.abs(r.perplexity - Math.pow(probs.reduce((a, b) => a * b, 1), -1 / r.N)) < TOL);
  assert.ok(Math.abs(r.perplexity - 2 ** core.crossEntropy(probs, 2)) < TOL);
  assert.ok(Math.abs(r.crossEntropyBits - core.crossEntropy(probs, 2)) < TOL);
});

test("consistency: every bigramRow sums to 1 with add-one (and with MLE for seen contexts)", () => {
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s)));
  for (const prev of ["<s>", "i", "like", "love", "you", "nlp"]) {
    const laplace = core.bigramRow(m, prev, 1).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(laplace - 1) < TOL, `laplace row ${prev} sums to ${laplace}`);
  }
  const mle = core.bigramRow(m, "like", 0).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(mle - 1) < TOL);
});

test("unseenMass: Laplace gives 5/12 to never-seen successors of 'like' in Ex 11 (V = 8)", () => {
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s)));
  assert.ok(Math.abs(core.unseenMass(m, "like", 1) - 5 / 12) < TOL);
  assert.ok(Math.abs(core.unseenMass(m, "like", 0)) < TOL);
});

test("zero factor wins over NaN in sentenceProb; add-one removes the zero", () => {
  const m = core.buildModel(EX11.map((s) => core.sentenceTokens(s)));
  const mle = core.sentenceProb(m, core.sentenceTokens("I love Robotics"), 0);
  assert.equal(mle.prob, 0);
  assert.equal(mle.logProb, -Infinity);
  assert.ok(Number.isNaN(mle.factors.at(-1).p));
  const lap = core.sentenceProb(m, core.sentenceTokens("I love Robotics"), 1);
  assert.ok(lap.prob > 0);
});
