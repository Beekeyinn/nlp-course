// Exam-style problem cards: editable givens restated as live outputs, answer key, reveal-next-step checkers.
import { cooccurrence, tfidf, vocabulary } from "../../core/tfidf.js";
import { addK, bigramProb, ngrams, perplexity, sentencePerplexity, sentenceProb, sentenceTokens, unigramProb } from "../../core/ngram.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { h } from "../../ui/dom.js";
import { checkField, numInput } from "../../ui/forms.js";
import { texMat } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";
import { CAP_HINT, cappedInput, pairs } from "./lists.js";
import { countsOf, problems, sentModel, tok } from "./problems.js";

const esc = (t) => String(t).replace(/</g, "&lt;").replace(/>/g, "&gt;");
const sum = (v) => v.reduce((a, b) => a + b, 0);
const bi = (m, prev, next, k = 0) => {
  const c = m.bigram.get(`${prev} ${next}`) ?? 0;
  const ctx = m.context.get(prev) ?? 0;
  const top = k ? `${c} + ${k}` : `${c}`;
  const bottom = k ? `${ctx} + ${k}·${m.V}` : `${ctx}`;
  return `P(${esc(next)} | ${esc(prev)}) = (${top}) / (${bottom}) = ${fmt(bigramProb(m, prev, next, k), 4)}`;
};
const wordIdf = (m, w) => m.idf[m.vocab.indexOf(w)];
const cellLine = (m, w, d) => {
  const j = m.vocab.indexOf(w);
  return `<strong>${esc(w)} in Doc ${d + 1}.</strong> TF = ${m.counts[d][j]}/${m.lengths[d]} = ${fmt(m.tf[d][j], 4)}; DF = ${m.df[j]}, IDF = log10(${m.N}/${m.df[j]}) = ${fmt(m.idf[j], 4)}; TF-IDF = ${fmt(m.tfidf[d][j], 4)}.`;
};
const pairsOf = (M, vocab) => vocab.flatMap((a, i) => vocab.slice(i + 1).map((b, j) => [a, b, M[i][i + 1 + j]])).filter((p) => p[2] === 0);

