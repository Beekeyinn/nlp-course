// Two step-throughs with real numbers: one TF-IDF cell, and one sentence probability to perplexity. Numbers from js/core.
import { tfidf } from "../../core/tfidf.js";
import { BOS, EOS, sentencePerplexity, sentenceTokens } from "../../core/ngram.js";
import { fmt } from "../../ui/format.js";
import { T, h, store } from "../../ui/dom.js";
import { selectField } from "../../ui/forms.js";
import { texRow } from "../../ui/katex.js";
import { modelOfNg } from "./ngram-lab.js";

const logTex = (b) => (b === 10 ? T`\log_{10}` : b === 2 ? T`\log_{2}` : T`\ln`);
const texTok = (t) => (t === BOS ? T`\langle s\rangle` : t === EOS ? T`\langle /s\rangle` : T`\text{${t}}`);
const prob = (f) => T`P(${texTok(f.next)}\mid ${texTok(f.prev)})`;

// ---- stepper 1: one TF-IDF cell, lecturer's form ----
function cellSteps(s, sel) {
  const m = tfidf(s.docs, { base: s.base });
  if (m.V === 0) return [{ label: "No words", caption: "Add words to the documents in the lab to step through a TF-IDF cell." }];
  const j = Math.max(0, m.vocab.indexOf(sel.term));
  const d = Math.min(sel.doc, m.N - 1);
  const word = m.vocab[j];
  const [count, len, tf, df, idf, w] = [m.counts[d][j], m.lengths[d], m.tf[d][j], m.df[j], m.idf[j], m.tfidf[d][j]];
  const lg = logTex(s.base);
  const sk = tfidf(s.docs, { variant: "sklearn" });
  const kj = sk.vocab.indexOf(word);
  return [
    { label: "1. Count", caption: `How many times does "${word}" occur in Doc ${d + 1}? ${count} time${count === 1 ? "" : "s"}.`, latex: T`C=${count}`, values: { word, document: `Doc ${d + 1}`, count: String(count) } },
    { label: "2. Length", caption: `Doc ${d + 1} has ${len} word${len === 1 ? "" : "s"} in all.`, latex: T`L_{d}=${len}`, values: { "words in the document": String(len) } },
    { label: "3. TF", caption: "Term frequency: the count divided by the document length.", latex: T`\mathrm{TF}=\dfrac{${count}}{${len}}=${fmt(tf, 4)}`, values: { TF: tf }, highlight: "TF" },
    { label: "4. DF", caption: `Document frequency: "${word}" appears in ${df} of the ${m.N} documents.`, latex: T`\mathrm{DF}=${df},\quad N=${m.N}`, values: { DF: String(df), N: String(m.N) } },
    { label: "5. IDF", caption: df === m.N ? "The word is in every document, so N / DF = 1 and its log is 0: the word carries no weight." : "Inverse document frequency: the log of N divided by DF. Rarer words score higher.", latex: T`\mathrm{IDF}=${lg}\dfrac{${m.N}}{${df}}=${fmt(idf, 4)}`, values: { IDF: idf }, highlight: "IDF" },
    { label: "6. TF-IDF", caption: "Multiply the two.", latex: T`\htmlClass{c-cat-1}{\mathrm{TF\text{-}IDF}}=${fmt(tf, 4)}\times${fmt(idf, 4)}=\htmlClass{c-cat-1}{${fmt(w, 4)}}`, values: { "TF-IDF": w }, highlight: "TF-IDF" },
    {
      label: "7. Compare variants",
      caption: "Other books and libraries change the formula. The same cell under three conventions:",
      values: {
        "lecturer, log base 10": tfidf(s.docs).tfidf[d][j],
        "lecturer, natural log": tfidf(s.docs, { base: Math.E }).tfidf[d][j],
        "scikit-learn (smoothed IDF, row scaled to length 1)": kj < 0 ? NaN : sk.tfidf[d][kj],
      },
    },
  ];
}

export function buildCellStepper(body, env, st) {
  const fig = env.visual(body, "stepper-tfidf", { title: "One TF-IDF cell, step by step", caption: "Uses the documents from the first lab, always in the lecturer's form. Pick a word and a document." });
  const sel = store({ term: "cat", doc: 4 });
  const wordF = selectField("Word", [], "", (v) => sel.set({ term: v }));
  const docF = selectField("Document", [], "", (v) => sel.set({ doc: Number(v) }));
  const root = h("div");
  fig.append(h("div", { class: "ctl-row" }, wordF.el, docF.el), root);
  const stepper = env.ctx.stepper.createStepper(root, cellSteps(st.get(), sel.get()));
  const refresh = () => {
    const s = st.get();
    const m = tfidf(s.docs, { base: s.base });
    wordF.setOptions(m.vocab.map((w) => [w, w]), m.vocab.includes(sel.get().term) ? sel.get().term : m.vocab[0]);
    docF.setOptions(s.docs.map((_, i) => [i, `Doc ${i + 1}`]), Math.min(sel.get().doc, s.docs.length - 1));
    stepper.setSteps(cellSteps(s, sel.get()));
  };
  const offs = [st.on(refresh), sel.on(refresh)];
  refresh();
  env.track(() => {
    offs.forEach((f) => f());
    stepper.destroy();
  });
}

