// Colour scales side by side (sequential, diverging, categorical) with a colour-vision viewer. Follows the lab matrix.
import { CVD_MATRICES, argmaxRows, colourDistance, contrastRatio, cvdSimulate, parseRgb, relativeLuminance } from "../../core/heatmaps.js";
import { dfn, h, s, uid } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { COLS, ROWS, scaleFor } from "./lab.js";
import { legend } from "./legend.js";

// Categorical groups use the categorical tokens, never Q/K/V/embedding colours.
const GROUPS = [
  ["A", "--c-cat-1"],
  ["B", "--c-cat-2"],
  ["C", "--c-cat-3"],
  ["D", "--c-cat-4"],
];
const VIEWS = [
  ["none", "Normal vision"],
  ["greyscale", "Greyscale (print, or no colour)"],
  ["deuteranopia", "Red-green blind: green-weak (deuteranopia)"],
  ["protanopia", "Red-green blind: red-weak (protanopia)"],
  ["tritanopia", "Blue-yellow blind (tritanopia)"],
];

// SVG filter bank, one per colour-blind kind. 4x5 matrix rows: R, G, B, alpha.
function filterBank(id) {
  const row = (r) => `${r.join(" ")} 0 0`;
  return s(
    "svg",
    { class: "sr-only", width: "0", height: "0", "aria-hidden": "true", focusable: "false" },
    s(
      "defs",
      {},
      ...Object.entries(CVD_MATRICES).map(([kind, M]) =>
        s("filter", { id: `${id}-${kind}`, "color-interpolation-filters": "sRGB" }, s("feColorMatrix", { type: "matrix", values: `${M.map(row).join(" ")} 0 0 0 1 0` })),
      ),
    ),
  );
}

export function buildScales(body, env, lab) {
  const { ctx } = env;
  const fid = uid("cvd");
  const st = { view: "none" };
  const fig = env.visual(body, "colour-scales", {
    title: "Which colour scale fits which data?",
    caption: `Same matrix, three colour jobs. A ${dfn("sequential scale")} shows how much, a ${dfn("diverging scale")} shows which side of a middle value and how far, a ${dfn("categorical scale")} only names groups. Switch the view to see how a ${dfn("colour-blind")} reader or a black-and-white print would see them.`,
  });
  const view = selectField("View as", VIEWS, "none", (v) => {
    st.view = v;
    render();
  });
  const seqEl = h("div", { class: "plot-slot" });
  const seqLeg = h("div", { class: "plot-slot" });
  const divEl = h("div", { class: "plot-slot" });
  const divLeg = h("div", { class: "plot-slot" });
  const catEl = h("div", { class: "plot-slot" });
  const mini = (t, ...kids) => h("div", {}, h("p", { class: "mini-h" }, t), ...kids);
  const panels = h(
    "div",
    { class: "lab-grid cs-panels" },
    mini("Sequential: how much", seqEl, seqLeg),
    mini("Diverging: which side of zero", divEl, divLeg),
    mini("Categorical: which group", catEl, h("p", { class: "cs-note" }, "Each cell names the column with the biggest value in its row. The letter is the label; colour only helps the eye.")),
  );
  const dl = h("dl", { class: "st-values" });
  fig.append(filterBank(fid), controls(view.el), panels, dl);

  const seqLegend = legend(ctx, seqLeg);
  const divLegend = legend(ctx, divLeg);
  env.track(seqLegend.destroy);
  env.track(divLegend.destroy);
  let seqMap = null;
  let divMap = null;

  const opt = (sc, cap) => ({ rowLabels: ROWS, colLabels: COLS, colorVar: sc.colorVar, negVar: sc.negVar, domain: sc.domain, decimals: 2, caption: cap });

  function drawCategories(M) {
    const win = argmaxRows(M);
    catEl.replaceChildren(
      h(
        "div",
        { class: "grid-wrap" },
        h(
          "table",
          { class: "grid", "aria-label": "Group with the largest value in each row" },
          h("thead", {}, h("tr", {}, h("td", { class: "corner" }), ...COLS.map((c) => h("th", { scope: "col" }, c)))),
          h(
            "tbody",
            {},
            ...M.map((r, i) =>
              h(
                "tr",
                {},
                h("th", { scope: "row" }, ROWS[i]),
                ...r.map((_, j) => {
                  const [letter, v] = GROUPS[j % GROUPS.length];
                  const hit = win[i] === j;
                  const { bg, fg } = ctx.plots.cellPaint(v, hit ? 0.55 : 0.12);
                  return h("td", { class: `cell${hit ? " is-win" : ""}`, style: `background:${bg};color:${fg}` }, hit ? letter : "·");
                }),
              ),
            ),
          ),
        ),
      ),
    );
  }

  const rgb = (v, t = 1) => parseRgb(ctx.plots.cellPaint(v, t).bg);
  const see = (c) => cvdSimulate(c, st.view);

  function readout() {
    const [low, high] = [see(rgb("--ink", 0)), see(rgb("--ink", 1))];
    const [neg, pos] = [see(rgb("--c-scale-neg")), see(rgb("--c-scale-pos"))];
    const [red, green] = [see(rgb("--c-gate-lo")), see(rgb("--c-gate-hi"))];
    const bo = colourDistance(neg, pos);
    const rg = colourDistance(red, green);
    const lum = (c) => relativeLuminance(c);
    renderValues(
      dl,
      {
        "one hue: lightest vs darkest end (contrast)": `${fmt(contrastRatio(lum(low), lum(high)), 2)} : 1`,
        "blue vs orange ends: colour distance (0 to 1)": bo,
        "blue vs orange ends: lightness contrast": `${fmt(contrastRatio(lum(neg), lum(pos)), 2)} : 1`,
        "red vs green pair: colour distance (0 to 1)": rg,
        verdict: bo > rg + 0.02 ? "Blue and orange stay easier to tell apart than red and green in this view." : "Both pairs are about equally easy to tell apart in this view.",
        "sign still readable": contrastRatio(lum(neg), lum(pos)) < 1.5 && bo < 0.25 ? "No: use the numbers too" : "Yes, by hue or by lightness",
      },
      ["verdict"],
    );
  }

  function render() {
    const { M, fixed } = lab.state.get();
    const seq = scaleFor("seq", M, fixed);
    const div = scaleFor("div", M, fixed);
    if (!seqMap) {
      seqMap = ctx.plots.heatmap(seqEl, M, opt(seq, "Sequential one-hue heatmap"));
      divMap = ctx.plots.heatmap(divEl, M, opt(div, "Diverging two-hue heatmap"));
    } else {
      seqMap.update(M, opt(seq, "Sequential one-hue heatmap"));
      divMap.update(M, opt(div, "Diverging two-hue heatmap"));
    }
    seqLegend.update({ domain: seq.domain, colorVar: seq.colorVar, decimals: 2 });
    divLegend.update({ domain: div.domain, diverging: true, colorVar: div.colorVar, negVar: div.negVar, decimals: 2 });
    drawCategories(M);
    panels.style.filter = st.view === "none" ? "" : st.view === "greyscale" ? "grayscale(1)" : `url(#${fid}-${st.view})`;
    readout();
  }

  lab.state.on(render);
  // Categorical swatches and readout resolve colours at draw time, so redraw when the theme flips.
  const offTheme = ctx.theme.onChange(() => requestAnimationFrame(() => (fig.isConnected ? render() : null)));
  render();
  env.track(() => {
    offTheme();
    seqMap?.destroy();
    divMap?.destroy();
  });
}