// Reveal-next-step content per problem: (given, partIndex) -> [html | thunk -> html | {text, tex}]. Evaluated at reveal time.
const STEPS = {
  "exam-tfidf": (g, k) => {
    const m = () => tfidf(g.docs);
    return [
      () => `N = ${m().N} documents. Words per document: ${m().lengths.join(", ")}.`,
      () => cellLine(m(), k === 0 ? "nlp" : "ai", k === 0 ? 0 : 2),
    ];
  },
  "exam-perplexity": (g, k) => {
    const m = () => sentModel(g.sents, g.boundary);
    const t = () => sentenceTokens(g.test, { boundary: g.boundary });
    if (k === 0) return [() => `Tokens: ${esc(t().join(" "))}.`, () => `Each factor is C(previous, next) / C(previous): ${sentenceProb(m(), t()).factors.map((f) => bi(m(), f.prev, f.next)).join("; ")}.`];
    if (k === 1) {
      const r = () => sentencePerplexity(m(), t());
      return [() => `Multiply the ${r().N} probabilities: P = ${fmt(r().prob, 4)}.`, () => `PP = P^(−1/${r().N}) = ${fmt(r().prob, 4)}^(−1/${r().N}) = ${fmt(r().perplexity, 4)}.`];
    }
    return [() => `V = ${m().V} word types${g.boundary ? ", counting &lt;/s&gt;" : ""}.`, () => bi(m(), "love", "ai", 1)];
  },
  "pb-tfidf-ngrams-01": (g, k) => {
    const c = () => countsOf(g.docs);
    const n = () => sum(c().counts[0]);
    return k === 0
      ? [() => `Split into words: ${n()} words in all.`, () => `Count each word, in order of first appearance: ${pairs(c().vocab, c().counts[0])}.`]
      : [() => `TF = count / ${n()}.`, () => c().vocab.map((w, j) => `${esc(w)}: ${c().counts[0][j]}/${n()} = ${fmt(c().counts[0][j] / n(), 4)}`).join("; ") + "."];
  },
  "pb-tfidf-ngrams-02": (g) => [() => `Lowercase and split each sentence, then list every distinct word once: ${countsOf(g.docs).vocab.join(", ")}.`, () => `Count them: V = ${countsOf(g.docs).vocab.length}.`],
  "pb-tfidf-ngrams-03": (g) => {
    const t = () => tok(g.text);
    const M = () => cooccurrence([t()], vocabulary([t()]), Math.max(1, Math.round(g.window)));
    return [() => `Window ${g.window}: each word pairs with its neighbours on the left and right. Order: ${vocabulary([t()]).join(", ")}.`, () => ({ text: "The matrix, one row per word:", tex: texMat(M(), 0) })];
  },
  "pb-tfidf-ngrams-04": (g) => {
    const t = () => tok(g.text);
    const v = () => vocabulary([t()]);
    const M = () => cooccurrence([t()], v(), Math.max(1, Math.round(g.window)));
    return [() => "Build the matrix, then read only the cells above the diagonal (each pair once).", () => `Zero pairs: ${pairsOf(M(), v()).map((p) => `(${p[0]}, ${p[1]})`).join(", ") || "none"}.`];
  },
  "pb-tfidf-ngrams-05": (g, k) => {
    const total = () => sum(g.counts);
    return k === 0
      ? [() => `Total = ${total()}, V = ${g.counts.length}.`, () => g.counts.map((c, i) => `${g.words[i]}: (${c} + 1) / (${total()} + ${g.counts.length}) = ${fmt((c + 1) / (total() + g.counts.length), 4)}`).join("; ") + "."]
      : [() => g.counts.map((c, i) => `${g.words[i]}: ${c} / ${total()} = ${fmt(c / total(), 4)}`).join("; ") + "."];
  },
  "pb-tfidf-ngrams-06": (g, k) => {
    const m = () => sentModel(g.sents, g.boundary);
    return k === 0
      ? [() => `Count(like) = ${m().context.get("like") ?? 0} (words that followed "like").`, () => ["nlp", "python", "coffee"].map((w) => bi(m(), "like", w)).join("; ") + "."]
      : [() => ["like", "love"].map((w) => bi(m(), "i", w)).join("; ") + "."];
  },
  "pb-tfidf-ngrams-07": (g, k) => {
    const m = () => tfidf(g.docs);
    return k === 0
      ? [() => `N = ${m().N}. DF: ${pairs(m().vocab, m().df)}.`, () => `IDF = log10(N / DF): ${m().vocab.map((w, j) => `${w} ${fmt(m().idf[j], 4)}`).join(", ")}.`]
      : [() => `Doc 1 has ${m().lengths[0]} words, so TF = 1/${m().lengths[0]} for each of its words and 0 for the rest.`, () => `TF × IDF: ${fmtVec(m().tfidf[0], 4)}.`];
  },
  "pb-tfidf-ngrams-08": (g, k) => {
    const m = () => sentModel(g.sents, g.boundary);
    const t = () => g.sents.map((s) => tok(s));
    if (k === 0) return [() => `N = ${m().N} tokens; V = ${m().V} distinct words.`];
    if (k === 1) return [() => `Counts: ${pairs(m().vocab, m().vocab.map((w) => m().unigram.get(w)))}.`, () => `P(w) = (count + 1) / (${m().N} + ${m().V}) = ${m().vocab.map((w) => `${w} ${fmt(unigramProb(m(), w, 1), 4)}`).join(", ")}.`];
    if (k === 2) return [() => `${bi(m(), "love", "nlp")}; ${bi(m(), "love", "ai")}.`];
    const v = () => vocabulary(t());
    const all = () => (v().length * (v().length - 1)) / 2;
    const zeros = () => pairsOf(cooccurrence(t(), v(), 1), v()).length;
    return [() => `${v().length} words give ${all()} different pairs.`, () => `${all() - zeros()} pairs touch inside a sentence, so ${zeros()} pairs are zero.`];
  },
  "pb-tfidf-ngrams-09": (g, k) => {
    const m = () => sentModel(g.sents, g.boundary);
    return k === 0
      ? [() => `Count(like) = ${m().context.get("like") ?? 0}.`, () => ["coffee", "python", "nlp"].map((w) => bi(m(), "like", w)).join("; ") + "."]
      : [() => ["like", "love"].map((w) => bi(m(), "i", w)).join("; ") + "."];
  },
  "pb-tfidf-ngrams-10": (g, k) => {
    if (k === 0) return [() => `(a) P(cat) = ${sentModel([g.a]).unigram.get("cat") ?? 0} / ${sentModel([g.a]).N}; (b) P(cat) = ${sentModel([g.b]).unigram.get("cat") ?? 0} / ${sentModel([g.b]).N}.`];
    if (k === 1) return [() => `Bigram "I love" appears ${sentModel(g.c).bigram.get("i love") ?? 0} times. ${bi(sentModel(g.c), "love", "ai")}.`];
    return [() => `Vectors over the shared words: ${countsOf(g.v).vocab.join(", ")}; ${countsOf(g.v).counts.map((r) => `[${r.join(", ")}]`).join(" and ")}.`, () => "cosine = dot product / (length × length)."];
  },
  "pb-tfidf-ngrams-11": (g, k) => {
    if (k === 0) return [() => g.s.map((x) => { const t = tok(x, { punct: true }); return `${t.length} tokens, "the" ${t.filter((w) => w === "the").length} times`; }).join("; ") + "."];
    const m = () => tfidf(g.docs);
    return [() => `N = ${m().N}; DF(cat) = ${m().df[m().vocab.indexOf("cat")]}, DF(the) = ${m().df[m().vocab.indexOf("the")]}.`, () => `IDF(cat) = log10(${m().N}/${m().df[m().vocab.indexOf("cat")]}) = ${fmt(wordIdf(m(), "cat"), 4)}; IDF(the) = ${fmt(wordIdf(m(), "the"), 4)}.`];
  },
  "pb-tfidf-ngrams-12": (g, k) => {
    const m = () => tfidf(g.docs, { variant: "sklearn" });
    return k === 0
      ? [() => `N = ${m().N}. Vocabulary (A to Z): ${m().vocab.join(", ")}. DF: ${pairs(m().vocab, m().df)}.`, () => `IDF = ln((1 + N) / (1 + DF)) + 1: ${fmtVec(m().idf, 4)}.`]
      : [() => `Doc 1 raw counts: ${m().counts[0].join(", ")}. Multiply by IDF, then divide by the row's length.`, () => `Row 1 after L2 scaling: ${fmtVec(m().tfidf[0], 4)}.`];
  },
  "pb-tfidf-ngrams-13": (g, k) => {
    const t = () => tok(k === 0 ? g.a : g.b);
    return [() => `The sentence has L = ${t().length} words.`, () => `Number of n-grams = L − n + 1: ${(k === 0 ? [1, 2, 3, 4] : [1, 2, 3]).map((n) => `n = ${n}: ${ngrams(t(), n).length}`).join(", ")}.`];
  },
  "var-tfidf-ngrams-1": (g, k) => {
    const m = () => sentModel(g.sents, g.boundary);
    const kk = k === 0 ? 0 : 1;
    return [() => `Count(I) = ${m().context.get("i") ?? 0}, V = ${m().V}.`, () => ["like", "love", "ai"].map((w) => bi(m(), "i", w, kk)).join("; ") + "."];
  },
  "var-tfidf-ngrams-2": (g) => {
    const m = () => tfidf(g.docs);
    return [() => `N = ${m().N}. DF: ${pairs(m().vocab, m().df)}.`, () => cellLine(m(), "b", 0), () => cellLine(m(), "d", 2), () => cellLine(m(), "a", 0)];
  },
  "var-tfidf-ngrams-3": (g) => [
    () => `Product = ${g.probs.join(" × ")} = ${fmt(g.probs.reduce((a, b) => a * b, 1), 6)}.`,
    () => `N = ${g.probs.length}, so PP = product^(−1/${g.probs.length}) = ${fmt(perplexity(g.probs), 4)}.`,
  ],
};

