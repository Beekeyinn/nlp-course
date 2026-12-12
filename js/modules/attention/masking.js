// Masked (causal) attention, KV-cache view, cross-attention maps, and the three model families.
import { attention, causalMask, kvCache, rowSums, visibilityGrid, visiblePairs } from "../../core/attention.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { SRC_VOCAB, derive, toyEditor } from "./toy.js";

const FILL = { inf: -Infinity, ten: -10, zero: 0 };
// Tiny leaks (−10 fill) vanish at 4 dp, so show them in scientific notation.
const leak = (x) => (x === 0 ? "0" : x < 1e-3 ? x.toExponential(2) : String(+x.toFixed(4)));

function buildMask(body, env, toy) {
  const { ctx } = env;
  const st = store({ mode: "causal", fill: "inf", row: 1 });
  const fig = env.visual(body, "causal-mask", {
    title: "Mask before softmax",
    caption: `A ${dfn("causal mask")} gives blocked scores −∞, so e^(−∞) = 0 and the row ${dfn("renormalise", "renormalises")} over what is left. A ${dfn("mask")} of 0 blocks nothing.`,
  });
  const edit = h("div", { class: "ctl-row" });
  toyEditor(edit, toy, "src");
  const mode = selectField("Attention type", [["none", "Encoder: sees every word"], ["causal", "Decoder: sees only the past"]], "causal", (mode) => st.set({ mode }));
  const fill = selectField("Blocked score becomes", [["inf", "−∞ (correct)"], ["ten", "−10 (leaks)"], ["zero", "0 (no mask)"]], "inf", (v) => st.set({ fill: v }));
  const row = selectField("Show row", [[0, "1"], [1, "2"], [2, "3"]], 1, (v) => st.set({ row: Number(v) }));
  edit.append(mode.el, fill.el, row.el);
  const sEl = h("div", { class: "plot-slot" });
  const wEl = h("div", { class: "plot-slot" });
  // Blocked cells may legitimately read −∞ ("masked"), so the live-output check lets this readout show it.
  const dl = h("dl", { class: "st-values", "data-allow-na": "" });
  fig.append(edit, h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "Scores after scaling and masking (masked cells show −∞)"), sEl), h("div", {}, h("p", { class: "mini-h" }, "Weights after softmax"), wEl)), dl);

  let maps = null;
  function render() {
    const tokens = toy.get().src;
    const X = tokens.map((w) => SRC_VOCAB[w]);
    const { mode: m, fill: f, row: i } = st.get();
    const mask = m === "causal" ? causalMask(tokens.length, tokens.length, FILL[f]) : null;
    const free = attention(X, X, X);
    const got = attention(X, X, X, { mask });
    const so = { rowLabels: tokens, colLabels: tokens, colorVar: "--c-attn", decimals: 2, caption: "Scaled scores, blocked cells hatched" };
    const wo = { rowLabels: tokens, colLabels: tokens, colorVar: "--c-attn", domain: [0, 1], decimals: 2, caption: "Attention weights" };
    if (!maps) maps = { s: ctx.plots.heatmap(sEl, got.scaled, so), w: ctx.plots.heatmap(wEl, got.weights, wo) };
    else {
      maps.s.update(got.scaled, so);
      maps.w.update(got.weights, wo);
    }
    const future = free.weights[i].slice(i + 1).reduce((a, b) => a + b, 0);
    const blocked = (r, k) => (m === "causal" ? got.weights[r].slice(k + 1).reduce((a, b) => a + b, 0) : 0);
    const leaked = tokens.map((_, r) => blocked(r, r));
    renderValues(
      dl,
      {
        [`row ${i + 1} (${tokens[i]}) without mask`]: free.weights[i],
        [`row ${i + 1} (${tokens[i]}) with mask`]: got.weights[i],
        "weight that pointed at the future": future,
        "weight left on blocked keys, this row": leak(leaked[i]),
        "weight left on blocked keys, all rows": leak(leaked.reduce((a, b) => a + b, 0)),
        "row sums": rowSums(got.weights),
      },
      [`row ${i + 1} (${tokens[i]}) with mask`, "weight left on blocked keys, this row"],
    );
  }
  st.on(render);
  toy.on(render);
  render();
}

