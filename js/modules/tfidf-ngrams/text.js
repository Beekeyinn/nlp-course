// Prose sections: idea, core theory (formulas, derivations, variant and erratum notes), pitfalls.
import { addK, bigramProb, buildModel, effectiveBranching, loadedDie, sentencePerplexity, sentenceTokens } from "../../core/ngram.js";
import { tfidf } from "../../core/tfidf.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";
import { EX11_SENTS, EX6_SENTS, LECTURER_DOCS, SLIDE28_DOCS } from "./data.js";
import { sentModel } from "./problems.js";

export function buildIdea(body, env) {
  const { ctx } = env;
  const { intuition, prose } = ctx.sections;
  intuition(
    body,
    `Think of a library catalogue. A word that is in every book, like "the", tells you nothing about any one book. A word in only a few tells you a lot. ${dfn("tf-idf", "TF-IDF")} scores exactly that. To guess the next word, count what followed it before: that is an ${dfn("n-gram")}. ${dfn("perplexity")} asks how surprised the model is by new text, as if it rolled a die with that many faces.`,
  );
  prose(body, "Start with the lab: it holds the lecturer's own documents. Change any word and every number below follows.");
}

export function buildTheory(body, env) {
  const { ctx } = env;
  const { prose, source, collapsible } = ctx.sections;
  const { formula } = ctx.katex;

  prose(body, `${dfn("tf-idf", "TF-IDF")} gives each word in a document a weight. ${dfn("term frequency", "TF")} is how common the word is in that document. ${dfn("inverse document frequency", "IDF")} is how rare it is across all documents. A word in every document gets IDF 0.`);
  formula(
    body,
    T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d},\quad \mathrm{IDF}(t)=\log_{10}\dfrac{N}{\mathrm{DF}(t)},\quad \htmlClass{c-cat-1}{\mathrm{TF\text{-}IDF}(t,d)}=\mathrm{TF}(t,d)\times\mathrm{IDF}(t)`,
    "how often the word appears in this document, times how unusual the word is across all N documents. N counts documents, DF counts the documents that contain the word.",
  );

  prose(body, `In the ${dfn("vector space model")} each document is a vector with one TF-IDF number per word. ${dfn("cosine similarity", "Cosine similarity")} ranks documents against a query: 1 is the same direction, 0 shares no weighted word.`);
  formula(body, T`\cos(\htmlClass{c-cat-1}{d_a},\htmlClass{c-cat-1}{d_b})=\dfrac{d_a\cdot d_b}{\lVert d_a\rVert\,\lVert d_b\rVert}`, "the dot product of two document vectors divided by their lengths: the cosine of the angle between them.");

  prose(body, `A ${dfn("language model")} gives each sentence a probability. The ${dfn("chain rule")} splits it into one factor per word, and a bigram model keeps only the previous word. ${dfn("maximum likelihood estimate", "MLE")} reads each factor off the counts, with ${dfn("boundary token", "&lt;s&gt; and &lt;/s&gt;")} marking the ends.`);
  formula(
    body,
    T`P(w_1\dots w_n)\approx\prod_{i=1}^{n}\htmlClass{c-prob}{P}(w_i\mid w_{i-1}),\qquad \htmlClass{c-prob}{P}(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}w_i)}{C(w_{i-1})}`,
    "multiply, word by word, how often this word followed the previous one divided by how often the previous word started a pair.",
  );

  prose(body, `A pair never seen in training gets probability 0, which makes the whole sentence impossible. ${dfn("laplace smoothing", "Laplace smoothing")} adds 1 to every count; ${dfn("add-k smoothing", "add-k")} adds a smaller k. A little probability moves from seen pairs to unseen ones.`);
  formula(
    body,
    T`\htmlClass{c-prob}{P}_k(w_i\mid w_{i-1})=\dfrac{C(w_{i-1}w_i)+k}{C(w_{i-1})+kV}`,
    "add k to the count and k times the vocabulary size V to the total. k = 0 is MLE, k = 1 is Laplace, and each row still adds up to 1.",
  );

  prose(body, `${dfn("perplexity")} turns the sentence probability into surprise per word. Lower is better. PP = k means the model is as unsure as a fair k-sided die at every word. One zero-probability pair makes PP infinite.`);
  formula(
    body,
    T`\mathrm{PP}(W)=P(w_1\dots w_N)^{-1/N}=\exp\!\Big(-\tfrac1N\sum_{i=1}^{N}\ln\htmlClass{c-prob}{P}(w_i\mid w_{i-1})\Big)=2^{H}`,
    "the geometric mean of the inverse word probabilities; equally, the exponential of the cross-entropy H (use 2 to the H when H is in bits).",
  );

  source(
    body,
    "class_materials/2_Statistical NLP Fundamentals.pdf pp.3-11 (probability, n-grams, Laplace, TF-IDF, vector space); class_materials/Embeddings_Fundamentals of NLP.pdf pp.23-28 (TF-IDF numbers); class_materials/2_exercises.pdf pp.1-10; class_materials/N_gram.docx. Not covered in slides: perplexity, add-k smoothing, <s> and </s> (standard forms used).",
  );

  const dv = collapsible(body, "Show derivation: smoothing sums to 1, perplexity as a die, why a log");
  formula(dv, T`\sum_{w}\dfrac{C(a,w)+k}{C(a)+kV}=\dfrac{\sum_w C(a,w)+kV}{C(a)+kV}=\dfrac{C(a)+kV}{C(a)+kV}=1`, "each row of the smoothed table still adds up to 1, because the kV added on top is exactly the kV added below.");
  formula(dv, T`P(W)=\Big(\dfrac1k\Big)^{N}\;\Rightarrow\;\mathrm{PP}=\Big(\big(\tfrac1k\big)^{N}\Big)^{-1/N}=k`, "if every word has probability 1 / k, the root cancels the power and leaves k: the number of equally likely choices.");
  formula(dv, T`\log\dfrac{N}{\mathrm{DF}}=-\log\dfrac{\mathrm{DF}}{N}`, "IDF is the surprise of picking a document at random and finding the word in it: rare words are more surprising. The log stops IDF growing too fast.");

  const m10 = tfidf(LECTURER_DOCS);
  const mE = tfidf(LECTURER_DOCS, { base: Math.E });
  const at = (m, w) => m.idf[m.vocab.indexOf(w)];
  const s28 = tfidf(SLIDE28_DOCS, { variant: "sklearn" });
  const e5 = addK([4, 3, 1], 1);
  const e6 = sentModel(EX6_SENTS);
  const vn = collapsible(body, "Variant and erratum notes: other conventions, and slide errors");
  vn.append(
    h("p", { html: `<strong>Variant note A (log base).</strong> The lecturer's numbers use base 10: IDF(cat) = ${fmt(at(m10, "cat"), 4)} and IDF(the) = ${fmt(at(m10, "the"), 4)}. The natural log gives ${fmt(at(mE, "cat"), 4)} and ${fmt(at(mE, "the"), 4)}. The ranking of words is the same; only the scale differs.` }),
    h("p", { html: "<strong>Variant note B (scikit-learn).</strong> TfidfVectorizer uses the raw count as TF, IDF = ln((1 + N) / (1 + DF)) + 1 (never 0), scales every row to length 1, and drops one-letter words such as I and a. Its numbers will not match the lecturer's. Use the Formula menu in the lab to compare." }),
    h("p", { html: "<strong>Variant note C (context count and boundaries).</strong> The slides define Count(w1) as the number of times w1 is the first word of a bigram, and never use &lt;s&gt; or &lt;/s&gt;. With the boundary marks on, the first word is scored as P(word | &lt;s&gt;) and the last as P(&lt;/s&gt; | word); V counts &lt;/s&gt; but not &lt;s&gt;." }),
    h("p", { html: "<strong>Variant note D (perplexity).</strong> Perplexity and add-k smoothing are not in the slides; the standard forms above are used. Some books write perplexity with log base 2: 2^H gives the same number as e^H." }),
    h("p", { html: `<strong>Erratum note 1 (p.28 TF-IDF output).</strong> <code>Embeddings_Fundamentals of NLP.pdf</code> p.28, and the same output on <code>Word Embeddings in NLP.pdf</code> pp.7-8, print 0.3404 for seven words of document 1 and 0.4346 for "the". scikit-learn's defaults give ${fmt(s28.tfidf[0][s28.vocab.indexOf("dog")], 4)} and ${fmt(s28.tfidf[0][s28.vocab.indexOf("the")], 4)} for that input; document 2 gives ${fmt(s28.tfidf[1][0], 4)}, which matches the slide. Load "Slide p.28" in the lab to see it.` }),
    h("p", { html: `<strong>Erratum note 2 (Exercise 5).</strong> <code>2_exercises.pdf</code> prints 0.50, 0.40, 0.20, which add up to 1.1. With counts 4, 3, 1 (total 8, V = 3) the formula gives ${fmtVec(e5, 4)}.` }),
    h("p", { html: `<strong>Erratum note 3 (Exercise 6).</strong> <code>2_exercises.pdf</code> prints P(NLP|like) = 0.4, P(Python|like) = 0.3, P(coffee|like) = 0.2. "like" is followed once by each, so each is ${fmt(bigramProb(e6, "like", "nlp"), 4)}.` }),
    h("p", { html: "<strong>Erratum note 4 (Exercise 3).</strong> <code>2_exercises.pdf</code> p.2 gives on-mat = 1. In \"the cat sat on the mat\" the words on and mat are never adjacent, so the entry is 0." }),
    h("p", { html: "<strong>Convention note.</strong> <code>Embeddings_Fundamentals of NLP.pdf</code> p.24 gets TF(the) = 2/7 only by counting the full stop as a word; words alone give 2/6." }),
  );
}

