// Python bridge (NumPy first, PyTorch variant) and research depth (n-gram explosion, BM25, better smoothing, toy-scale caveats).
import { possibleNgrams } from "../../core/ngram.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));
const big = (x) => (x >= 1e9 ? x.toExponential(2) : x.toLocaleString("en-US"));

export function buildPython(body, env) {
  const { collapsible } = env.ctx.sections;
  body.append(h("p", {}, "Each snippet prints one JSON line. The line below it is what this page computes from the same inputs; they match."));
  bridges.forEach((b) => {
    body.append(h("h3", {}, b.title), h("pre", { tabindex: "0" }, h("code", {}, b.numpy)));
    const t = collapsible(body, "PyTorch version");
    t.append(h("pre", { tabindex: "0" }, h("code", {}, b.torch)));
    body.append(h("p", { class: "bridge-out" }, "This page: ", h("code", { "data-output": "" }, short(b.expect()))));
  });
}

export function buildResearch(body, env) {
  const { collapsible } = env.ctx.sections;
  const st = store({ e: 13, n: 2 });
  const fig = env.visual(body, "ngram-growth", {
    title: "Why long n-grams are almost always unseen",
    caption: `A vocabulary of V words can form V^n ${dfn("n-gram", "n-grams")}. A corpus has far fewer tokens than that, so most are never seen: the ${dfn("data sparsity")} problem. Toy-scale formula: it ignores that real language uses only a small part of the space.`,
  });
  const eF = rangeField("Vocabulary size V = 2^e", { min: 4, max: 17, step: 1, value: 13, show: (e) => String(2 ** e) }, (e) => st.set({ e }));
  const nF = rangeField("n (1 = unigram, 2 = bigram, ...)", { min: 1, max: 5, step: 1, value: 2 }, (n) => st.set({ n }));
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(eF.el, nF.el), dl);
  function render({ e, n }) {
    const V = 2 ** e;
    renderValues(
      dl,
      { V: String(V), n: String(n), "possible n-grams, V^n": big(possibleNgrams(V, n)), "tokens needed to see each once": big(possibleNgrams(V, n)) },
      ["possible n-grams, V^n"],
    );
  }
  st.on(render);
  render(st.get());

  collapsible(body, "BM25: TF-IDF with a ceiling on repeats").append(
    h("p", { html: "TF-IDF lets a word's weight grow in proportion to its count. <dfn data-term=\"bm25\">BM25</dfn>, the ranking formula behind many search engines, saturates: the tenth occurrence adds much less than the second, and long documents are penalised. Not covered in slides." }),
  );
  collapsible(body, "Better smoothing: interpolation, backoff, Kneser-Ney").append(
    h("p", { html: "Add-k moves the same amount of probability to every unseen word, which is crude. <dfn data-term=\"interpolation\">Interpolation</dfn> mixes bigram and unigram probabilities with weights. <dfn data-term=\"backoff\">Backoff</dfn> falls back to the unigram when the bigram is missing. <dfn data-term=\"kneser-ney\">Kneser-Ney</dfn> backs off using how many different words a word follows. The slides only name these. Good-Turing is covered in <code>N_gram.docx</code>." }),
  );
  collapsible(body, "Perplexity beyond n-grams").append(
    h("p", { html: "Neural language models are scored the same way: perplexity is e raised to the average cross-entropy loss. It depends on the tokeniser and the test set, so only compare models on identical text and vocabulary. A lower perplexity does not always mean better answers to a user. Not covered in slides." }),
  );
  collapsible(body, "Toy-scale caveats").append(
    h("ul", { class: "plain" }, ...[
      "The corpora here have 2 to 8 short sentences. Real corpora have millions of documents and billions of tokens.",
      "Perplexity on three or four words is very noisy; real evaluations average over thousands of sentences.",
      "Words that never appear in training are not in V here. Real systems map them to an unknown token first.",
      "The tokenizer lowercases and splits on anything that is not a letter or digit. Real tokenizers handle punctuation, numbers and subwords.",
    ].map((t) => h("li", {}, t))),
  );
}
