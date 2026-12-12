// Visuals 9 and 10: limits of static distributional vectors. One vector for two senses; meaning of a phrase is not the blend of its words.
import { cosine, mixVectors, rankBy } from "../../core/embeddings.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { FEATURES, IDIOMS, LEXICON, SENSES, SENSE_FEATURES, SENSE_NEIGHBOURS } from "./data.js";

export function buildPolysemy(body, env) {
  const st = store({ p: 60 });
  const fig = env.visual(body, "polysemy", {
    title: "One word, two meanings, one vector",
    caption: `A static ${dfn("embedding")} gives "bank" a single vector, learned from all its uses. Move the slider: the vector lands between the two ${dfn("polysemy", "senses")}, so it matches neither well. Four invented features: ${SENSE_FEATURES.join(", ")}.`,
  });
  const p = rangeField("Share of uses that mean the money sense", { min: 0, max: 100, step: 10, value: 60, show: (v) => `${v}%` }, (v) => st.set({ p: v }));
  const barEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(p.el), barEl, dl);
  const names = Object.keys(SENSE_NEIGHBOURS);
  const labels = ["money sense", "river sense", ...names];
  const bars = env.ctx.plots.barChart(barEl, labels.map(() => 0), { labels, colorVar: "--ink", domain: [0, 1], decimals: 2, title: "Cosine of the single vector with each sense and word" });

  function render({ p: pct }) {
    const v = mixVectors(SENSES.finance, SENSES.river, pct / 100);
    const best = Math.max(cosine(v, SENSES.finance), cosine(v, SENSES.river));
    const near = rankBy(v, names, Object.values(SENSE_NEIGHBOURS), { k: 2 });
    bars.update([cosine(v, SENSES.finance), cosine(v, SENSES.river), ...names.map((n) => cosine(v, SENSE_NEIGHBOURS[n]))], { labels });
    renderValues(
      dl,
      {
        "vector for bank": v,
        "best match with one sense": best,
        "closest words": near.map((r) => `${r.word} ${fmt(r.score, 3)}`).join(", "),
        verdict: best > 0.95 ? "almost one sense: the vector is usable" : "blurred between senses",
      },
      ["best match with one sense"],
    );
  }
  st.on(render);
  render(st.get());
}

export function buildCompose(body, env) {
  const { ctx } = env;
  const st = store({ idiom: 0, w: 0.5 });
  const fig = env.visual(body, "compositionality", {
    title: "Kick the bucket: parts do not add up",
    caption: `A phrase vector built from its word vectors points at the literal words, not at the idiom's meaning. ${dfn("compositionality", "Compositional")} models need context, which static vectors do not have. Six invented features: ${FEATURES.join(", ")}.`,
  });
  const idiom = selectField("Phrase", IDIOMS.map(([t], i) => [i, t]), 0, (v) => st.set({ idiom: Number(v) }));
  const w = rangeField("Weight on the first word", { min: 0, max: 1, step: 0.1, value: 0.5, show: (v) => v.toFixed(1) }, (v) => st.set({ w: v }));
  const mapEl = h("div", { class: "plot-slot" });
  const barEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(idiom.el, w.el), h("div", { class: "lab-grid" }, mapEl, barEl), dl);
  const bars = ctx.plots.barChart(barEl, [0, 0, 0], { labels: ["a", "b", "c"], colorVar: "--ink", domain: [0, 1], decimals: 2, title: "Cosine of the composed vector" });
  let heat = null;
  const words = Object.keys(LEXICON);

  function render({ idiom: i, w: weight }) {
    const [phrase, parts, meaning] = IDIOMS[i];
    const composed = mixVectors(LEXICON[parts[0]], LEXICON[parts[1]], weight);
    const rows = [...parts, "composed", meaning];
    const M = [LEXICON[parts[0]], LEXICON[parts[1]], composed, LEXICON[meaning]];
    const o = { rowLabels: rows, colLabels: FEATURES, colorVar: "--c-emb", domain: [0, 1], decimals: 2, caption: "Feature vectors of the two words, their blend, and the intended meaning" };
    if (heat) heat.update(M, o);
    else heat = ctx.plots.heatmap(mapEl, M, o);
    const labels = [`intended: ${meaning}`, ...parts];
    bars.update([cosine(composed, LEXICON[meaning]), ...parts.map((p) => cosine(composed, LEXICON[p]))], { labels });
    const near = rankBy(composed, words, Object.values(LEXICON), { k: 3 });
    renderValues(
      dl,
      {
        phrase,
        "composed vector": composed,
        [`cosine to "${meaning}"`]: cosine(composed, LEXICON[meaning]),
        "closest words": near.map((r) => `${r.word} ${fmt(r.score, 3)}`).join(", "),
      },
      [`cosine to "${meaning}"`],
    );
  }
  st.on(render);
  render(st.get());
  env.track(() => heat?.destroy());
}
