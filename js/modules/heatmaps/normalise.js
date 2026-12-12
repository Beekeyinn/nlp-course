// Same counts, different normalisation: the picture changes, the data does not.
import { dataDomain, normalise, valueToT } from "../../core/heatmaps.js";
import { rowSums } from "../../core/attention.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, matrixEditor, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { mapSlot } from "./legend.js";

export const SKEW = [[200, 10, 3, 0], [6, 40, 12, 2], [1, 8, 20, 4]];
const ROWS = ["w1", "w2", "w3"];
const COLS = ["d1", "d2", "d3", "d4"];
const KINDS = [
  ["minmax", "Min-max: whole matrix to 0..1"],
  ["rowsoftmax", "Row-wise softmax: each row sums to 1"],
  ["log", "Log: ln(1 + value)"],
  ["rowshare", "Row share: value divided by its row sum"],
  ["none", "None: raw numbers"],
];

export function buildNormalise(body, env) {
  const { ctx } = env;
  const st = store({ M: SKEW.map((r) => r.slice()), kind: "minmax", tau: 40 });
  const fig = env.visual(body, "normalisation", {
    title: "Normalisation changes the picture",
    caption: `The same ${dfn("word-document counts")} drawn raw and after ${dfn("normalisation")}. One huge cell can wash out everything else; ${dfn("min-max scaling", "min-max")}, ${dfn("softmax")} and ${dfn("logarithm", "log")} each pick a different fight.`,
  });
  const ed = matrixEditor("Counts (3 words, 4 documents)", st.get().M, { name: "Counts", rowLabels: ROWS, min: 0, max: 1e6, onChange: (M) => st.set({ M }) });
  const kind = selectField("Normalisation", KINDS, "minmax", (v) => st.set({ kind: v }));
  const tau = rangeField("Temperature τ (softmax only)", { min: 1, max: 100, step: 1, value: 40, show: String }, (v) => st.set({ tau: v }));
  const rawSlot = mapSlot(ctx, env);
  const outSlot = mapSlot(ctx, env);
  const dl = h("dl", { class: "st-values" });
  const outHead = h("p", { class: "mini-h" }, "After normalisation");
  fig.append(h("div", { class: "lab-ed" }, ed, controls(kind.el, tau.el)), h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "Raw"), rawSlot.el), h("div", {}, outHead, outSlot.el)), dl);

  let a = null;
  let b = null;
  const opts = (M, caption) => ({ rowLabels: ROWS, colLabels: COLS, colorVar: "--ink", domain: dataDomain(M), decimals: 2, caption });
  // Cells so pale they read as blank: t below 0.1 on a one-hue scale.
  const blanks = (M) => M.flat().filter((v) => valueToT(v, dataDomain(M)).t < 0.1).length;

  function render() {
    const { M, kind: k, tau: tv } = st.get();
    const N = normalise(M, k, { tau: tv });
    const label = KINDS.find(([v]) => v === k)[1].split(":")[0];
    outHead.textContent = `After: ${label}`;
    rawSlot.leg.update({ domain: dataDomain(M), colorVar: "--ink", decimals: 1 });
    outSlot.leg.update({ domain: dataDomain(N), colorVar: "--ink", decimals: 2 });
    if (!a) {
      a = ctx.plots.heatmap(rawSlot.mapEl, M, opts(M, "Raw counts heatmap"));
      b = ctx.plots.heatmap(outSlot.mapEl, N, opts(N, "Normalised heatmap"));
    } else {
      a.update(M, opts(M, "Raw counts heatmap"));
      b.update(N, opts(N, "Normalised heatmap"));
    }
    renderValues(
      dl,
      {
        "raw: largest ÷ smallest non-zero": Math.max(...M.flat()) / Math.min(...M.flat().filter((v) => v > 0), Infinity),
        "raw: cells that look blank (t < 0.1)": String(blanks(M)),
        "after: cells that look blank (t < 0.1)": String(blanks(N)),
        "after: row sums": rowSums(N),
        [`row 1 as softmax shares at τ = ${tv}`]: normalise(M, "rowsoftmax", { tau: tv })[0],
        "after: smallest and largest": `${fmt(Math.min(...N.flat()), 4)} to ${fmt(Math.max(...N.flat()), 4)}`,
      },
      ["after: cells that look blank (t < 0.1)"],
    );
  }
  st.on(render);
  render();
  env.track(() => {
    a?.destroy();
    b?.destroy();
  });
}