export function buildPitfalls(body) {
  const z = tfidf(["a b", "a c", "a d"]);
  const m10 = tfidf(LECTURER_DOCS);
  const mE = tfidf(LECTURER_DOCS, { base: Math.E });
  const sk = tfidf(LECTURER_DOCS, { variant: "sklearn" });
  const idx = (m, w) => m.vocab.indexOf(w);
  const ex11 = buildModel(EX11_SENTS.map((s) => sentenceTokens(s, { boundary: true })));
  const test = sentenceTokens("You love NLP", { boundary: true });
  const mle = sentencePerplexity(ex11, test, 0);
  const big = sentencePerplexity(ex11, test, 50);
  const items = [
    `<strong>A word in every document scores 0.</strong> log(N / N) = ${fmt(z.idf[0], 4)}, so TF-IDF is ${fmt(z.tfidf[0][0], 4)} however often the word occurs.`,
    `<strong>The log base changes the numbers.</strong> IDF(cat) is ${fmt(m10.idf[idx(m10, "cat")], 4)} in base 10 and ${fmt(mE.idf[idx(mE, "cat")], 4)} with ln. Say which one you use.`,
    "<strong>TF divides by words in the document</strong>, not by the number of documents or the vocabulary size.",
    `<strong>scikit-learn is not the lecturer's formula.</strong> Its IDF(the) is ${fmt(sk.idf[idx(sk, "the")], 4)}, the lecturer's ${fmt(m10.idf[idx(m10, "the")], 4)}.`,
    "<strong>Count(w1) is w1 as the first word of a bigram.</strong> A sentence-final word is not counted unless &lt;/s&gt; follows it.",
    `<strong>One unseen pair ruins the sentence.</strong> Without smoothing "You love NLP" has probability ${fmt(mle.prob, 4)} and perplexity ${fmt(mle.perplexity, 4)}.`,
    `<strong>V counts word types, including &lt;/s&gt;.</strong> Here V = ${ex11.V}, not ${ex11.V - 1}. Get V wrong and every Laplace probability is wrong.`,
    `<strong>Do not smooth too hard.</strong> With k = 50 the same sentence has perplexity ${fmt(big.perplexity, 4)}, close to the uniform guess V = ${ex11.V}.`,
    `<strong>Take the N-th root.</strong> Without it a longer sentence always looks worse. A fair 6-sided die has perplexity ${fmt(effectiveBranching(loadedDie(6, 1 / 6)), 0)} whatever the length.`,
    "<strong>Compare perplexity only on the same text and vocabulary.</strong> A different tokeniser changes N and V, so the numbers are not comparable.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
