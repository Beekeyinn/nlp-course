// Smoothing lab: slider k from MLE (0) through Laplace (1) to add-k. Same corpus as the n-gram lab.
import { bigramMatrix, bigramRow, unseenMass } from "../../core/ngram.js";
import { dfn, h } from "../../ui/dom.js";
import { button, controls, rangeField, selectField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";
import { modelOfNg, prevsOf, zeroNaN } from "./ngram-lab.js";

const sum = (v) => v.reduce((a, b) => a + b, 0);

export function buildSmoothing(body, env, ng) {
  const { ctx } = env;
  const fig = env.visual(body, "smoothing", {
    title: "Smoothing: moving probability to unseen pairs",
    caption: `${dfn("add-k smoothing")} adds k to every count: P = (count + k) / (C(previous) + k·V). k = 0 is MLE, k = 1 is ${dfn("laplace smoothing", "Laplace")}. Under MLE, a word that never starts a bigram has C(previous) = 0, so its MLE row is not defined and the table draws it as 0; any k > 0 gives it real values.`,
  });

  const kF = rangeField("Smoothing k", { min: 0, max: 3, step: 0.05, value: ng.get().k, show: (v) => v.toFixed(2) }, (k) => ng.set({ k }));
  const ctxSel = selectField("Previous word", [], "", (v) => ng.set({ ctx: v }));
  const presets = h(
    "div",
    { class: "ctl-row", role: "group", "aria-label": "Smoothing presets" },
    button("MLE (k = 0)", () => ng.set({ k: 0 })),
    button("Laplace (k = 1)", () => ng.set({ k: 1 })),
  );
  const dl = h("dl", { class: "st-values" });
  const mleEl = h("div", { class: "plot-slot" });
  const smEl = h("div", { class: "plot-slot" });
  const tableEl = h("div", { class: "plot-slot" });
  fig.append(
    controls(kF.el, ctxSel.el, presets),
    h("div", { class: "lab-grid" }, h("div", {}, h("h4", { class: "mini-h" }, "MLE: P(next | previous word)"), mleEl), h("div", {}, h("h4", { class: "mini-h" }, "Smoothed: P(next | previous word)"), smEl)),
    dl,
    h("h4", { class: "mini-h" }, "Smoothed probability table: each row adds up to 1"),
    tableEl,
  );

  let bars = null;
  let table = null;
  function render(s) {
    const m = modelOfNg(s);
    kF.show(s.k);
    if (m.V === 0) {
      renderValues(dl, { "V (word types)": "0" });
      return;
    }
    const rows = prevsOf(m, s.boundary);
    const c = rows.includes(s.ctx) ? s.ctx : rows[0];
    ctxSel.setOptions(rows.map((w) => [w, w]), c);
    const mle = bigramRow(m, c, 0);
    const sm = bigramRow(m, c, s.k);
    const opts = { labels: m.vocab, domain: [0, 1], decimals: 3 };
    const smooth = zeroNaN([sm])[0];
    if (bars) {
      bars.mle.update(zeroNaN([mle])[0], { ...opts, title: `MLE probability of each next word after ${c}` });
      bars.sm.update(smooth, { ...opts, title: `Smoothed probability of each next word after ${c}` });
    } else {
      bars = {
        mle: ctx.plots.barChart(mleEl, zeroNaN([mle])[0], { ...opts, colorVar: "--ink-muted", title: `MLE probability of each next word after ${c}` }),
        sm: ctx.plots.barChart(smEl, smooth, { ...opts, colorVar: "--c-prob", title: `Smoothed probability of each next word after ${c}` }),
      };
    }
    const M = zeroNaN(bigramMatrix(m, rows, s.k));
    const topts = { rowLabels: rows, colLabels: m.vocab, colorVar: "--c-prob", domain: [0, 1], decimals: 4, caption: "Smoothed P(next | previous): row = previous word, column = next word" };
    if (table) table.update(M, topts);
    else table = ctx.plots.heatmap(tableEl, M, topts);

    renderValues(
      dl,
      {
        "previous word": c,
        "next words, in column order": m.vocab.join(", "),
        "C(previous), words that followed it": String(m.context.get(c) ?? 0),
        "V (word types)": String(m.V),
        "MLE P(next | previous)": mle,
        "smoothed P(next | previous)": sm,
        "row sum, smoothed": sum(sm),
        "probability moved to never-seen next words": unseenMass(m, c, s.k),
      },
      ["probability moved to never-seen next words"],
    );
  }
  ng.on(render);
  render(ng.get());
}
