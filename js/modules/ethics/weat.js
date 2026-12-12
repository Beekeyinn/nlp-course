// Lab 1: WEAT-style association toy + "project out the gender direction" + neighbourhood check.
import { nearest } from "../../core/ethics.js";
import { dfn, h, setText, store } from "../../ui/dom.js";
import { controls, field, selectField, toggleButton } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { ATTR_A, ATTR_B, DEFAULT_LEAN, DIMS, OCC, weatModel } from "./data.js";

const SHORT = ["engineer", "mechanic", "program.", "nurse", "nanny", "recept."];
const num = (x) => (Number.isNaN(x) ? "not defined" : fmt(x, 4));

/** Returns { state }. */
export function buildWeat(body, env) {
  const { ctx } = env;
  const st = store({ lean: DEFAULT_LEAN.slice(), debiased: false, word: 0 });
  const fig = env.visual(body, "weat-lab", {
    title: "Which side is this word closer to?",
    caption: `Every word is a short list of numbers (an ${dfn("embedding")}). The ${dfn("association score")} of a word asks: is it closer to the male words (set A) or the female words (set B)? Group X and group Y hold the occupations. These vectors are hand-made and encode a stereotype on purpose, so we can measure it. Edit the gender part of any occupation, then press Debias: the scores S shrink, but the technical and care parts stay, so each group keeps its neighbours.`,
  });

  const lean = st.get().lean;
  const leanFields = OCC.map((o, i) =>
    field(`${o.word} (${o.group}): gender part`, lean[i], (v) => st.set({ lean: st.get().lean.map((x, k) => (k === i ? v : x)) }), { min: -1, max: 1, step: 0.05 }),
  );
  // Constant label + aria-pressed (one toggle rule). The status line says what is shown.
  const debias = toggleButton(
    "Debias: project out the gender direction",
    (on) => {
      setText(status, on ? "Showing the vectors after projecting out the gender direction." : "Showing the original vectors.");
      st.set({ debiased: on });
    },
    { cls: "btn btn-primary" },
  );
  const btn = debias.el;
  const status = h("p", { class: "cs-note", role: "status" }, "Showing the original vectors.");
  const word = selectField("Show neighbours of", OCC.map((o, i) => [i, o.word]), 0, (v) => st.set({ word: Number(v) }));
  const mapEl = h("div", { class: "plot-slot" });
  const chartEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });

  fig.append(
    h(
      "div",
      { class: "lab-grid" },
      h("div", { class: "lab-ed" }, h("p", { class: "mini-h" }, "Gender part of each occupation vector (range −1 to 1)"), controls(...leanFields), controls(btn, word.el), status),
      h("div", { class: "lab-stack" }, mapEl, chartEl),
    ),
    dl,
  );

  let map = null;
  let chart = null;
  const rowLabels = [...ATTR_A.map((a) => `${a.word} (A)`), ...ATTR_B.map((b) => `${b.word} (B)`), ...OCC.map((o) => `${o.word} (${o.group})`)];

  function render() {
    const s = st.get();
    const m = weatModel(s.lean);
    const M = [...m.A, ...m.B, ...(s.debiased ? m.deb : m.occ)];
    const opts = { rowLabels, colLabels: DIMS, diverging: true, domain: [-1, 1], decimals: 2, caption: `Word vectors, one row per word, columns ${DIMS.join(", ")}. Blue cells are below zero and warm cells above zero; the minus sign always prints.` };
    if (!map) map = ctx.plots.heatmap(mapEl, M, opts);
    else map.update(M, opts);
    const scores = s.debiased ? m.sAfter : m.sBefore;
    const sign = (v) => (v < 0 ? "--c-scale-neg" : "--c-scale-pos"); // negative/positive convention, minus sign printed on the bar
    const copts = { labels: SHORT, colorVars: scores.map(sign), domain: [-1, 1], decimals: 3, title: `Association score s(w) per occupation, ${s.debiased ? "after debiasing" : "original"}` };
    if (!chart) chart = ctx.plots.barChart(chartEl, scores, copts);
    else chart.update(scores, copts);

    // "before → after" once debiased, else "before"
    const ba = (b, a, f = num) => (s.debiased ? `${f(b)} → ${f(a)}` : f(b));
    const names = (V) => nearest(s.word, V, 2).map((j) => OCC[j].word).join(", ");
    renderValues(
      dl,
      {
        "gender direction ĝ (unit length)": m.g,
        ...Object.fromEntries(OCC.map((o, i) => [`s(${o.word}), group ${o.group}`, ba(m.sBefore[i], m.sAfter[i])])),
        "mean score, group X": ba(m.before.meanX, m.after.meanX),
        "mean score, group Y": ba(m.before.meanY, m.after.meanY),
        "spread of the six scores (sample std)": ba(m.before.std, m.after.std),
        "effect size d": ba(m.before.effect, m.after.effect),
        "test statistic S": ba(m.before.stat, m.after.stat),
        [`two nearest to ${OCC[s.word].word}`]: ba(names(m.occ), names(m.deb), (x) => x),
        "neighbour purity (share of 2 nearest in the same group)": ba(m.purityBefore, m.purityAfter),
        "cluster gap (same-group minus other-group cosine)": ba(m.gapBefore, m.gapAfter),
      },
      ["test statistic S", "neighbour purity (share of 2 nearest in the same group)"],
    );
  }
  env.track(st.on(render));
  render();
  env.track(() => {
    map?.destroy();
  });
  return { state: st };
}
