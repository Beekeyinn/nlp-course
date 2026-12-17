// 9.2.2 binding. Takes loaded text subject. Raw numbers top level; f = 4 dp strings, n = trimmed strings, big = scientific strings.
// Numbers from js/core. Stages = same core call, other inputs; checked against whole.
import { co2Kg, gpuHours, tokensPerParam, trainingEnergyKwh, trainingFlops } from "../../../js/core/ethics.js";
import { fmtTree } from "./fmt-tree.js";
import { sciText, trim4 as plain } from "./u9-shared.js";

const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const EPS = 1e-9;

// 4.2e22, d 1 -> "4.2 × 10²²". Mantissa 1 -> "10¹²".
function big(x, d) {
  const { mantissa, exponent } = sciText(x, d);
  const up = [...exponent].map((ch) => SUP[ch]).join("");
  return Number(mantissa) === 1 ? `10${up}` : `${mantissa} × 10${up}`;
}

// Energy in stages: kW per GPU, kW all, kWh before PUE, kWh drawn.
function energy({ gpus, watts, hours, pue }) {
  const kwPerGpu = trainingEnergyKwh({ gpus: 1, watts, hours: 1, pue: 1 });
  const clusterKw = trainingEnergyKwh({ gpus, watts, hours: 1, pue: 1 });
  const chipKwh = trainingEnergyKwh({ gpus, watts, hours, pue: 1 });
  const kwh = trainingEnergyKwh({ gpus, watts, hours, pue });
  if (Math.abs(chipKwh * pue - kwh) > EPS * kwh) throw new Error(`u9-2-2: staged energy ${chipKwh * pue} differs from ${kwh}`);
  return { gpus, watts, hours, pue, kwPerGpu, clusterKw, chipKwh, kwh };
}

export function bind(subject) {
  const D = subject.data;
  const run = energy(D.run);
  const grids = D.grids.map((g) => ({ name: g.name, g: g.gramsPerKwh, co2: co2Kg(run.kwh, g.gramsPerKwh) }));
  const [hydro, , coal] = grids;
  const ratio = coal.co2 / hydro.co2;

  // Exam run: cleanest and dirtiest grid.
  const fineRun = energy(D.fineTune);
  const fineG = [D.grids[0].gramsPerKwh, D.grids[2].gramsPerKwh];
  const fineCo2 = fineG.map((g) => co2Kg(fineRun.kwh, g));
  const fineRatio = fineCo2[1] / fineCo2[0];
  const fine = { ...fineRun, g: fineG, co2: fineCo2, ratio: fineRatio, floorRatio: Math.floor(fineRatio) };

  // 6ND, speed, seconds, GPU-hours. Seconds checked vs core GPU-hours.
  const S = D.scale;
  const flops = trainingFlops(S.params, S.tokens);
  const hours = gpuHours(flops, { peakTflops: S.peakTflops, mfu: S.mfu });
  const peak = S.peakTflops * 1e12;
  const speed = peak * S.mfu;
  const seconds = flops / speed;
  const unit = { kilo: 1000, hour: 3600 };
  if (Math.abs(seconds / unit.hour - hours) > EPS * hours) throw new Error(`u9-2-2: ${seconds} s is not ${hours} GPU-hours`);
  const scale = { ...S, flops, tokensPerParam: tokensPerParam(S.params, S.tokens), speed, seconds, hours, hoursWhole: Math.round(hours) };

  // Check compute: alt run, one mistake per wrong option.
  const A = D.altRun;
  const alt = energy(A);
  alt.co2 = co2Kg(alt.kwh, A.gramsPerKwh);
  alt.noPue = co2Kg(alt.chipKwh, A.gramsPerKwh);
  alt.unconverted = co2Kg(alt.kwh * unit.kilo, A.gramsPerKwh);

  const raw = {
    run,
    grids,
    ratio,
    ratioWhole: Math.round(ratio),
    fine,
    scale,
    unit,
    alt,
    ranges: D.ranges,
    exEnergy: fine.kwh,
    exCo2: fine.co2,
    exHours: hours,
  };

  const bigText = {
    params: big(S.params, 0),
    tokens: big(S.tokens, 0),
    flops: big(flops, 1),
    peak: big(peak, 2),
    speed: big(speed, 3),
    seconds: big(seconds, 4),
  };

  return {
    values: { ...raw, f: fmtTree(raw), n: fmtTree(raw, { format: plain }), big: bigText },
    compute: {
      input: { gpus: A.gpus, watts: A.watts, hours: A.hours, pue: A.pue, gramsPerKwh: A.gramsPerKwh },
      options: [alt.kwh, alt.noPue, alt.co2, alt.unconverted],
      optionKeys: ["kwh", "noPue", "co2", "unconverted"],
      labels: { gpus: "GPUs", watts: "watts per GPU", hours: "hours", pue: "PUE", gramsPerKwh: "grams of CO₂ per kWh" },
    },
  };
}
