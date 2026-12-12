// Perplexity cross-reference. The maths lives in the TF-IDF, n-grams, perplexity module (js/core/ngram.js); not re-implemented here.
import { crossEntropy, perplexity } from "../../core/ngram.js";
import { dfn, h, store } from "../../ui/dom.js";
import { textField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

// P = 0 gives ∞: spell it out instead of a bare symbol.
const inf = (x) => (x === Infinity ? "∞ (P = 0)" : x);
// Probabilities typed as a list: split on whitespace and commas. Capped, so the readout stays bounded.
const wordsOf = (s) => String(s).split(/[\s,]+/).filter(Boolean);

const START = "0.2, 0.1, 0.4, 0.25";

/** Per-word probabilities in, perplexity out, using ngram.js. */
export function buildPerplexity(body, env) {
  const st = store({ text: START });
  const fig = env.visual(body, "perplexity-xref", {
    title: "Perplexity: the metric that needs no reference",
    caption: `BLEU and ROUGE compare with a reference. ${dfn("perplexity")} scores a language model on held-out text by the probability it gave each word. The full treatment, with real bigram models, is in <a href="#/tfidf-ngrams">TF-IDF, n-grams, perplexity</a>.`,
  });
  const field = textField("Probability the model gave each word", START, (text) => st.set({ text }), { wide: true, maxLength: 200 });
  // data-allow-na: a word with P = 0 legitimately gives cross-entropy ∞ and perplexity ∞ (worded in the value).
  const dl = h("dl", { class: "st-values", "data-allow-na": "" });
  fig.append(field.el, dl);

  function render({ text }) {
    const probs = wordsOf(text).map(Number);
    const ok = probs.length > 0 && probs.every((p) => Number.isFinite(p) && p >= 0 && p <= 1);
    if (!ok) return renderValues(dl, { problem: "Enter probabilities between 0 and 1, separated by commas." });
    renderValues(dl, {
      "words scored N": String(probs.length),
      "cross-entropy in bits per word": inf(crossEntropy(probs, 2)),
      "perplexity = 2^(cross-entropy)": inf(perplexity(probs)),
    }, ["perplexity = 2^(cross-entropy)"]);
  }
  env.track(st.on(render));
  render(st.get());
}
