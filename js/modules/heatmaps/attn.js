// Attention map from attention.js, then the "attention is not explanation" demo: two different maps, one output.
import { matmul, rowSums } from "../../core/attention.js";
import { alternativeWeights, argmaxRows, maxAbsDiff, selfAttentionMap, weightDistance } from "../../core/heatmaps.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, matrixEditor, rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { mapSlot } from "./legend.js";

export const TOKENS = ["A", "B", "C", "D"];
// Token D is the midpoint of A and B, so "half on A, half on B" and "all on D" give the same blend.
export const ATTN_X = [[1, 0], [0, 1], [1, 1], [0.5, 0.5]];

const mapOpts = (caption) => ({ rowLabels: TOKENS, colLabels: TOKENS, colorVar: "--c-attn", domain: [0, 1], decimals: 2, caption });
const names = (idx) => idx.map((j) => TOKENS[j]).join(" ");

function buildMap(body, env, st) {
  const { ctx } = env;
  const fig = env.visual(body, "attention-map", {
    title: "An attention map",
    caption: `Each row is one ${dfn("query")} word, each column a ${dfn("key")} word. A cell is how much the row word looks at the column word, from ${dfn("softmax")}, so every row adds up to 1. Here Q = K = V = the embeddings you type (${dfn("self-attention")}).`,
  });
  const ed = matrixEditor("Embeddings (4 tokens, 2 numbers each)", st.get().X, { cls: "c-emb", name: "Embedding", rowLabels: TOKENS, min: -100, max: 100, onChange: (X) => st.set({ X }) });
  const tau = rangeField("Temperature τ", { min: 0.25, max: 4, step: 0.05, value: 1, show: (v) => v.toFixed(2) }, (v) => st.set({ tau: v }));
  const slot = mapSlot(ctx, env);
  const dl = h("dl", { class: "st-values" });
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, ed, controls(tau.el)), slot.el), dl);
  slot.leg.update({ domain: [0, 1], colorVar: "--c-attn", decimals: 2 });
  let map = null;
  function render() {
    const { X, tau: t } = st.get();
    const r = selfAttentionMap(X, { temperature: t });
    if (!map) map = ctx.plots.heatmap(slot.mapEl, r.weights, mapOpts("Self-attention weights, row = query token, column = key token"));
    else map.update(r.weights);
    renderValues(dl, { "row sums": rowSums(r.weights), "each token looks hardest at": names(argmaxRows(r.weights)), "output rows (A · V)": r.output }, ["row sums"]);
  }
  st.on(render);
  render();
  env.track(() => map?.destroy());
}

function buildExplain(body, env, st) {
  const { ctx } = env;
  const fig = env.visual(body, "attention-explanation", {
    title: "Attention is not explanation",
    caption: `Move the slider. Map B differs from map A, yet the ${dfn("output")} is identical, because the weights can be shifted along a direction that leaves A·V unchanged. A map shows where the weight went, not why the model decided.`,
  });
  const f = rangeField("How far to move the weights", { min: 0, max: 1, step: 0.05, value: 1, show: (v) => `${Math.round(v * 100)}%` }, (v) => st.set({ f: v }));
  const aSlot = mapSlot(ctx, env);
  const bSlot = mapSlot(ctx, env);
  aSlot.leg.update({ domain: [0, 1], colorVar: "--c-attn", decimals: 2 });
  bSlot.leg.update({ domain: [0, 1], colorVar: "--c-attn", decimals: 2 });
  const dl = h("dl", { class: "st-values" });
  const caveats = h(
    "ul",
    { class: "plain caveats" },
    ...[
      "Attention weights are one input to a mixture; later layers and the value vectors change what they mean.",
      "Different maps can give the same prediction, as above, so a map alone cannot prove a reason.",
      "Many heads and layers exist; one head's map is a small slice of the computation.",
      "Tokens are often sub-words, and information mixes across layers, so a bright cell may not mean that word mattered.",
      "Use gradient or perturbation tests to check whether a token really changes the output.",
    ].map((t) => h("li", {}, t)),
  );
  fig.append(controls(f.el), h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "Map A: the model's own weights"), aSlot.el), h("div", {}, h("p", { class: "mini-h" }, "Map B: moved, same output"), bSlot.el)), dl, h("p", { class: "mini-h" }, "Why a map is evidence, not explanation"), caveats);
  let a = null;
  let b = null;
  function render() {
    const { X, tau, f: move } = st.get();
    const A = selfAttentionMap(X, { temperature: tau });
    const B = alternativeWeights(A.weights, X, move);
    const zB = matmul(B.weights, X);
    if (!a) {
      a = ctx.plots.heatmap(aSlot.mapEl, A.weights, mapOpts("Map A: original attention weights"));
      b = ctx.plots.heatmap(bSlot.mapEl, B.weights, mapOpts("Map B: shifted attention weights with the same output"));
    } else {
      a.update(A.weights);
      b.update(B.weights);
    }
    renderValues(
      dl,
      {
        "largest output difference |Z_A − Z_B|": maxAbsDiff(A.output, zB),
        "average change in the weights (0 to 1)": weightDistance(A.weights, B.weights),
        "A looks hardest at": names(argmaxRows(A.weights)),
        "B looks hardest at": names(argmaxRows(B.weights)),
        "row sums of B": rowSums(B.weights),
      },
      ["largest output difference |Z_A − Z_B|"],
    );
  }
  st.on(render);
  render();
  env.track(() => {
    a?.destroy();
    b?.destroy();
  });
}

export function buildAttn(body, env) {
  const st = store({ X: ATTN_X.map((r) => r.slice()), tau: 1, f: 1 });
  buildMap(body, env, st);
  buildExplain(body, env, st);
}
