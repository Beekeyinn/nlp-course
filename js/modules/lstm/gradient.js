// Gradient path: product of forget gates (LSTM cell state) against product of w * tanh' (RNN) as the gap grows.
import { gradientCurves, stepsToFall } from "../../core/lstm.js";
import { maxOf } from "../../core/num.js";
import { h, dfn, store } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { controls, rangeField } from "../../ui/forms.js";
import { fallText, fmtSci } from "./util.js";

const N = 50; // longest gap drawn
const FLOOR = -12; // log10 floor so zero-ish values stay on the plot

const log10 = (v) => Math.max(FLOOR, Math.log10(Math.max(v, 1e-300)));

export function buildGradient(body, env) {
  const st = store({ f: 0.95, w: 1, slope: 0.6, gap: 20 });
  const fig = env.visual(body, "gradient-path", {
    title: "How far back does the gradient reach?",
    caption: `The ${dfn("gradient")} from step t back to step k is a product with one factor per step between them. In an ${dfn("lstm", "LSTM")} the factor on the ${dfn("cell state")} path is the ${dfn("forget gate")} f. In a plain ${dfn("rnn", "RNN")} it is the weight w times the tanh slope. The plot shows the base-10 logarithm, so each tick down is ten times smaller. Both lines are drawn dashed: they are gradients.`,
  });
  const fF = rangeField("LSTM forget gate f at every step", { min: 0.5, max: 1, step: 0.01, value: 0.95, show: (v) => v.toFixed(2) }, (f) => st.set({ f }));
  const wF = rangeField("RNN weight w", { min: 0.2, max: 2, step: 0.05, value: 1, show: (v) => v.toFixed(2) }, (w) => st.set({ w }));
  const sF = rangeField("RNN tanh slope", { min: 0.1, max: 1, step: 0.05, value: 0.6, show: (v) => v.toFixed(2) }, (slope) => st.set({ slope }));
  const gF = rangeField("Gap t − k (steps back)", { min: 1, max: N, step: 1, value: 20, show: String }, (gap) => st.set({ gap }));
  const plotEl = h("div", { class: "plot-slot" });
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(fF.el, wF.el, sF.el, gF.el), plotEl, dl);

  let plot = null;
  function render({ f, w, slope, gap }) {
    const c = gradientCurves({ f, w, slope, n: N });
    const pts = (ys) => c.gaps.map((g, i) => [g, log10(ys[i])]);
    const series = [
      { name: "LSTM Π f", colorVar: "--c-cell", dash: true, points: pts(c.lstm) },
      { name: "RNN Π w·tanh′", colorVar: "--c-hidden", dash: true, points: pts(c.rnn) },
    ];
    const top = Math.max(1, Math.ceil(maxOf(series.flatMap((r) => r.points.map((p) => p[1])))));
    const opts = {
      xDomain: [0, N],
      yDomain: [FLOOR, top],
      xLabel: "gap t − k (steps back)",
      yLabel: "log₁₀ of the gradient factor",
      title: "Gradient factor against gap",
      marks: [
        { x: gap, y: log10(c.lstm[gap]), label: "", colorVar: "--c-cell" },
        { x: gap, y: log10(c.rnn[gap]), label: "", colorVar: "--c-hidden" },
      ],
    };
    if (!plot) plot = env.ctx.plots.linePlot(plotEl, series, opts);
    else plot.update(series, opts);
    renderValues(
      dl,
      {
        "LSTM factor per step (f)": f,
        "RNN factor per step (w · slope)": w * slope,
        [`LSTM ∂C(t)/∂C(k) at gap ${gap}`]: fmtSci(c.lstm[gap]),
        [`RNN ∂h(t)/∂h(k) at gap ${gap}`]: fmtSci(c.rnn[gap]),
        "LSTM steps until below 1%": fallText(stepsToFall(f)),
        "RNN steps until below 1%": fallText(stepsToFall(w * slope)),
      },
      [`LSTM ∂C(t)/∂C(k) at gap ${gap}`, `RNN ∂h(t)/∂h(k) at gap ${gap}`],
    );
  }
  st.on(render);
  render(st.get());
}