// Live-answer markers for golden values (data-golden on the answer-key entry of that part).
const GOLDEN = { "exam-tfidf": { 0: "exam-tfidf-nlp", 1: "exam-tfidf-ai" }, "exam-perplexity": { 1: "exam-perplexity" }, "pb-tfidf-ngrams-11": { 1: "pb11-idf" } };

// Extra answer-key lines (variants worth seeing next to the main answer).
const EXTRA = {
  "pb-tfidf-ngrams-07": (g) => ({ "IDF with natural log": tfidf(g.docs, { base: Math.E }).idf, "TF-IDF of Doc 1 with natural log": tfidf(g.docs, { base: Math.E }).tfidf[0] }),
  "pb-tfidf-ngrams-11": (g) => ({ "TF(the), words only, no full stop": g.s.map((x) => { const t = tok(x); return t.filter((w) => w === "the").length / t.length; }) }),
  "exam-perplexity": (g) => ({ "perplexity with add-one smoothing": sentencePerplexity(sentModel(g.sents, g.boundary), sentenceTokens(g.test, { boundary: g.boundary }), 1).perplexity }),
  "pb-tfidf-ngrams-05": (g) => ({ "sum of the Laplace probabilities": sum(addK(g.counts, 1)) }),
};

// Numeric givens: window / counts / probabilities. Upper bounds keep the n x n tables and sums small.
const NUM_MAX = { num: 20, nums: 1000 };

