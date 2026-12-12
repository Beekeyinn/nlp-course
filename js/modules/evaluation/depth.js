// Python bridge (NumPy first, PyTorch variant) and research depth (limits of n-gram metrics, cost, toy-scale caveats).
import { h } from "../../ui/dom.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));
const list = (items) => h("ul", { class: "plain" }, ...items.map((html) => h("li", { html })));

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
  const a = collapsible(body, "What n-gram metrics miss");
  a.append(
    list([
      "BLEU and ROUGE count surface words. A correct paraphrase with different words scores low, and a fluent sentence with the wrong meaning can score high. Not covered in slides.",
      "Learned metrics such as BERTScore (embedding similarity of tokens) and COMET (a model trained on human ratings) correlate better with human judgement, at the cost of needing a model.",
      "BLEU is not differentiable, so it is not used as a training loss directly. It appears in reinforcement-learning and minimum-risk training, where the metric is a reward.",
    ]),
  );
  const b = collapsible(body, "Corpus-level BLEU, tokenisation and cost");
  b.append(
    list([
      "Published BLEU is computed over a whole corpus: clipped counts and candidate counts are summed over all sentences before dividing, and c and r are summed too. Sentence-level BLEU, as taught here, is noisy.",
      "The score depends on tokenisation and casing. Tools such as sacreBLEU fix these so scores can be compared across papers. This module lowercases and drops punctuation.",
      "Counting n-grams is linear in the text length. The LCS table in ROUGE-L is m by n cells, so its time and memory grow with the product of the two lengths, which is why long documents use approximations.",
    ]),
  );
  const c = collapsible(body, "Perplexity in context");
  c.append(
    list([
      "Perplexity needs no reference, only a model that assigns probabilities, so it compares language models on the same text and tokenisation. It cannot compare models with different vocabularies. See the TF-IDF, n-grams, perplexity module.",
      "A low perplexity does not guarantee good generations: it measures how well the model predicts held-out text, not whether its samples are useful.",
    ]),
  );
  const d = collapsible(body, "Toy-scale caveats");
  d.append(
    list([
      "Every example here has 4 to 8 words and one or two references. Real systems are judged on thousands of sentences with several references each.",
      "With so few words, one missing n-gram moves BLEU a lot. Smoothing is shown as an option and is not in the slides.",
      "The default confusion matrix is tiny and unbalanced. Micro and macro averages differ clearly here, but with balanced classes they are close.",
      "ROUGE here is sentence-level with one reference. Summary-level ROUGE-L and multi-reference ROUGE exist and are not shown.",
    ]),
  );
}
