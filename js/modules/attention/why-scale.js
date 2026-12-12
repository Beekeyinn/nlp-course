// Why divide by sqrt(d_k): seeded sampling demo, then softmax Jacobian with a gap slider.
import { histogram, saturationDemo, softmax, softmaxGapCurve, softmaxJacobian } from "../../core/attention.js";
import { maxOf } from "../../core/num.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, rangeField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

const PEAK = 0.25; // max of a(1-a): the best case for gradient flow

function buildSampling(body, env) {
  const { linePlot, barChart } = env.ctx.plots;
  const st = store({ exp: 6, seed: 1 });
  const fig = env.visual(body, "sqrt-dk-sampling", {
    title: "Why divide by √d_k? Sample it",
    caption: `Random query and keys, every number with mean 0 and ${dfn("variance")} 1. Same draws in both columns. Raw scores spread out as d_k grows, which pushes ${dfn("softmax")} into ${dfn("saturation")}.`,
  });
  const dkField = rangeField("Key width d_k", { min: 0, max: 8, step: 1, value: st.get().exp, show: (e) => String(2 ** e) }, (exp) => st.set({ exp }));
  const again = h("button", { type: "button", class: "btn", onclick: () => st.set({ seed: st.get().seed + 1 }) }, "Resample");
  const slot = () => h("div", { class: "plot-slot" });
  const [hRaw, hScaled, bRaw, bScaled] = [slot(), slot(), slot(), slot()];
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(dkField.el, again), h("div", { class: "lab-grid" }, hRaw, hScaled, bRaw, bScaled), dl);

  let plots = null;
  function render(s) {
    const dk = 2 ** s.exp;
    const d = saturationDemo(dk, { seed: s.seed });
    const lim = 3.5 * Math.sqrt(dk); // same x-range for both: the scaled spike shows how much narrower it is
    const series = (name, colorVar, dash, stat) => {
      const pts = histogram(stat.dots, -lim, lim, 41);
      return { series: [{ name, colorVar, dash, points: pts }], opts: { xDomain: [-lim, lim], yDomain: [0, maxOf(pts.map((p) => p[1])) * 1.1], xLabel: "score value", yLabel: "density", title: name } };
    };
    const a = series("raw q·k", "--ink-muted", true, d.raw);
    const b = series("q·k ÷ √d_k", "--c-attn", false, d.scaled);
    const rowOpts = (title) => ({ labels: d.raw.firstWeights.map((_, i) => String(i + 1)), colorVar: "--c-attn", domain: [0, 1], decimals: 2, title });
    if (!plots) {
      plots = {
        a: linePlot(hRaw, a.series, a.opts),
        b: linePlot(hScaled, b.series, b.opts),
        c: barChart(bRaw, d.raw.firstWeights, rowOpts("Softmax of raw scores")),
        d: barChart(bScaled, d.scaled.firstWeights, rowOpts("Softmax of scaled scores")),
      };
    } else {
      plots.a.update(a.series, a.opts);
      plots.b.update(b.series, b.opts);
      plots.c.update(d.raw.firstWeights, rowOpts("Softmax of raw scores"));
      plots.d.update(d.scaled.firstWeights, rowOpts("Softmax of scaled scores"));
    }
    renderValues(
      dl,
      {
        "d_k": String(dk),
        "Var(q·k), raw": d.raw.variance,
        "Var(q·k), scaled": d.scaled.variance,
        "largest weight, raw (mean)": d.raw.meanMax,
        "largest weight, scaled (mean)": d.scaled.meanMax,
        "gradient size, raw (mean)": d.raw.meanGrad,
        "gradient size, scaled (mean)": d.scaled.meanGrad,
      },
      ["Var(q·k), raw", "Var(q·k), scaled"],
    );
  }
  st.on(render);
  render(st.get());
}

function buildJacobian(body, env) {
  const { linePlot, matrixView } = env.ctx.plots;
  const st = store({ gap: 3 });
  const fig = env.visual(body, "softmax-jacobian", {
    title: "Softmax gradient vanishes when one score wins",
    caption: `Two scores, z₁ and z₂. Slide the gap z₁ − z₂ and watch the ${dfn("gradient")} ∂a₁/∂z₁ = a₁(1 − a₁) collapse. The table is the softmax ${dfn("jacobian")}; a near-zero slope is a ${dfn("vanishing gradient")}.`,
  });
  const gapField = rangeField("Gap z₁ − z₂", { min: 0, max: 12, step: 0.1, value: 3, show: (v) => v.toFixed(1) }, (gap) => st.set({ gap }));
  const plotEl = h("div", { class: "plot-slot" });
  const matEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(gapField.el), h("div", { class: "lab-grid" }, plotEl, h("div", {}, matEl, dl)));
  const curve = softmaxGapCurve(12);
  let plot = null;
  let mat = null;
  function render({ gap }) {
    const a = softmax([gap, 0]);
    const J = softmaxJacobian(a);
    const series = [
      { name: "a₁", colorVar: "--c-attn", points: curve.a },
      { name: "∂a₁/∂z₁", colorVar: "--c-grad", dash: true, points: curve.grad },
    ];
    const opts = { xDomain: [0, 12], yDomain: [0, 1], xLabel: "gap z₁ − z₂", title: "Weight and gradient against the gap", marks: [{ x: gap, y: J[0][0], label: "now", colorVar: "--c-grad" }] };
    const mOpts = { colorVar: "--c-grad", negVar: "--c-grad", decimals: 4, rowLabels: ["a₁", "a₂"], colLabels: ["∂z₁", "∂z₂"], caption: "Softmax Jacobian" };
    if (!plot) {
      plot = linePlot(plotEl, series, opts);
      mat = matrixView(matEl, J, mOpts);
    } else {
      plot.update(series, opts);
      mat.update(J, mOpts);
    }
    renderValues(dl, { "weights a": a, "∂a₁/∂z₁": J[0][0], "share of the best-case gradient": J[0][0] / PEAK }, ["∂a₁/∂z₁"]);
  }
  st.on(render);
  render(st.get());
}

export function buildWhyScale(body, env) {
  buildSampling(body, env);
  buildJacobian(body, env);
}
