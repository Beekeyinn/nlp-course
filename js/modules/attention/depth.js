// Python bridge (NumPy first, PyTorch variant) and research depth (O(n^2) score matrix, KV cache, FlashAttention).
import { attentionCost } from "../../core/attention.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));
const human = (b) => (b >= 2 ** 30 ? `${(b / 2 ** 30).toFixed(2)} GiB` : b >= 2 ** 20 ? `${(b / 2 ** 20).toFixed(2)} MiB` : `${(b / 2 ** 10).toFixed(2)} KiB`);
const flops = (f) => (f >= 1e12 ? `${(f / 1e12).toFixed(2)} TFLOP` : f >= 1e9 ? `${(f / 1e9).toFixed(2)} GFLOP` : `${(f / 1e6).toFixed(2)} MFLOP`);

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

const MODELS = {
  toy: { label: "Toy (d_model 512, 8 heads, 6 layers)", dModel: 512, heads: 8, layers: 6 },
  big: { label: "7B-class (d_model 4096, 32 heads, 32 layers)", dModel: 4096, heads: 32, layers: 32 },
};

export function buildResearch(body, env) {
  const { collapsible } = env.ctx.sections;
  const { visual } = env;
  const st = store({ e: 12, model: "big" });
  const fig = visual(body, "attention-cost", {
    title: "What attention costs at length n",
    caption: `Per layer the score table has n × n entries per head. A ${dfn("kv cache")} grows with n. Toy-scale formulas: no batch, no grouped-query attention.`,
  });
  const nF = rangeField("Sequence length n = 2^e", { min: 7, max: 17, step: 1, value: 12, show: (e) => String(2 ** e) }, (e) => st.set({ e }));
  const mF = selectField("Model size", Object.entries(MODELS).map(([k, m]) => [k, m.label]), "big", (model) => st.set({ model }));
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(nF.el, mF.el), dl);
  function render({ e, model }) {
    const n = 2 ** e;
    const m = MODELS[model];
    const c = attentionCost(n, { dModel: m.dModel, heads: m.heads, layers: m.layers });
    renderValues(
      dl,
      { n: String(n), "score tables, one layer (fp16)": human(c.scoreMatrixBytes), "attention FLOPs, one layer": flops(c.attnFlops), "KV cache, all layers (fp16)": human(c.kvCacheBytes) },
      ["score tables, one layer (fp16)"],
    );
  }
  st.on(render);
  render(st.get());

  const a = collapsible(body, "Quadratic memory and FlashAttention");
  a.append(
    h("p", { html: "The score table is n × n per head, so doubling the length quadruples it. At long lengths the cost is not the arithmetic but moving the table between slow GPU memory and fast on-chip memory." }),
    h("p", { html: "<dfn data-term=\"flashattention\">FlashAttention</dfn> computes the same result in tiles that fit in fast memory, updating the softmax as it goes, so the full table is never written out. The output is identical; only the memory traffic changes." }),
  );
  const b = collapsible(body, "Gradients, saturation and optimisation");
  b.append(
    h("p", { html: "When scores are large the softmax saturates and its gradient collapses, which is the loss-landscape reason for √d_k. Very sharp attention can also freeze early in training; learning-rate warm-up and normalisation before each sub-layer are common remedies. Not covered in slides." }),
  );
  const c = collapsible(body, "Toy-scale caveats");
  c.append(
    h("ul", { class: "plain" }, ...[
      "The toy sentence uses 4 features and fixed, untrained weights. Real models use 64 numbers per head and learn every matrix.",
      "Attention maps show where weight goes, not why the model decided something. Treat them as evidence, not explanation.",
      "The cost formulas ignore batch size, grouped-query attention and sparsity.",
    ].map((t) => h("li", {}, t))),
  );
}