function buildCache(body, env) {
  const N = 6;
  const st = store({ t: 4 });
  const fig = env.visual(body, "kv-cache", {
    title: "KV cache: generating one token at a time",
    caption: `An ${dfn("autoregressive")} decoder keeps old keys and values in a ${dfn("kv cache")}: under a causal mask they never change. Each new token adds one query row.`,
  });
  const tF = rangeField("Tokens generated so far t", { min: 1, max: N, step: 1, value: 4 }, (t) => st.set({ t }));
  const table = h("table", { class: "grid kv-grid", "aria-label": "Which attention cells are computed at this step" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(tF.el), h("div", { class: "grid-wrap" }, table), dl);
  function render({ t }) {
    const cell = (i, j) => {
      if (i >= t) return h("td", { class: "cell is-future" }, "");
      if (j > i) return h("td", { class: "cell is-masked" }, "−∞");
      return i === t - 1 ? h("td", { class: "cell is-new" }, "new") : h("td", { class: "cell is-kept" }, "kept");
    };
    table.replaceChildren(
      h("thead", {}, h("tr", {}, h("td", { class: "corner" }), ...Array.from({ length: N }, (_, j) => h("th", { scope: "col" }, `key ${j + 1}`)))),
      h("tbody", {}, ...Array.from({ length: N }, (_, i) => h("tr", {}, h("th", { scope: "row" }, `query ${i + 1}`), ...Array.from({ length: N }, (_, j) => cell(i, j))))),
    );
    const c = kvCache(t, 64);
    renderValues(dl, { "dot products this step, with cache": String(c.withCache), "dot products this step, without cache": String(c.withoutCache), "floats cached per layer and head (d_k = 64)": String(c.cachedFloats) }, ["dot products this step, with cache"]);
  }
  st.on(render);
  render(st.get());
}

function buildCross(body, env, toy) {
  const { ctx } = env;
  const fig = env.visual(body, "cross-attention", {
    title: "Cross-attention: the decoder looks at the source",
    caption: `In ${dfn("cross-attention")} the queries come from the target words and the keys and values from the ${dfn("encoder")}. No causal mask: every source word is visible. The weights are ${dfn("untrained")}, so read the shape of the map, not its meaning.`,
  });
  const edit = h("div", { class: "ctl-row" });
  toyEditor(edit, toy, "src");
  toyEditor(edit, toy, "tgt");
  const slots = [0, 1].map(() => h("div", { class: "plot-slot" }));
  const dl = h("dl", { class: "st-values" });
  fig.append(edit, h("div", { class: "lab-grid" }, ...slots.map((el, i) => h("div", {}, h("p", { class: "mini-h" }, `Head ${i + 1}`), el))), dl);
  let maps = null;
  function render() {
    const D = derive(toy.get());
    const opts = { rowLabels: D.yTok, colLabels: D.src, colorVar: "--c-attn", domain: [0, 1], decimals: 2, caption: "Cross-attention weights, row = target word, column = source word" };
    const hs = D.dec.cross.heads;
    if (!maps) maps = hs.map((hd, i) => ctx.plots.heatmap(slots[i], hd.weights, opts));
    else maps.forEach((m, i) => m.update(hs[i].weights, opts));
    renderValues(dl, { "last target word": D.yTok[D.yTok.length - 1], "its weights over the source, head 1": hs[0].weights[D.yTok.length - 1], "its weights over the source, head 2": hs[1].weights[D.yTok.length - 1] });
  }
  toy.on(render);
  render();
}

function buildFamilies(body, env) {
  const st = store({ n: 4 });
  const fig = env.visual(body, "families", {
    title: "Encoder-only, decoder-only, encoder-decoder",
    caption: `${dfn("encoder-only")}, ${dfn("decoder-only")} and ${dfn("encoder-decoder")} models use the same attention with different masks. Cells show which (query, key) pairs may talk.`,
  });
  const nF = rangeField("Sequence length n", { min: 2, max: 6, step: 1, value: 4 }, (n) => st.set({ n }));
  const cards = [
    ["Encoder-only (BERT)", "full", "Every word sees every word. Good for understanding text."],
    ["Decoder-only (GPT)", "causal", "Each word sees only the past. Good for generating text."],
    ["Encoder-decoder (T5)", "both", "Encoder sees all; decoder is causal and also looks at the encoder."],
  ].map(([title, kind, text]) => ({ title, kind, text, slot: h("div", { class: "plot-slot" }), slot2: kind === "both" ? h("div", { class: "plot-slot" }) : null }));
  const dl = h("dl", { class: "st-values" });
  fig.append(
    controls(nF.el),
    h("div", { class: "lab-grid" }, ...cards.map((c) => h("div", { class: "family" }, h("h4", {}, c.title), c.slot, c.slot2 ? h("p", { class: "mini-h" }, "decoder self-attention") : null, c.slot2, h("p", { class: "fam-text" }, c.text)))),
    dl,
  );
  const maps = new Map();
  function render({ n }) {
    const labels = Array.from({ length: n }, (_, i) => String(i + 1));
    const draw = (key, el, kind) => {
      const o = { rowLabels: labels, colLabels: labels, colorVar: "--c-attn", domain: [0, 1], decimals: 0, caption: `${kind} visibility, row = query, column = key` };
      const M = visibilityGrid(n, kind);
      if (!maps.has(key)) maps.set(key, env.ctx.plots.heatmap(el, M, o));
      else maps.get(key).update(M, o);
    };
    draw("enc", cards[0].slot, "full");
    draw("dec", cards[1].slot, "causal");
    draw("t5e", cards[2].slot, "full");
    draw("t5d", cards[2].slot2, "causal");
    renderValues(dl, {
      "pairs, encoder-only": String(visiblePairs(n, "full")),
      "pairs, decoder-only": String(visiblePairs(n, "causal")),
      "pairs, encoder-decoder self-attention": String(visiblePairs(n, "full") + visiblePairs(n, "causal")),
    });
  }
  st.on(render);
  render(st.get());
}

export function buildMasking(body, env, toy) {
  buildMask(body, env, toy);
  buildCache(body, env);
  buildCross(body, env, toy);
  buildFamilies(body, env);
}
