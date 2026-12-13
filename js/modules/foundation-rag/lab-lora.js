// Lab 8: LoRA parameter calculator, tiny rank demo, transfer-learning strategies; plus parameter counts of four model families.
import { add } from "../../core/attention.js";
import { LORA_DEMO, MODEL_PRESETS, loraDelta, loraParams, loraSummary, matrixRank, modelParams } from "../../core/lm.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, numField, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { int, pct } from "./kit.js";

const VOCAB = 32000;

export function buildLora(body, env) {
  const { ctx } = env;
  const st = store({ d: 4096, k: 4096, r: 8, targets: 2, layers: 32, classes: 2, rd: 2, alpha: 16 });
  const fig = env.visual(body, "lora", {
    title: "LoRA: learn a small update, not the whole matrix",
    caption: `${dfn("lora")} freezes the pretrained matrix W₀ (d × k) and trains two thin matrices B (d × r) and A (r × k). Only d·r + r·k numbers are trained: ${dfn("peft", "parameter-efficient fine-tuning")}. Worked example: 4096 × 4096 with r = 8.`,
  });
  const dF = numField("d (rows of W₀)", 4096, (v) => st.set({ d: Math.max(1, Math.round(v)) }), { min: 1, max: 65536, step: 1 });
  const kF = numField("k (columns of W₀)", 4096, (v) => st.set({ k: Math.max(1, Math.round(v)) }), { min: 1, max: 65536, step: 1 });
  const rF = rangeField("Rank r", { min: 1, max: 64, step: 1, value: 8 }, (r) => st.set({ r }));
  const tF = selectField("Matrices adapted per layer", [[2, "q and v (2)"], [4, "q, k, v and o (4)"]], 2, (v) => st.set({ targets: Number(v) }));
  const lF = numField("Layers", 32, (v) => st.set({ layers: Math.max(1, Math.round(v)) }), { min: 1, max: 96, step: 1 });
  const cF = numField("Task classes (for a new head)", 2, (v) => st.set({ classes: Math.max(1, Math.round(v)) }), { min: 1, max: 100, step: 1 });
  const dl = h("dl", { class: "st-values" });
  const tbl = h("table", { class: "mt" });

  const rdF = rangeField("Rank r in the small demo", { min: 1, max: 4, step: 1, value: 2 }, (rd) => st.set({ rd }));
  const aF = numField("α (scaling)", 16, (v) => st.set({ alpha: Math.max(1, Math.round(v)) }), { min: 1, max: 64, step: 1 });
  const slots = ["W₀ (frozen)", "ΔW = (α/r) B A", "W′ = W₀ + ΔW"].map((t) => ({ t, el: h("div", { class: "plot-slot" }) }));
  const dlDemo = h("dl", { class: "st-values" });
  fig.append(
    controls(dF.el, kF.el, rF.el, tF.el, lF.el, cF.el),
    dl,
    h("h4", {}, "Three ways to adapt a pretrained model"),
    h("div", { class: "grid-wrap" }, tbl),
    h("h4", {}, "A small demo: ΔW has rank at most r"),
    controls(rdF.el, aF.el),
    h("div", { class: "lab-grid lab-grid-3" }, ...slots.map((x) => h("div", {}, h("p", { class: "mini-h" }, x.t), x.el))),
    dlDemo,
  );
  const mats = slots.map((x) => ctx.plots.matrixView(x.el, LORA_DEMO.W0, { colorVar: "--ink", decimals: 2, caption: x.t }));

  function render(s) {
    const L = loraSummary({ d: s.d, k: s.k, r: s.r, targets: s.targets, layers: s.layers });
    const full = modelParams({ kind: "decoder", layers: s.layers, dModel: s.d, dff: 4 * s.d, vocab: VOCAB });
    const head = s.d * s.classes + s.classes;
    renderValues(
      dl,
      {
        "frozen matrix d × k": int(L.frozen),
        "LoRA numbers per matrix d·r + r·k": int(L.perMatrix),
        "share of that matrix": pct(L.fraction),
        "per layer": int(L.perLayer),
        "all layers": int(L.total),
      },
      ["LoRA numbers per matrix d·r + r·k", "share of that matrix"],
    );
    const rows = [
      ["Feature extraction: freeze everything, train a new head", head, "Small data, quick baseline."],
      [`LoRA: adapters on ${s.targets} matrices per layer, rank ${s.r}`, L.total, "Large model, many tasks, little memory."],
      ["Full fine-tuning: update every weight", full.total, "Most freedom, most memory and storage."],
    ];
    tbl.replaceChildren(
      h("thead", {}, h("tr", {}, ...["Strategy", "Trained numbers", "Share of the full model", "Best when"].map((x) => h("th", { scope: "col" }, x)))),
      h("tbody", {}, ...rows.map(([name, n, when]) => h("tr", {}, h("th", { scope: "row" }, name), h("td", { "data-output": "" }, int(n)), h("td", { "data-output": "" }, pct(n / full.total)), h("td", {}, when)))),
    );

    const r = Math.min(s.rd, 4);
    const B = LORA_DEMO.B.map((row) => row.slice(0, r));
    const A = LORA_DEMO.A.slice(0, r);
    const delta = loraDelta(B, A, s.alpha, r);
    const shown = [LORA_DEMO.W0, delta, add(LORA_DEMO.W0, delta)];
    mats.forEach((m, i) => m.update(shown[i], { decimals: 2 }));
    renderValues(dlDemo, { "rank of ΔW": String(matrixRank(delta)), "trained numbers in the demo (d·r + r·k)": String(loraParams(4, 4, r)), "numbers in W₀": String(LORA_DEMO.W0.length * LORA_DEMO.W0[0].length), "scale α/r": s.alpha / r }, ["rank of ΔW"]);
  }
  env.track(st.on(render));
  render(st.get());
}

const FAMILY = {
  bert: ["Encoder-only", "Masked LM (hide words, fill them in)", "Full: every word reads every word"],
  gpt2: ["Decoder-only", "Next word", "Causal: each word reads the past"],
  t5: ["Encoder-decoder", "Text to text (corrupted spans in, spans out)", "Encoder full; decoder causal plus cross-attention"],
  llama7b: ["Decoder-only", "Next word", "Causal, with RMSNorm, RoPE and SwiGLU"],
};

export function buildFamilyTable(body, env) {
  const fig = env.visual(body, "family-params", {
    title: "Four model families, counted",
    caption: `Parameters are counted from the layer formulas (attention 4d², feed-forward 2·d·d_ff, or 3·d·d_ff for ${dfn("swiglu")}). Biases, norms and position tables are ignored, so totals are approximate.`,
  });
  const head = ["Model", "Family", "Training objective", "Attention", "Layers", "d_model", "d_ff", "Per layer", "Embeddings", "Total"];
  const rows = Object.entries(MODEL_PRESETS).map(([key, p]) => {
    const m = modelParams(p);
    const layers = p.kind === "encdec" ? `${p.layers} + ${p.decLayers}` : String(p.layers);
    return h(
      "tr",
      {},
      h("th", { scope: "row" }, p.label),
      ...FAMILY[key].map((t) => h("td", {}, t)),
      ...[layers, int(p.dModel), int(p.dff), int(m.perLayer), int(m.emb + m.head), int(m.total)].map((t) => h("td", { "data-output": "" }, t)),
    );
  });
  fig.append(h("div", { class: "grid-wrap" }, h("table", { class: "mt" }, h("thead", {}, h("tr", {}, ...head.map((x) => h("th", { scope: "col" }, x)))), h("tbody", {}, ...rows))));
}
