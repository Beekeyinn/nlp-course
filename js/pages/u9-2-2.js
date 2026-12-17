// 9.2.2 Environmental impact of training: energy, carbon on three grids, 6ND compute, ways to cut the footprint.
import { fmt } from "../ui/format.js";
import { costFacts, costFigure } from "../units/u9/figures/safety.js";
import { examFrom, mountSubject, theoryPart } from "../units/u9/kit.js";
import { oldTheory } from "../units/u9/parts.js";
import { subject } from "../units/u9/text/u9-2-2.js";

export const css = true;

const grouped = (x, d = 2) => Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
// 4.2e+22 -> mantissa "4.2", exponent 22
const sci = (x, d = 1) => {
  const [m, e] = x.toExponential(d).split("e");
  return { m, e: Number(e) };
};
// TeX for a bullet (rendered as KaTeX): 4.2 \times 10^{22}; mantissa 1 drops to 10^{22}
const tex = (x, d = 1) => {
  const { m, e } = sci(x, d);
  return Number(m) === 1 ? `10^{${e}}` : `${m} \\times 10^{${e}}`;
};
// plain text for an exam answer (no KaTeX there): 4.2 × 10²²
const plain = (x, d = 1) => {
  const { m, e } = sci(x, d);
  const up = [...String(e)].map((ch) => SUP[ch]).join("");
  return Number(m) === 1 ? `10${up}` : `${m} × 10${up}`;
};

export function mount(root, ctx) {
  const f = costFacts();
  const { run, grids, scale } = f;
  const [hydro, world, coal] = grids;
  const points = {
    1: () => [
      `${fmt(run.gpus, 0)} GPUs at ${fmt(run.watts, 0)} W for ${fmt(run.hours, 0)} hours with PUE ${fmt(run.pue, 1)}: ${fmt(run.gpus, 0)} × ${fmt(run.watts / 1000, 1)} × ${fmt(run.hours, 0)} × ${fmt(run.pue, 1)} = ${grouped(f.energy)} kWh.`,
      `Hydro-heavy grid (${fmt(hydro.gramsPerKwh, 0)} g/kWh): ${grouped(f.co2[0])} kg of CO₂.`,
      `World average (${fmt(world.gramsPerKwh, 0)}): ${grouped(f.co2[1])} kg.`,
      `Coal-heavy grid (${fmt(coal.gramsPerKwh, 0)}): ${grouped(f.co2[2])} kg, a factor of ${fmt(f.ratio, 0)} above the hydro-heavy grid.`,
    ],
    2: () => [
      "For a dense transformer, training needs about 6 × N × D floating-point operations for N parameters and D tokens.",
      `A ${fmt(scale.params / 1e9, 0)}-billion-parameter model on ${fmt(scale.tokens / 1e12, 0)} trillion tokens needs $6 \\times ${tex(scale.params, 0)} \\times ${tex(scale.tokens, 0)} = ${tex(f.flops)}$ FLOPs.`,
      `At ${fmt(scale.peakTflops, 0)} TFLOPS peak and ${fmt(100 * scale.mfu, 0)} percent utilisation, that is about ${grouped(f.hours, 0)} GPU-hours.`,
    ],
  };
  const fe = f.fineEnergy;
  const [fc0, fc1] = f.fineCo2;
  const live = {
    0: {
      0: () => ({ answer: `E = ${fmt(f.fine.gpus, 0)} × ${fmt(f.fine.watts / 1000, 1)} × ${fmt(f.fine.hours, 0)} × ${fmt(f.fine.pue, 1)} = ${grouped(fe, 0)} kWh.`, check: { label: "Energy in kWh (1 number)", expected: fe, steps: ["GPUs × kW per GPU × hours × PUE."] } }),
      1: () => ({
        answer: `${fmt(hydro.gramsPerKwh, 0)} g/kWh: ${grouped(fe, 0)} × ${fmt(hydro.gramsPerKwh, 0)} / 1000 = ${grouped(fc0)} kg. ${fmt(coal.gramsPerKwh, 0)} g/kWh: ${grouped(fe, 0)} × ${fmt(coal.gramsPerKwh, 0)} / 1000 = ${grouped(fc1, 1)} kg.`,
        check: { label: "kg of CO₂ on the clean grid, then on the coal-heavy grid (2 numbers)", expected: [fc0, fc1], tol: 0.01, steps: ["kWh × g per kWh / 1000."] },
      }),
      2: () => ({ answer: `The same energy gives a footprint more than ${fmt(Math.floor(fc1 / fc0), 0)} times larger on the dirtier grid (${grouped(fc1, 1)} / ${grouped(fc0)} = ${fmt(fc1 / fc0, 1)}), so where and when you train matters.` }),
    },
    1: {
      0: () => ({ answer: `C = 6 × ${plain(scale.params, 0)} × ${plain(scale.tokens, 0)} = ${plain(f.flops)} FLOPs.` }),
      1: () => ({
        answer: `${plain(f.flops)} / (${fmt(scale.peakTflops, 0)} × 10¹² × ${fmt(scale.mfu, 1)}) = ${plain(f.hours * 3600, 3)} seconds, which is ${grouped(f.hours, 0)} GPU-hours.`,
        check: { label: "GPU-hours (1 number)", expected: f.hours, tol: 1, steps: ["Speed achieved = peak × utilisation.", "Seconds = FLOPs / speed; divide by 3600."] },
      }),
    },
  };
  mountSubject(root, ctx, subject, "Training costs energy first and carbon second. Multiply GPUs, power, hours and PUE for kWh, then the grid's grams per kWh for kilograms of CO₂.", [theoryPart(oldTheory(subject), costFigure, { points }), examFrom(subject, live)]);
}
