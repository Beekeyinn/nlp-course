// Python bridge (collapsed) and research depth (collapsed): merge-curve plot, tokenizer fairness, model history, toy caveats.
import { fmt } from "../../ui/format.js";
import { dfn, h } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { ratio } from "../../core/preprocessing.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));
const int = (x) => fmt(x, 0);

const NLTK = `import nltk
from nltk.stem import PorterStemmer, WordNetLemmatizer

# Needs nltk and its data downloads; not run by this site's tests, and the printed outputs are not verified here.
words = ["running", "flying", "happily", "studies", "better"]
print([PorterStemmer().stem(w) for w in words])
print([WordNetLemmatizer().lemmatize(w, pos="v") for w in words])
`;

export function buildPython(body, env) {
  const { collapsible } = env.ctx.sections;
  body.append(h("p", {}, "Each snippet prints one JSON line. The line below it is what this page computes from the same inputs; they match."));
  bridges.forEach((b) => {
    body.append(h("h3", {}, b.title), h("pre", { tabindex: "0" }, h("code", {}, b.numpy)));
    const t = collapsible(body, "PyTorch or library version");
    t.append(h("pre", { tabindex: "0" }, h("code", {}, b.torch)));
    body.append(h("p", { class: "bridge-out" }, "This page: ", h("code", { "data-output": "" }, short(b.expect()))));
  });
  const n = collapsible(body, "Compare with NLTK (not run here)");
  n.append(
    h("p", { html: "The stemmer and lemmatizer on this page are small teaching subsets. This snippet runs the real NLTK ones on your machine. Its outputs may differ from the subset for some words, so check before quoting them in an exam." }),
    h("pre", { tabindex: "0" }, h("code", {}, NLTK)),
  );
}

export function buildResearch(body, env, bpe) {
  const { collapsible } = env.ctx.sections;
  const fig = env.visual(body, "merge-curve", {
    title: "How much shorter does merging make the corpus?",
    caption: `Each ${dfn("merge")} replaces a frequent pair by one symbol, so the corpus gets shorter while the ${dfn("vocabulary")} grows by one. Toy corpus and toy scale: real tokenizers use millions of words and tens of thousands of merges. Change the corpus or merge count in the BPE lab.`,
  });
  const plotEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(h("div", { class: "lab-grid" }, dl, plotEl));
  let plot = null;
  function render() {
    const v = bpe.view();
    const sizes = [v.symbolsBefore, ...v.full.trace.map((t) => t.words.reduce((a, w) => a + w.count * w.symbols.length, 0))];
    const series = [{ name: "corpus length in symbols", points: sizes.map((y, k) => [k, y]), colorVar: "--ink" }];
    const marks = [{ x: v.k, y: sizes[v.k], label: `${v.k} merges`, colorVar: "--ink" }];
    const opts = { xDomain: [0, Math.max(v.total, 1)], yDomain: [0, Math.max(v.symbolsBefore, 1) * 1.1], xLabel: "merges", yLabel: "symbols in the corpus", title: "Corpus length against number of merges", marks };
    if (plot) plot.update(series, opts);
    else plot = env.ctx.plots.linePlot(plotEl, series, opts);
    renderValues(dl, {
      "symbols with no merges": int(v.symbolsBefore),
      [`symbols after ${v.k} merges`]: int(sizes[v.k]),
      "symbols after every possible merge": int(sizes[v.total]),
      "saving at the merges in use": `${fmt(100 * (1 - ratio(sizes[v.k], v.symbolsBefore)), 1)} %`,
      "vocabulary size at the merges in use": int(v.vocabSize),
    }, ["symbols with no merges"]);
  }
  const off = bpe.st.on(render);
  env.track(off);
  render();

  const a = collapsible(body, "Other subword methods");
  a.append(h("p", { html: `BPE is one of several. <strong>WordPiece</strong> picks merges by likelihood gain, not raw frequency. <strong>Unigram</strong> starts with a large vocabulary and prunes it. <strong>SentencePiece</strong> is a toolkit that works on raw text with no pre-split into words, which suits scripts such as Nepali. Not covered in slides.` }));
  const b = collapsible(body, "Tokenizer fairness across languages");
  b.append(h("p", { html: `A tokenizer trained mostly on English cuts other scripts into more pieces. More tokens for the same meaning means a shorter effective context, slower generation and a higher cost per sentence. Studies of this effect exist (for example Petrov and colleagues, 2023, and Ahia and colleagues, 2023); these two references are recalled from memory, so check them before citing. The toy tokenizer in the Nepali lab shows the mechanism, not real numbers. Not covered in slides.` }));
  const c = collapsible(body, "From HMM taggers to neural taggers");
  c.append(h("p", { html: `Taggers moved from the ${dfn("hmm", "HMM")} (generative, one word and one previous tag) to conditional random fields (discriminative, free to use many features), then to recurrent networks and ${dfn("transformer")} encoders that read the whole sentence. The ${dfn("viterbi algorithm", "Viterbi")} step survives in CRF and some neural decoders. Not covered in slides.` }));
  const d = collapsible(body, "Toy-scale caveats");
  d.append(
    h("ul", { class: "plain" }, ...[
      "The BPE labs train on a few words. Real merge lists are learned from huge corpora and are not interpretable like these.",
      "The Nepali comparison uses six short sentences per language. It shows why the counts differ, not how any real tokenizer behaves.",
      "The stemmer is a subset of the Porter rules and the lemmatizer has a tiny dictionary. Real tools cover far more words and can differ.",
      "The rule-based tagger is a lexicon and a few suffix rules. It is not the HMM, and it is wrong on many sentences.",
      "The HMM has 3 tags and 4 words. Real tag sets have 40 or more tags, and unseen words need smoothing.",
      "Grapheme clusters come from the browser's Intl.Segmenter when it exists, otherwise from a pure rule set. The two can disagree on rare scripts and new emoji.",
    ].map((t) => h("li", {}, t))),
  );
}
