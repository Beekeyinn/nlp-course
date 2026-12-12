// Python bridge (NumPy first, PyTorch variant) and research depth (cost of the softmax, why 0.75, PMI, contextual models).
import { sgnsCost, unigramProbs } from "../../core/embeddings.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { controls, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));

export function buildPython(body, env) {
  const { collapsible } = env.ctx.sections;
  body.append(h("p", {}, "Each snippet prints one JSON line. The line below it is what this page computes from the same inputs; they match. The last snippet reproduces the page's seeded training run in plain Python."));
  bridges.forEach((b) => {
    body.append(h("h3", {}, b.title), h("pre", { tabindex: "0" }, h("code", {}, b.numpy)));
    const t = collapsible(body, "PyTorch version");
    t.append(h("pre", { tabindex: "0" }, h("code", {}, b.torch)));
    body.append(h("p", { class: "bridge-out" }, "This page: ", h("code", { "data-output": "" }, short(b.expect()))));
  });
}

export function buildResearch(body, env) {
  const { collapsible } = env.ctx.sections;
  const st = store({ e: 4, d: 300, k: 5 });
  const fig = env.visual(body, "sgns-cost", {
    title: "Why negative sampling: the cost of one training pair",
    caption: `A full ${dfn("softmax")} scores every word of the vocabulary for every pair. Negative sampling scores only k + 1 words. Multiplications per pair, ignoring the update step; toy formula, no batching.`,
  });
  const v = rangeField("Vocabulary size V = 10^e", { min: 3, max: 7, step: 1, value: 4, show: (e) => fmt(10 ** e, 0) }, (e) => st.set({ e }));
  const d = selectField("Embedding size d", [[50, "50"], [100, "100"], [300, "300"]], 300, (x) => st.set({ d: Number(x) }));
  const k = rangeField("Negatives k", { min: 1, max: 20, step: 1, value: 5 }, (x) => st.set({ k: x }));
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(v.el, d.el, k.el), dl);
  function render({ e, d: dim, k: kk }) {
    const V = 10 ** e;
    const c = sgnsCost(V, dim, kk);
    renderValues(dl, { "full softmax, multiplications": fmt(c.fullSoftmax, 0), "negative sampling, multiplications": fmt(c.sgns, 0), "saving": `${fmt(c.fullSoftmax / c.sgns, 1)} times fewer` }, ["saving"]);
  }
  st.on(render);
  render(st.get());

  const a = collapsible(body, "Why the 0.75 power");
  const counts = [1000, 100, 10, 1];
  a.append(
    h("p", { html: `Raw frequencies would pick "the" almost every time. The power 0.75 flattens the distribution a little. For counts ${counts.join(", ")} the raw shares are ${fmtVec(unigramProbs(counts, 1), 4)} and the 0.75 shares are ${fmtVec(unigramProbs(counts), 4)}. It was found by trying values; it has no derivation. Not covered in slides.` }),
  );
  const b = collapsible(body, "What SGNS is secretly doing");
  b.append(
    h("p", { html: "Levy and Goldberg (2014) showed that skip-gram with negative sampling implicitly factorises a matrix of shifted pointwise mutual information between words and contexts. That links it to GloVe, which factorises log counts explicitly. Not covered in slides." }),
  );
  const c = collapsible(body, "From static to contextual vectors");
  c.append(
    h("p", { html: "A static vector is the average of all uses of a word. ELMo, BERT and GPT instead compute a new vector for each occurrence from its sentence, so bank by a river and bank with a loan differ. This is the remedy the compositionality slides point to; it is the topic of the attention module and of foundation models. Not covered in slides in detail." }),
  );
  const t = collapsible(body, "Toy-scale caveats");
  t.append(
    h("ul", { class: "plain" }, ...[
      "The training lab uses 13 words, 2 numbers per word and plain SGD with one pair at a time. Real runs use hundreds of millions of words, 100 to 300 numbers, subsampling of frequent words and a decaying learning rate.",
      "In 2D a cluster can be torn apart by the squeeze: words that are close in 300 dimensions may be far in the plane. Treat the picture as a cartoon of the mechanism.",
      "The hand-made vectors (Gender, Age, Royalty) and the six idiom features are invented. Real dimensions have no names.",
      "FastText vectors in the lab are random stand-ins for n-gram vectors, so only shared n-grams create similarity. Real n-gram vectors are trained.",
      "The 0.75 power and the SGNS loss are standard forms, not from the slides.",
    ].map((x) => h("li", {}, x))),
  );
}
