// Labs 5 and 6: training energy / CO2 estimator and FLOPs = 6ND calculator. Numbers from js/core.
import { GRID_PRESETS, co2Kg, flopsPerToken, gpuHours, tokensPerParam, trainingEnergyKwh, trainingFlops } from "../../core/ethics.js";
import { dfn, h, store } from "../../ui/dom.js";
import { controls, field, rangeField, selectField, setNum } from "../../ui/forms.js";
import { fmt } from "../../ui/format.js";
import { renderValues } from "../../ui/stepper.js";
import { ENERGY_DEFAULT, FLOPS_DEFAULT } from "./data.js";
import { sci } from "./notation.js";

const preset = (id) => GRID_PRESETS.find((p) => p.id === id);

export const ASSUMPTIONS = [
  "Every GPU draws constant power for the whole run (a round number near board power, not a measurement).",
  "PUE (power usage effectiveness) multiplies the IT energy to include cooling and other overhead.",
  "Grid intensity is an annual average. Real intensity changes by hour, season and imports.",
  "One finished run only: no failed runs, tuning experiments, inference, or hardware manufacturing.",
  "Presets are illustrative round numbers for the kind of grid named. They are not measured values for any country or provider.",
];

/** Lab 5. Returns { state }. */
export function buildEnergy(body, env) {
  const { ctx } = env;
  const d = ENERGY_DEFAULT;
  const st = store({ ...d, intensity: preset(d.grid).gramsPerKwh });
  const fig = env.visual(body, "energy-lab", {
    title: "What does one training run emit?",
    caption: `${dfn("energy")} is GPUs × power × hours × ${dfn("PUE")}. ${dfn("carbon intensity", "Grid carbon intensity")} (grams of CO₂e per kWh) turns energy into emissions, so the same job gives very different totals on a hydro-heavy grid and a coal-heavy one. Presets are illustrative.`,
  });
  const set = (k) => (v) => st.set({ [k]: v });
  const intensityField = field("Grid intensity (g CO₂e per kWh)", st.get().intensity, set("intensity"), { min: 0, max: 2000, step: 10 });
  const intensityInput = intensityField.querySelector("input");
  const grid = selectField("Grid preset (sets the intensity)", GRID_PRESETS.map((p) => [p.id, p.label]), d.grid, (id) => {
    const g = preset(id).gramsPerKwh;
    setNum(intensityInput, g);
    st.set({ grid: id, intensity: g });
  });
  const dl = h("dl", { class: "st-values" });
  const chartEl = h("div", { class: "plot-slot" });
  fig.append(
    h(
      "div",
      { class: "lab-grid" },
      h(
        "div",
        { class: "lab-ed" },
        controls(
          field("GPUs", d.gpus, set("gpus"), { min: 1, max: 1000000, step: 1, integer: true }),
          field("Power per GPU (W)", d.watts, set("watts"), { min: 0, max: 2000, step: 10 }),
          field("Hours of training", d.hours, set("hours"), { min: 0, max: 100000, step: 1 }),
          field("PUE", d.pue, set("pue"), { min: 1, max: 3, step: 0.05 }),
        ),
        controls(grid.el, intensityField),
      ),
      h("div", { class: "lab-stack" }, chartEl),
    ),
    dl,
    h("p", { class: "mini-h" }, "Assumptions behind the estimate"),
    h("ul", { class: "plain assumptions" }, ...ASSUMPTIONS.map((a) => h("li", {}, a))),
  );

  let chart = null;
  function render() {
    const s = st.get();
    const kwh = trainingEnergyKwh(s);
    const kg = (g) => co2Kg(kwh, g);
    const [hy, wo, co] = GRID_PRESETS.map((p) => kg(p.gramsPerKwh));
    renderValues(
      dl,
      {
        "GPU-hours (GPUs × hours)": s.gpus * s.hours,
        "energy (kWh)": kwh,
        "CO₂e at the intensity above (kg)": kg(s.intensity),
        "CO₂e on the hydro-heavy preset (kg)": hy,
        "CO₂e on the world-average preset (kg)": wo,
        "CO₂e on the coal-heavy preset (kg)": co,
        "coal-heavy ÷ hydro-heavy": co / hy,
      },
      ["CO₂e at the intensity above (kg)"],
    );
    const vals = [hy, wo, co, kg(s.intensity)];
    const opts = { labels: ["hydro", "world", "coal", "yours"], colorVars: ["--ink-muted", "--ink-muted", "--ink-muted", "--ink"], decimals: 1, title: "CO₂e of this run in kg, by grid" };
    if (!chart) chart = ctx.plots.barChart(chartEl, vals, opts);
    else chart.update(vals, opts);
  }
  env.track(st.on(render));
  render();
  return { state: st };
}

/** Lab 6. Returns { state }. */
export function buildFlops(body, env) {
  const d = FLOPS_DEFAULT;
  const st = store({ ...d });
  const fig = env.visual(body, "flops-lab", {
    title: "How much arithmetic is a training run?",
    caption: `A dense transformer costs about 6 ${dfn("FLOPs")} per parameter per training token: roughly 2 for the forward pass and 4 for the backward pass. Multiply by parameters N and tokens D. Dividing by the speed a GPU actually sustains gives ${dfn("GPU-hours")}. This is a rule of thumb, not a measurement.`,
  });
  const set = (k) => (v) => st.set({ [k]: v });
  const dl = h("dl", { class: "st-values" });
  fig.append(
    controls(
      field("Parameters N (billions)", d.params, set("params"), { min: 0.001, max: 100000, step: 1 }),
      field("Training tokens D (billions)", d.tokens, set("tokens"), { min: 0.001, max: 1000000, step: 10 }),
      field("Peak speed per GPU (TFLOP/s)", d.peakTflops, set("peakTflops"), { min: 1, max: 10000, step: 1 }),
      rangeField("Utilisation (share of peak sustained)", { min: 10, max: 70, step: 1, value: d.mfu, show: (v) => `${v}%` }, set("mfu")).el,
    ),
    dl,
  );

  function render() {
    const s = st.get();
    const N = s.params * 1e9;
    const D = s.tokens * 1e9;
    const f = trainingFlops(N, D);
    const gh = gpuHours(f, { peakTflops: s.peakTflops, mfu: s.mfu / 100 });
    renderValues(
      dl,
      {
        "training FLOPs ≈ 6·N·D": sci(f),
        "FLOPs per training token (6N)": sci(flopsPerToken(N)),
        "tokens per parameter (D ÷ N)": tokensPerParam(N, D),
        "sustained speed per GPU (TFLOP/s)": (s.peakTflops * s.mfu) / 100,
        "GPU-hours": `${fmt(gh, 1)}`,
        "GPU-days": `${fmt(gh / 24, 1)}`,
      },
      ["training FLOPs ≈ 6·N·D"],
    );
  }
  env.track(st.on(render));
  render();
  return { state: st };
}
