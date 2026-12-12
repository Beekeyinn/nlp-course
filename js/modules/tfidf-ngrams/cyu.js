// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { idf, termFrequency } from "../../core/tfidf.js";
import { fmt } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";

export function buildCyu(body, env) {
  const { choice, checker } = env.ctx.sections;
  choice(body, {
    q: `<strong>1. Concept.</strong> Why does a word that appears in every document get a ${dfn("tf-idf", "TF-IDF")} of 0?`,
    options: [
      { text: "Its term frequency is 0 in every document." },
      { text: `Its ${dfn("inverse document frequency", "IDF")} is log(N / N) = log 1 = 0, and anything times 0 is 0, however often the word occurs.`, ok: true },
      { text: "The formula skips words longer than three letters." },
    ],
    why: "N / DF = 1 when DF = N, and the log of 1 is 0. The word cannot tell documents apart, so it gets no weight.",
  });

  const [N, DF, count, words] = [4, 1, 2, 10];
  const tf = () => termFrequency([[count, words - count]])[0][0];
  const w = () => tf() * idf([DF], N)[0];
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> There are N = ${N} documents. The word "cat" is in ${DF} of them, and occurs ${count} times in a document of ${words} words. Compute TF, IDF (base 10) and TF-IDF.` }));
  body.append(num);
  checker(num, {
    label: "TF, IDF, TF-IDF (3 numbers)",
    expected: () => [tf(), idf([DF], N)[0], w()],
    steps: [
      { text: `TF = count / words = ${count} / ${words} = ${fmt(tf(), 4)}.` },
      { text: `IDF = log10(N / DF) = log10(${N} / ${DF}) = ${fmt(idf([DF], N)[0], 4)}.` },
      { text: "Multiply the two.", tex: T`\htmlClass{c-cat-1}{${fmt(tf(), 4)}\times${fmt(idf([DF], N)[0], 4)}=${fmt(w(), 4)}}` },
    ],
  });

  choice(body, {
    q: `<strong>3. What breaks if…</strong> you test a bigram model on a sentence with one pair it never saw, and use no ${dfn("laplace smoothing", "smoothing")}?`,
    options: [
      { text: "Nothing: unseen pairs are simply ignored." },
      { text: `That pair has probability 0, so the whole sentence has probability 0 and the ${dfn("perplexity")} is infinite. The model cannot be compared with any other.`, ok: true },
      { text: "The perplexity becomes 0, the best possible score." },
    ],
    why: "A product with a zero factor is 0, and perplexity is that product raised to -1/N, so it blows up to infinity. Smoothing keeps every factor above 0.",
  });
}
