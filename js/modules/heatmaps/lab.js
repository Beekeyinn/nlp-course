// Main lab: editable matrix -> colour, with legend and a value-to-shade readout. State is shared with the scales visual.
import { dataDomain, valueToT } from "../../core/heatmaps.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, matrixEditor, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { legend } from "./legend.js";

export const LAB_MATRIX = [[0.9, 0.4, -0.2, 0.1], [0.3, -0.8, 0.5, 0], [-0.5, 0.2, 0.7, -0.3]];
export const ROWS = ["r1", "r2", "r3"];
export const COLS = ["c1", "c2", "c3", "c4"];

// Sequential: neutral ink (no concept colour). Diverging: --c-scale-neg below 0, --c-scale-pos above.
export function scaleFor(kind, M, fixed) {
  const [lo, hi] = fixed ? [-1, 1] : dataDomain(M);
  if (kind !== "div") return { diverging: false, domain: [lo, hi], colorVar: "--ink", negVar: undefined };
  const m = Math.max(Math.abs(lo), Math.abs(hi)) || 1;
  return { diverging: true, domain: [-m, m], colorVar: "--c-scale-pos", negVar: "--c-scale-neg" };
}

/** Returns { state } (store of M, kind, fixed). */
export function buildLab(body, env) {
  const { ctx } = env;
  const st = store({ M: LAB_MATRIX.map((r) => r.slice()), kind: "seq", fixed: false });
  const fig = env.visual(body, "heatmap-lab", {
    title: "A matrix becomes a picture",
    caption: `A ${dfn("heatmap")} paints every cell of a matrix with a colour set by its number. The ${dfn("legend")} says which colour means which value. Edit a number, pick a scale, hover or focus a cell.`,
  });

  const ed = matrixEditor("Matrix (3 rows, 4 columns)", st.get().M, { name: "Matrix", rowLabels: ROWS, min: -1e6, max: 1e6, onChange: (M) => st.set({ M }) });
  const kind = selectField("Colour scale", [["seq", "Sequential: low to high"], ["div", "Diverging: around zero"]], "seq", (v) => st.set({ kind: v }));
  const range = selectField("Colour range", [["data", "Fit to this data"], ["fixed", "Fixed, −1 to 1"]], "data", (v) => st.set({ fixed: v === "fixed" }));
  const mapEl = h("div", { class: "plot-slot" });
  const legEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(h("div", { class: "lab-grid" }, h("div", { class: "lab-ed" }, ed, controls(kind.el, range.el)), h("div", { class: "lab-stack" }, mapEl, legEl)), dl);

  const leg = legend(ctx, legEl);
  env.track(leg.destroy);
  let cell = [0, 0];
  let map = null;

  function readout() {
    const s = st.get();
    const sc = scaleFor(s.kind, s.M, s.fixed);
    const [i, j] = [Math.min(cell[0], s.M.length - 1), Math.min(cell[1], s.M[0].length - 1)];
    const v = s.M[i][j];
    const { t, side } = valueToT(v, sc.domain, { diverging: sc.diverging });
    const [lo, hi] = dataDomain(s.M);
    renderValues(
      dl,
      {
        "smallest value": lo,
        "largest value": hi,
        "scale runs from": sc.domain[0],
        "scale runs to": sc.domain[1],
        [`cell ${ROWS[i]}, ${COLS[j]} value`]: v,
        "strength t (0 = blank end, 1 = full colour)": t,
        "which hue": sc.diverging ? (v < 0 ? "negative hue" : "positive hue") : side === "pos" ? "single hue" : "—",
        "shade (percent of full colour)": `${fmt(100 * t, 1)}%`,
      },
      ["strength t (0 = blank end, 1 = full colour)"],
    );
  }

  function render() {
    const s = st.get();
    const sc = scaleFor(s.kind, s.M, s.fixed);
    const opts = {
      rowLabels: ROWS,
      colLabels: COLS,
      colorVar: sc.colorVar,
      negVar: sc.negVar,
      domain: sc.domain,
      decimals: 2,
      caption: `Heatmap of the matrix with a ${sc.diverging ? "two-hue scale around zero" : "one-hue scale from low to high"}`,
      onHover: (i, j) => {
        if (i === null) return;
        cell = [i, j];
        readout();
      },
    };
    if (!map) map = ctx.plots.heatmap(mapEl, s.M, opts);
    else map.update(s.M, opts);
    leg.update({ domain: sc.domain, diverging: sc.diverging, colorVar: sc.colorVar, negVar: sc.negVar ?? "--c-scale-neg", decimals: 2 });
    readout();
  }
  st.on(render);
  render();
  env.track(() => map?.destroy());
  return { state: st };
}
