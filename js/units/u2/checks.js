// Check questions for Unit 2: text-file choices -> ctx.check specs; computed-numeric questions become live checkers (answers from js/core).
import { analogyVector, charNgrams, cosine as cosineVec, dot, tableEntries } from "../../core/embeddings.js";
import { addK, bigramProb, ngrams, perplexity, unigramProb } from "../../core/ngram.js";
import { cosine, idf } from "../../core/tfidf.js";
import { w2vFacts } from "./figures/embed.js";
import { distFacts } from "./figures/cosine.js";
import { model } from "./figures/lang.js";
import { int, plain } from "./kit.js";

const choice = ({ q, options, answer, why }) => ({ type: "choice", q, options: options.map((text, i) => ({ text, ok: i === answer })), why });
const checker = (label, expected, steps, tol) => ({ type: "checker", label, expected, steps, ...(tol ? { tol } : {}) });

// topic -> { question index: () => checker spec }. Each replaces a multiple-choice item whose answer is a computed number.
const LIVE = {
  "2.1": {
    1() {
      const m = model(["cat dog cat cat bird"]);
      return checker("A corpus is cat dog cat cat bird. What is the maximum likelihood estimate of P(cat)? (1 number)", unigramProb(m, "cat"), [`cat occurs ${int(m.unigram.get("cat"))} times in ${int(m.N)} words.`, "MLE is the observed count over the total."]);
    },
    3() {
      const m = model(["I love AI", "I love NLP"]);
      return checker("In the corpus I love AI and I love NLP, what is P(AI | love)? (1 number)", bigramProb(m, "love", "ai"), [`love starts ${int(m.context.get("love"))} pairs.`, `love AI occurs ${int(m.bigram.get("love ai"))} time.`]);
    },
  },
  "2.2": {
    0() {
      const ts = ["w1", "w2", "w3", "w4", "w5"];
      return checker("A sentence has 5 words and no start or end markers. How many bigrams and how many trigrams does it contain? (2 numbers)", [ngrams(ts, 2).length, ngrams(ts, 3).length], ["L - n + 1 for each n."]);
    },
    1() {
      const m = model(["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"]);
      return checker("The corpus is I like NLP; I like Python; I like coffee; I love NLP; You like coffee. With P(w2 | w1) = Count(w1, w2) / Count(w1), what is P(coffee | like)? (1 number)", bigramProb(m, "like", "coffee"), [`like starts ${int(m.context.get("like"))} pairs.`, `like coffee occurs ${int(m.bigram.get("like coffee"))} times.`]);
    },
    2() {
      const counts = [4, 3, 1];
      const total = counts.reduce((a, b) => a + b, 0);
      return checker("Counts cat 4, dog 3 and bird 1 (total 8). With Laplace smoothing, (Count + 1) / (Total + V), what is the probability of bird? (1 number)", addK(counts, 1)[2], [`V = ${int(counts.length)}.`, `(1 + 1) / (${int(total)} + ${int(counts.length)}).`]);
    },
    4() {
      return checker("A language model gives each of 3 test words probability 1/8. What is the perplexity? (1 number)", perplexity([1 / 8, 1 / 8, 1 / 8]), ["Every factor is 1/8, so the root cancels the power."]);
    },
  },
  "2.3": {
    1() {
      const N = 4;
      const tf = 2 / 10;
      return checker("There are N = 4 documents. The word cat is in 1 of them and occurs 2 times in a 10-word document. With IDF = log10(N / DF), what is its TF-IDF in that document? (1 number)", tf * idf([1], N)[0], [`TF = 2/10 = ${plain(tf)}.`, `IDF = log10(${int(N)}/1) = ${plain(idf([1], N)[0], 4)}.`]);
    },
    2() {
      return checker("In a corpus of N = 1000 documents a word appears in 10 of them. What is its IDF with base 10? (1 number)", idf([10], 1000)[0], ["IDF = log10(N / DF) = log10(100)."]);
    },
    3() {
      return checker("With the vocabulary cat, dog, bird, the documents cat dog and cat bird have vectors [1, 1, 0] and [1, 0, 1]. What is their cosine similarity? (1 number)", cosine([1, 1, 0], [1, 0, 1]), ["Dot product 1; each length is the square root of 2."]);
    },
  },
  "2.4": {
    1() {
      const f = w2vFacts();
      return checker("In the cat sat on the mat the window is 2 on each side. How many skip-gram pairs are made for the target sat? (1 number)", f.sat.length, [`The context of sat is ${f.sat.join(", ")}.`]);
    },
    3() {
      return checker("Word2Vec keeps two tables, E and U, each with 50,000 rows and 300 columns. How many entries does one table hold? (1 number, no commas)", tableEntries(50000, 300), ["Rows times columns."]);
    },
    5() {
      const pieces = charNgrams("where", 3, 3, { boundary: true });
      return checker("FastText cuts where into 3-grams with the markers < and >. How many pieces does it get? (1 number)", pieces.length, [`The pieces are ${pieces.join(", ")}.`]);
    },
  },
  "2.5": {
    0() {
      return checker("p = [3, 0] and q = [4, 4]. What is the cosine similarity of p and q? (1 number)", cosineVec([3, 0], [4, 4]), ["Dot product 12; lengths 3 and the root of 32."]);
    },
    3() {
      return checker("a = [1, 2, 3] and b = [2, 0, 1]. What is the dot product a . b? (1 number)", dot([1, 2, 3], [2, 0, 1]), ["Multiply matching entries, then add."]);
    },
    5() {
      return checker("Using king = [1, 8, 8], man = [1, 7, 1] and woman = [9, 7, 1], what is king - man + woman? (3 numbers)", analogyVector([1, 7, 1], [1, 8, 8], [9, 7, 1]), ["Subtract man from king, then add woman, entry by entry."]);
    },
  },
  "2.6": {
    1() {
      return checker("In The cat drinks milk and The dog drinks milk, the neighbour counts (window 1) of cat and dog are the same. What is the cosine of their rows? (1 number)", distFacts().catDog, ["Two equal vectors point the same way."]);
    },
  },
};

/** Questions of a topic's Check: the text file's choices, with the computed-numeric ones swapped for live checkers. */
export const checkQuestions = (check) => check.questions.map((q, i) => LIVE[check.topic]?.[i]?.() ?? choice(q));