// ---- stepper 2: sentence probability to perplexity ----
function chainSteps(s) {
  const m = modelOfNg(s);
  if (m.V === 0) return [{ label: "No words", caption: "Add a sentence to the corpus in the lab to step through a probability chain." }];
  const tokens = sentenceTokens(s.test, { boundary: s.boundary });
  const r = sentencePerplexity(m, tokens, s.k);
  const ps = r.factors.map((f) => f.p);
  const k = s.k;
  const smooth = k === 0 ? "" : T`+${fmt(k, 2)}`;
  const counts = Object.fromEntries(r.factors.map((f, i) => [`${i + 1}. C(${f.prev} ${f.next}) / C(${f.prev})`, `${m.bigram.get(`${f.prev} ${f.next}`) ?? 0} / ${m.context.get(f.prev) ?? 0}`]));
  const at = (kk) => sentencePerplexity(m, tokens, kk).perplexity;
  return [
    { label: "1. Boundaries", caption: s.boundary ? "Mark the start and end of the sentence so the first and last word get a probability too." : "Boundary marks are off: the first word has no previous word, so it is not scored.", latex: T`W=${tokens.map(texTok).join(",\\,")}`, values: { tokens: tokens.join(" "), "N (words predicted)": r.N } },
    { label: "2. Look up counts", caption: "For each pair, count the pair and its first word in the training corpus.", values: counts },
    { label: "3. Probabilities", caption: k === 0 ? "Divide: P = C(previous, next) / C(previous). A pair never seen gives 0." : `Add k = ${fmt(k, 2)} to the count and k·V to the total: P = (C + k) / (C(previous) + k·V), with V = ${m.V}.`, latex: T`\htmlClass{c-prob}{P}=\dfrac{C(w_{i-1}w_i)${smooth}}{C(w_{i-1})${k === 0 ? "" : T`+${fmt(k, 2)}\cdot${m.V}`}}\;\Rightarrow\;${texRow(ps, 4, "c-prob")}`, values: { "P(w | previous)": ps }, highlight: "P(w | previous)" },
    { label: "4. Multiply", caption: "The chain rule with a one-word memory: multiply the probabilities.", latex: T`P(W)=${r.factors.map(prob).join("\\,")}=${fmt(r.prob, 6)}`, values: { "P(sentence)": r.prob, "ln P(sentence)": r.logProb } },
    { label: "5. Per word", caption: `Longer sentences get smaller probabilities, so take the ${r.N}-th root: that is the geometric mean of the inverse probabilities.`, latex: T`\mathrm{PP}=P(W)^{-1/${r.N}}=${fmt(r.prob, 6)}^{-1/${r.N}}`, values: { "cross-entropy, nats per word": r.crossEntropyNats, "cross-entropy, bits per word": r.crossEntropyBits } },
    { label: "6. Perplexity", caption: Number.isFinite(r.perplexity) ? `The model is as unsure as a fair die with ${fmt(r.perplexity, 2)} faces.` : "A probability of 0 makes the perplexity infinite. Smoothing is the fix.", latex: T`\mathrm{PP}=e^{H}=${fmt(r.perplexity, 4)}`, values: { perplexity: r.perplexity }, highlight: "perplexity" },
    { label: "7. Effect of smoothing", caption: "The same sentence under three values of k.", values: { "k = 0 (MLE)": at(0), "k = 0.1": at(0.1), "k = 1 (Laplace)": at(1) } },
  ];
}

export function buildChainStepper(body, env, ng) {
  const fig = env.visual(body, "stepper-perplexity", { title: "One sentence, from counts to perplexity", caption: "Uses the corpus, test sentence and k from the n-gram labs above. Change them there." });
  const root = h("div");
  fig.append(root);
  const stepper = env.ctx.stepper.createStepper(root, chainSteps(ng.get()));
  const off = ng.on((s) => stepper.setSteps(chainSteps(s)));
  env.track(() => {
    off();
    stepper.destroy();
  });
}
