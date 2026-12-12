// Model answers for the 10-mark trainer and the mock exam. Pure data, Node-safe; numbers come from js/core.
import { cosine, dot, norm, sgnsUpdate, unigramProbs } from "../../core/embeddings.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { PETS, SGNS_HAND } from "./data.js";
import { T, dfn } from "../../ui/dom.js";

/** Exam Q5: define embeddings, explain cosine similarity. 2 / 2 / 3 / 2 / 1. */
export function q5Answer() {
  const { cat, dog, car } = PETS;
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `An ${dfn("embedding")} maps each word to a ${dfn("dense vector")} of d real numbers (usually 50 to 300), learned from text so that words used in similar contexts get nearby vectors. A ${dfn("one-hot")} vector has V entries and treats every pair of words as equally unrelated.`,
        earn: "1 mark: a word becomes a dense real vector. 1 mark: similar contexts give nearby vectors, in contrast with one-hot.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`\cos(\emb{A},\emb{B})=\dfrac{\emb{A}\cdot\emb{B}}{\|\emb{A}\|\,\|\emb{B}\|}=\dfrac{\sum_i A_iB_i}{\sqrt{\sum_i A_i^2}\sqrt{\sum_i B_i^2}}`,
        inWords: "multiply matching entries and add, then divide by the two lengths. The result is the cosine of the angle between the vectors.",
        earn: "1 mark: dot product on top. 1 mark: both lengths below, range −1 to 1.",
      },
      {
        part: "Why it reflects meaning",
        marks: 3,
        text: `The ${dfn("distributional hypothesis")} says a word is known by the company it keeps, so training places words with shared contexts in similar directions. Cosine compares direction and ignores length, and length mostly tracks how frequent a word is. A cosine near 1 means the same direction (similar meaning), near 0 unrelated, near −1 opposite.`,
        earn: "1 mark: distributional hypothesis. 1 mark: cosine measures the angle and ignores length. 1 mark: meaning of 1, 0 and −1.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `cat = ${fmtVec(cat, 1)}, dog = ${fmtVec(dog, 1)}, car = ${fmtVec(car, 1)}. cat·dog = ${fmt(dot(cat, dog), 2)}, |cat| = ${fmt(norm(cat), 4)}, |dog| = ${fmt(norm(dog), 4)}, so cos(cat, dog) = ${fmt(cosine(cat, dog), 4)}. cos(cat, car) = ${fmt(cosine(cat, car), 4)}: cat is far closer to dog than to car.`,
        earn: "1 mark: dot product and lengths. 1 mark: both cosines, within ±0.001.",
      },
      { part: "Conclusion", marks: 1, text: "Embeddings turn words into dense vectors, and cosine similarity turns 'similar meaning' into a number by comparing directions.", earn: "1 mark: one sentence linking vectors, direction and meaning." },
    ],
    mistakes: [
      "Defining an embedding as 'a number for a word' with no mention of a dense vector or of context.",
      "Writing the cosine formula without the lengths in the denominator (that is only the dot product).",
      "Saying cosine measures distance. It measures the angle; a bigger cosine means closer.",
      "Claiming cosine uses vector length. Stretching a vector leaves its cosine unchanged.",
      "Skipping the distributional hypothesis, so the 'why' mark is lost.",
      "Giving cosines to 2 decimals only and landing outside ±0.001 of the key.",
    ],
  };
}

/** Variant theory question: explain Word2Vec skip-gram with negative sampling. 2 / 2 / 3 / 2 / 1. */
export function sgnsAnswer() {
  const { e, up, un, lr } = SGNS_HAND;
  const r = sgnsUpdate(e, up, [un], lr);
  const p = unigramProbs([8, 1, 1]);
  const raw = unigramProbs([8, 1, 1], 1);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `${dfn("skip-gram")} trains a word's vector e to predict the words around it. With ${dfn("negative sampling")}, each real (word, context) pair is a positive example and k random words are negatives, so the model learns a yes or no answer instead of a softmax over the whole vocabulary. Two tables are learned, E for centre words and U for context words; E is kept.`,
        earn: "1 mark: predict context words from the centre word. 1 mark: positives plus k sampled negatives, two tables E and U.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`J=-\ln\sigma(\emb{u_c}\cdot\emb{e})-\sum_{j=1}^{k}\ln\sigma(-\emb{u_{n_j}}\cdot\emb{e}),\qquad P_n(w)\propto U(w)^{3/4}`,
        inWords: "make the true context word score high and each of k random words score low; random words are drawn by frequency raised to the power 0.75.",
        earn: "1 mark: the loss with a positive and k negative terms. 1 mark: sigmoid of the dot product and the 3/4 power.",
      },
      {
        part: "Why it works",
        marks: 3,
        text: `A full ${dfn("softmax")} sums over all V words for every pair, which costs V·d work. Negative sampling needs only k + 1 sigmoids, so (k + 1)·d. Pulling e toward true context vectors and away from random ones puts words that share contexts in similar places (${dfn("distributional hypothesis")}). The 3/4 power lifts rare words and tames very frequent ones.`,
        earn: "1 mark: full softmax is too costly. 1 mark: (k+1) sigmoids and the pull-and-push idea. 1 mark: the 3/4 power.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `d = 2, e = ${fmtVec(e, 1)}, u⁺ = ${fmtVec(up, 1)}, one negative ${fmtVec(un, 1)}. Scores ${fmtVec(r.scores, 2)}, probabilities ${fmtVec(r.probs, 4)}, loss ${fmt(r.loss, 4)}. With learning rate ${lr}, e moves to ${fmtVec(r.e, 4)}. Counts 8, 1, 1 give sampling probabilities ${fmtVec(p, 4)} (raw counts would give ${fmtVec(raw, 1)}).`,
        earn: "1 mark: scores, probabilities and loss. 1 mark: updated e or the sampling probabilities.",
      },
      { part: "Conclusion", marks: 1, text: "Skip-gram with negative sampling learns dense vectors cheaply: pull true neighbours together, push random words apart.", earn: "1 mark: a one-line summary naming the cheap training and the result." },
    ],
    mistakes: [
      "Forgetting that there are two tables, E and U, and which one is kept.",
      "Writing the full softmax as if it were negative sampling.",
      "Sampling negatives uniformly or by raw counts; the slides' sampler uses the 3/4 power (standard form, not on the slides).",
      "Giving negatives the label 1. Negatives are label 0.",
      "Mixing up skip-gram (centre predicts context) and CBOW (context predicts centre).",
    ],
  };
}