function editors(p, g, change) {
  const labelled = (label, input) => h("label", { class: "fld" }, h("span", { class: "fld-l" }, label), input);
  const capNote = () => h("p", { class: "fld-note" }, CAP_HINT);
  return p.edit.map((f) => {
    if (f.type === "texts") return h("div", { class: "given-texts" }, ...g[f.key].map((v, i) => labelled(`${f.label} ${i + 1}`, cappedInput(v, `${f.label} ${i + 1}`, (t) => change({ [f.key]: g[f.key].map((x, j) => (j === i ? t : x)) })))), capNote());
    if (f.type === "text") return h("div", { class: "given-texts" }, labelled(f.label, cappedInput(g[f.key], f.label, (t) => change({ [f.key]: t }))), capNote());
    if (f.type === "num") return labelled(f.label, numInput(g[f.key], f.label, (v) => change({ [f.key]: v }), { min: f.min, max: NUM_MAX.num }));
    if (f.type === "nums") {
      const prob = f.min === 0; // [0, 1]: spinner step 0.05, not "any" (= 1, leaves the range)
      return h("div", { class: "given-texts" }, ...g[f.key].map((v, i) => labelled(`${f.label} ${g.words?.[i] ?? i + 1}`, numInput(v, `${f.label} ${g.words?.[i] ?? i + 1}`, (x) => change({ [f.key]: g[f.key].map((y, j) => (j === i ? x : y)) }), { min: f.min, max: prob ? 1 : NUM_MAX.nums, step: prob ? 0.05 : "any" }))));
    }
    return checkField(f.label, g[f.key], (v) => change({ [f.key]: v })).el;
  });
}

// Restate every given as a live output, so the page responds to edits while the answer key is hidden.
function restate(p, g) {
  const out = {};
  for (const f of p.edit) {
    const v = g[f.key];
    if (f.type === "texts") v.forEach((t, i) => (out[`${f.label} ${i + 1}, words`] = tok(t).join(" ") || "none"));
    else if (f.type === "text") out[`${f.label}, words`] = tok(v).join(" ") || "none";
    else if (f.type === "nums") out[f.label] = v.join(", ");
    else out[f.label] = f.type === "check" ? (v ? "on" : "off") : String(v);
  }
  return out;
}

function card(parent, env, p) {
  const { ctx } = env;
  const g = structuredClone(p.given);
  const fig = ctx.sections.visual(parent, "problem", { title: `${p.tag}: ${p.title}` });
  fig.parentElement.classList.add("problem");

  const dl = h("dl", { class: "st-values" });
  // Collapsed by default so practice is not spoiled; the live key sits inside.
  const keySlot = h("div");
  const key = ctx.sections.answerKey(keySlot, { title: "Show answer key", hint: "Live answer key: it follows the givens above. Try the problem first." });
  key.body.append(dl);
  const checkers = h("div", { class: "checkers" });
  const restated = h("dl", { class: "st-values" });
  const steps = STEPS[p.id] ?? (() => []);

  function mountCheckers() {
    const prev = [...checkers.querySelectorAll("input.ck-input")].map((i) => i.value);
    checkers.replaceChildren();
    p.parts.forEach((part, k) => ctx.sections.checker(checkers, { label: part.label, expected: () => part.answer(g), tol: 1e-3, steps: steps(g, k) }));
    checkers.querySelectorAll("input.ck-input").forEach((i, k) => (i.value = prev[k] ?? ""));
  }
  function refresh() {
    renderValues(dl, { ...Object.fromEntries(p.parts.map((q) => [q.label, q.answer(g)])), ...(EXTRA[p.id]?.(g) ?? {}) });
    Object.entries(GOLDEN[p.id] ?? {}).forEach(([i, key]) => dl.children[Number(i)]?.querySelector("dd").setAttribute("data-golden", key));
    renderValues(restated, restate(p, g));
    mountCheckers();
  }
  const change = (patch) => {
    Object.assign(g, patch);
    refresh();
  };

  fig.append(
    h("p", { class: "q-meta" }, h("span", { class: "marks" }, `${p.marks} marks`), h("span", { class: "q-src" }, p.source)),
    p.prompt ? h("p", { class: "q-text" }, p.prompt) : null,
    h("p", { class: "q-text" }, p.ask),
    h("div", { class: "given" }, ...editors(p, g, change)),
    restated,
    p.note ? h("p", { class: "q-note" }, p.note) : null,
    keySlot,
    checkers,
  );
  refresh();
}

export function buildExam(body, env) {
  const [exam, bank, more] = [
    problems.filter((p) => p.id.startsWith("exam-")),
    problems.filter((p) => p.id.startsWith("pb-")),
    problems.filter((p) => p.id.startsWith("var-")),
  ];
  exam.forEach((p) => card(body, env, p));
  const lecturer = env.ctx.sections.collapsible(body, `The lecturer's problem bank: ${bank.length} items with their original numbers`);
  bank.forEach((p) => card(lecturer, env, p));
  const extra = env.ctx.sections.collapsible(body, `More practice: ${more.length} problems in the exam's style`);
  more.forEach((p) => card(extra, env, p));
}
