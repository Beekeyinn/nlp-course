// Model answers (Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1). DOM-free: numbers come from js/core.
import { tfidf } from "../../core/tfidf.js";
import { bigramProb, buildModel, sentencePerplexity, sentenceTokens } from "../../core/ngram.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { EXAM_PP, EXAM_TFIDF } from "./data.js";

const T = String.raw;
const dfn = (term, label = term) => `<dfn data-term="${term}">${label}</dfn>`;

export function tfidfAnswer() {
  const m = tfidf(EXAM_TFIDF.docs);
  const at = (w) => m.vocab.indexOf(w);
  const [nlp, ai] = [at("nlp"), at("ai")];
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `${dfn("tf-idf", "TF-IDF")} scores how important a word is to one document inside a collection. ${dfn("term frequency", "TF")} says how common the word is in that document. ${dfn("inverse document frequency", "IDF")} says how rare it is across the documents.`,
        earn: "1 mark for the importance-to-a-document idea. 1 mark for naming TF (local) and IDF (global).",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`\mathrm{TF}(t,d)=\dfrac{\text{count of }t\text{ in }d}{\text{words in }d},\quad \mathrm{IDF}(t)=\log_{10}\dfrac{N}{\mathrm{DF}(t)},\quad \htmlClass{c-cat-1}{\mathrm{TF\text{-}IDF}}(t,d)=\mathrm{TF}\times\mathrm{IDF}`,
        inWords: "how often the word appears here, times how unusual the word is across all documents.",
        earn: "1 mark for TF = count / words in the document. 1 mark for IDF = log(N / DF) and the product.",
      },
      {
        part: "Why it works",
        marks: 3,
        text: `A word in every document has DF = N, so IDF = log(1) = 0 and its weight is 0 however often it appears: common words such as "the" are switched off. A word in one document has the largest IDF, so it marks what is special about that document. The ${dfn("log")} stops IDF growing too fast for rare words. Weakness: it ignores word order and meaning, so it only counts words.`,
        earn: "1 mark for IDF = 0 when DF = N. 1 mark for rare words getting a high weight. 1 mark for a limit (order or meaning ignored).",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `N = ${m.N} documents. NLP in Doc 1: TF = 1/${m.lengths[0]} = ${fmt(m.tf[0][nlp], 4)}, DF = ${m.df[nlp]}, IDF = log10(${m.N}/${m.df[nlp]}) = ${fmt(m.idf[nlp], 4)}, so TF-IDF = ${fmt(m.tfidf[0][nlp], 4)}. AI in Doc 3: TF = ${fmt(m.tf[2][ai], 4)}, DF = ${m.df[ai]}, IDF = ${fmt(m.idf[ai], 4)}, so TF-IDF = ${fmt(m.tfidf[2][ai], 4)}.`,
        earn: "1 mark for each correct TF-IDF (within the exam's rounding). Show TF, DF and IDF on the way.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "TF-IDF keeps the words that tell documents apart and mutes the words that appear everywhere. NLP is the more telling word here because it occurs in one document only.",
        earn: "1 mark for linking the numbers back to why IDF matters.",
      },
    ],
    mistakes: [
      "Dividing by the number of documents instead of the number of words in the document when computing TF.",
      "Writing IDF = DF / N, upside down. Rare words must score higher.",
      "Taking N as the total word count. N is the number of documents.",
      "Mixing log bases without saying so. The lecturer's numbers use base 10; ln gives larger values.",
      "Saying IDF is zero for a rare word. It is zero only when the word is in every document.",
    ],
  };
}

export function perplexityAnswer() {
  const model = buildModel(EXAM_PP.sents.map((s) => sentenceTokens(s, { boundary: true })));
  const r = sentencePerplexity(model, sentenceTokens(EXAM_PP.test, { boundary: true }));
  const aiLove = bigramProb(model, "love", "ai", 1);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `${dfn("perplexity")} measures how surprised a ${dfn("language model")} is by a test sentence. It is the inverse probability of the sentence, taken per word. Lower is better. (Not covered in slides: standard definition.)`,
        earn: "1 mark for surprise or inverse probability. 1 mark for per word and lower is better.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`\mathrm{PP}(W)=P(w_1\dots w_N)^{-1/N}=\exp\!\Big(-\tfrac1N\sum_{i=1}^{N}\ln\htmlClass{c-prob}{P}(w_i\mid w_{i-1})\Big)`,
        inWords: "the geometric mean of the inverse word probabilities, which is the exponential of the average surprise per word.",
        earn: "1 mark for P(w1...wN) to the power -1/N. 1 mark for the bigram chain or the exp(cross-entropy) form.",
      },
      {
        part: "Why per word and why smooth",
        marks: 3,
        text: `Longer sentences always get smaller probabilities, so we take the N-th root to compare fairly. PP = ${dfn("cross-entropy", "exp(cross-entropy)")}. It reads as a ${dfn("branching factor")}: PP = k means the model is as unsure as a fair k-sided die at every word. A bigram never seen in training has MLE probability 0, so the whole sentence gets 0 and PP is infinite. ${dfn("laplace smoothing", "Laplace smoothing")}, (count + 1) / (total + V), gives every pair a small share.`,
        earn: "1 mark for normalising by N. 1 mark for the branching-factor or cross-entropy reading. 1 mark for zero probability breaking PP and smoothing as the fix.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `Test sentence "${EXAM_PP.test}" with &lt;s&gt; and &lt;/s&gt;: the ${r.N} probabilities are ${fmtVec(r.factors.map((f) => f.p), 4)}. P(sentence) = ${fmt(r.prob, 4)}. PP = ${fmt(r.prob, 4)}^(-1/${r.N}) = ${fmt(r.perplexity, 4)}. With add-one smoothing and V = ${model.V}, P(AI | love) = (0 + 1) / (${model.context.get("love")} + ${model.V}) = ${fmt(aiLove, 4)}.`,
        earn: "1 mark for the probabilities and the product. 1 mark for PP and the smoothed value.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: `The model is about as unsure as a ${fmt(r.perplexity, 2)}-sided die on this sentence. Report perplexity on held-out text, with smoothing so unseen pairs do not give infinity.`,
        earn: "1 mark for interpreting the number and naming held-out text or smoothing.",
      },
    ],
    mistakes: [
      "Using the sentence probability without the -1/N root, so longer sentences look worse.",
      "Taking N as the number of words and forgetting that &lt;/s&gt; is also predicted.",
      "Forgetting that V in the Laplace denominator counts every word type, including &lt;/s&gt;.",
      "Dividing by Count(w) taken from the unigram table when the question defines the context count as the first word of a bigram.",
      "Calling a higher perplexity better. Lower perplexity means less surprise.",
    ],
  };
}
