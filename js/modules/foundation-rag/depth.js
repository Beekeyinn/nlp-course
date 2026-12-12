// Python bridge (NumPy first, PyTorch variant) and research depth (index memory, ANN families, long context vs RAG, caveats).
import { indexMemory } from "../../core/rag.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { bridges } from "./content.js";
import { int } from "./kit.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));
const human = (b) => (b >= 2 ** 30 ? `${(b / 2 ** 30).toFixed(2)} GiB` : b >= 2 ** 20 ? `${(b / 2 ** 20).toFixed(2)} MiB` : `${(b / 2 ** 10).toFixed(2)} KiB`);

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
  const st = store({ n: 1e7, dim: 768, pq: 64 });
  const fig = env.visual(body, "index-memory", {
    title: "Why large indexes are compressed",
    caption: `A flat index stores every vector in 32-bit floats. ${dfn("product quantisation")} replaces each vector with a few bytes. Toy formulas: no graph links, no metadata.`,
  });
  const nF = selectField("Vectors stored", [[1e6, "1 million"], [1e7, "10 million"], [1e8, "100 million"]], 1e7, (v) => st.set({ n: Number(v) }));
  const dF = selectField("Dimension", [[384, "384"], [768, "768"], [1536, "1536"]], 768, (v) => st.set({ dim: Number(v) }));
  const pF = selectField("Bytes per compressed vector", [[16, "16"], [32, "32"], [64, "64"]], 64, (v) => st.set({ pq: Number(v) }));
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(nF.el, dF.el, pF.el), dl);
  function render({ n, dim, pq }) {
    const m = indexMemory({ n, dim, pqBytes: pq });
    renderValues(dl, { "flat index (float32)": human(m.flat), "compressed index": human(m.pq), "compression ratio": m.ratio, "vectors": int(n) }, ["compression ratio"]);
  }
  env.track(st.on(render));
  render(st.get());

  const a = collapsible(body, "Approximate nearest-neighbour families");
  a.append(
    h("p", { html: `${dfn("exact search")} costs O(N·d) per query. <strong>IVF</strong> groups vectors into cells and scans a few (the toy in the lab). <strong>HNSW</strong> keeps a layered graph of neighbours and walks it greedily towards the query. <strong>Product quantisation</strong> shrinks each vector so more fit in memory. Real systems combine them. Not covered in slides: HNSW and quantisation details.` }),
  );
  const b = collapsible(body, "Long context versus RAG");
  b.append(
    h("p", { html: "A long context window can hold many pages, but every extra token costs compute and the model can lose facts buried in the middle. RAG keeps the prompt short and fresh, adds citations and works on collections far larger than any window. Many systems use both. Not covered in slides." }),
  );
  const c = collapsible(body, "Other encoder models and hybrid search");
  c.append(
    h("p", { html: `RoBERTa trains BERT longer with dynamic masking and no next-sentence task; mBERT and XLM-R pretrain one encoder on many languages. ${dfn("hybrid search")} mixes keyword scores (exact codes and names) with vector scores. A ${dfn("vector database")} stores the index and filters by metadata. Not covered in slides: RoBERTa, mBERT and XLM-R.` }),
  );
  const d = collapsible(body, "Toy-scale caveats");
  d.append(
    h("ul", { class: "plain" }, ...[
      "TF-IDF vectors match words, not meaning: “appeal my grade” and “review request” share no words, so a real system uses neural embeddings.",
      "The grounded answer copies sentences. A real model writes new text, which can add claims the chunks do not support.",
      "The groundedness check is word overlap. A paraphrase with different words can look unsupported, and a wrong sentence made of correct words can look supported.",
      "The prompting lab is a hand-made distribution, not a measured model. Real few-shot effects depend on the model and the examples.",
      "The 2-D vector-search toy has 60 points. Real indexes hold millions of high-dimensional vectors where distances behave less intuitively.",
    ].map((t) => h("li", {}, t))),
  );
}
