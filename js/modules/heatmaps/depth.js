// Python bridge (NumPy first, PyTorch variant) and research depth (how big a map can get, better attribution, toy caveats).
import { attentionCost } from "../../core/attention.js";
import { dfn, h, store } from "../../ui/dom.js";
import { rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));
const human = (b) => (b >= 2 ** 30 ? `${(b / 2 ** 30).toFixed(2)} GiB` : b >= 2 ** 20 ? `${(b / 2 ** 20).toFixed(2)} MiB` : `${(b / 2 ** 10).toFixed(2)} KiB`);
const SCREEN = 1000 * 1000; // pixels in a generous 1000 by 1000 plot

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
  const st = store({ e: 10 });
  const fig = env.visual(body, "heatmap-size", {
    title: "How big can an attention map get?",
    caption: `One ${dfn("attention map")} has n × n cells per head. Toy-scale formula: one head, 16-bit numbers, no batch. When cells outnumber the pixels of a plot, one pixel must stand for many cells.`,
  });
  const nF = rangeField("Sequence length n = 2^e", { min: 4, max: 17, step: 1, value: 10, show: (e) => String(2 ** e) }, (e) => st.set({ e }));
  const dl = h("dl", { class: "st-values" });
  fig.append(nF.el, dl);
  function render({ e }) {
    const n = 2 ** e;
    const cells = n * n;
    const c = attentionCost(n, { dModel: 64, heads: 1, layers: 1 });
    renderValues(dl, { n: String(n), "cells in one map": String(cells), "cells per pixel on a 1000 × 1000 plot": cells / SCREEN, "memory for one head (16-bit)": human(c.scoreMatrixBytes) }, ["cells per pixel on a 1000 × 1000 plot"]);
  }
  st.on(render);
  render(st.get());

  const a = collapsible(body, "Ordering rows and columns");
  a.append(h("p", { html: "A heatmap of an unordered matrix can hide structure. Reordering rows and columns so similar ones sit together (clustering, or seriation) turns scattered cells into visible blocks. The data is unchanged; only the picture is. Not covered in slides." }));
  const b = collapsible(body, "Beyond raw attention: attribution");
  b.append(
    h("p", { html: "Raw attention weights are not a measured effect. Attribution methods ask the model directly: remove or perturb a token and see how the output moves, or follow gradients back to the input (for example integrated gradients). Attention rollout multiplies maps across layers to follow information that mixes. Each has its own caveats. Not covered in slides." }),
  );
  const c = collapsible(body, "Toy-scale caveats");
  c.append(
    h("ul", { class: "plain" }, ...[
      "The same-output demo uses 4 tokens with 2 numbers each. A real model has many more keys than value dimensions, so the family of equivalent maps is far larger.",
      "The toy embeddings are fixed, not trained. Real attention maps come from learned projections and many heads.",
      "The colour-blind view is an approximate matrix filter, not a medical simulation. Check important figures with a proper tool.",
      "The size formula covers one head and one layer. Real models store many.",
    ].map((t) => h("li", {}, t))),
  );
}
