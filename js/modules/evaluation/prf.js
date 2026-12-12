// Precision, recall and F-score from an editable 3 by 3 confusion matrix: micro and macro averages, F-beta slider.
import { confusionStats, fBeta } from "../../core/evaluation.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField, scrollRegion, selectField, numInput } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { CLASSES, CONF } from "./data.js";

const BETAS = Array.from({ length: 16 }, (_, i) => 0.25 + 0.25 * i);

/** Lab: counts in, per-class and averaged scores out. */
export function buildPrf(body, env) {
  const st = store({ M: CONF.map((r) => r.slice()), beta: 1, view: "macro" });
  const fig = env.visual(body, "prf-lab", {
    title: "Precision, recall and F-score from a confusion matrix",
    caption: `Edit the counts. ${dfn("micro-average", "Micro")} pools all counts first, ${dfn("macro-average", "macro")} averages the three class scores. The dashed lines show ${dfn("precision")} and ${dfn("recall")}; the solid line is ${dfn("f-beta")}.`,
  });

  const editor = h(
    "table",
    { class: "eval-table conf" },
    h("caption", {}, "Confusion counts: rows are the true class, columns the predicted class. The diagonal is correct."),
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "true class"), ...CLASSES.map((c) => h("th", { scope: "col" }, `predicted ${c}`)))),
    h(
      "tbody",
      {},
      ...CLASSES.map((c, i) =>
        h(
          "tr",
          {},
          h("th", { scope: "row" }, c),
          ...CLASSES.map((d, j) =>
            h(
              "td",
              { class: i === j ? "is-diag" : "" },
              numInput(
                CONF[i][j],
                `true ${c}, predicted ${d}`,
                (v) => {
                  const M = st.get().M.map((r) => r.slice());
                  M[i][j] = Math.max(0, Math.round(v));
                  st.set({ M });
                },
                { min: 0, max: 999, step: 1, integer: true },
              ),
            ),
          ),
        ),
      ),
    ),
  );

  const view = selectField("Headline score for", [["micro", "micro average"], ["macro", "macro average"], ...CLASSES.map((c) => [c, `class ${c} alone`])], "macro", (v) => st.set({ view: v }));
  const beta = rangeField("β: how much more recall counts", { min: 0.25, max: 4, step: 0.25, value: 1, show: (v) => v.toFixed(2) }, (v) => st.set({ beta: v }));
  const scoreEl = scrollRegion("Per-class scores table");
  const dl = h("dl", { class: "st-values" });
  const barEl = h("div", { class: "lab-plot" });
  const plotEl = h("div", { class: "lab-plot" });
  fig.append(h("div", { class: "lab-grid" }, editor, scoreEl), controls(view.el, beta.el), h("div", { class: "lab-grid" }, dl, barEl), plotEl);

  const bars = env.ctx.plots.barChart(barEl, [0, 0, 0], { labels: ["precision", "recall", "F-score"], colorVar: "--ink", domain: [0, 1], title: "Headline scores" });
  const sweep = (p, r, b) => ({
    series: [
      { name: "F_β", points: BETAS.map((x) => [x, fBeta(p, r, x)]), colorVar: "--ink" },
      { name: "precision", points: BETAS.map((x) => [x, p]), colorVar: "--ink-muted", dash: true },
      { name: "recall", points: BETAS.map((x) => [x, r]), colorVar: "--ink-muted", dash: true },
    ],
    opts: { xDomain: [0.25, 4], yDomain: [0, 1], xLabel: "β", yLabel: "score", title: "F-beta against beta", marks: [{ x: b, y: fBeta(p, r, b), label: `β = ${b}`, colorVar: "--ink" }] },
  });
  const init = sweep(0, 0, 1);
  const plot = env.ctx.plots.linePlot(plotEl, init.series, init.opts);

  function render(s) {
    const stats = confusionStats(s.M, s.beta);
    const pooled = (k) => stats.classes.reduce((a, c) => a + c[k], 0);
    const cell = (x) => h("td", { "data-output": "" }, x);
    const line = (name, c) => h("tr", {}, h("th", { scope: "row" }, name), cell(String(c.tp)), cell(String(c.fp)), cell(String(c.fn)), cell(fmt(c.precision)), cell(fmt(c.recall)), cell(fmt(c.f)));
    scoreEl.replaceChildren(
      h(
        "table",
        { class: "eval-table" },
        h("caption", {}, `One-versus-rest scores, β = ${s.beta}`),
        h("thead", {}, h("tr", {}, ...["class", "TP", "FP", "FN", "precision", "recall", "F-score"].map((t) => h("th", { scope: "col" }, t)))),
        h(
          "tbody",
          {},
          ...stats.classes.map((c, i) => line(CLASSES[i], c)),
          line("micro", { tp: pooled("tp"), fp: pooled("fp"), fn: pooled("fn"), ...stats.micro }),
          h("tr", {}, h("th", { scope: "row" }, "macro"), h("td"), h("td"), h("td"), cell(fmt(stats.macro.precision)), cell(fmt(stats.macro.recall)), cell(fmt(stats.macro.f))),
        ),
      ),
    );
    const pick = s.view === "micro" ? stats.micro : s.view === "macro" ? stats.macro : stats.classes[CLASSES.indexOf(s.view)];
    renderValues(
      dl,
      { "headline precision": pick.precision, "headline recall": pick.recall, [`headline F (β = ${s.beta})`]: pick.f, "accuracy (equals micro P, R and F)": stats.accuracy, "items counted": String(stats.total) },
      [`headline F (β = ${s.beta})`],
    );
    bars.update([pick.precision, pick.recall, pick.f]);
    const sw = sweep(pick.precision, pick.recall, s.beta);
    plot.update(sw.series, sw.opts);
  }
  env.track(st.on(render));
  render(st.get());
  return st;
}
