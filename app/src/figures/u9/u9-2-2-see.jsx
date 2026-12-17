import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import Rows from "./rows.jsx";
import { cap } from "../../subjects/u9-shared.js";
import "./u9-2-2-intuition.css";

const LAST = 7;

// op = job before its step; out = live result; lines = dialog values.
const STAGES = [
  { id: "power", label: "Power", op: "GPUs × kW per GPU", out: "{{n.run.clusterKw}} kW", lines: ["GPUs: {{n.run.gpus}}", "One GPU: {{n.run.watts}} W = {{n.run.kwPerGpu}} kW", "{{n.run.gpus}} × {{n.run.kwPerGpu}} = {{n.run.clusterKw}} kW"] },
  { id: "hours", label: "Hours", op: "× hours run", out: "{{n.run.chipKwh}} kWh", lines: ["Hours: {{n.run.hours}}", "{{n.run.clusterKw}} × {{n.run.hours}} = {{n.run.chipKwh}} kWh"] },
  { id: "pue", label: "PUE", op: "× overhead", out: "{{n.run.kwh}} kWh", lines: ["PUE: {{n.run.pue}}", "{{n.run.chipKwh}} × {{n.run.pue}} = {{n.run.kwh}} kWh"] },
  {
    id: "carbon",
    label: "Carbon",
    op: "× grams per kWh",
    out: "{{n.grids.0.co2}} to {{n.grids.2.co2}} kg",
    lines: ["{{grids.0.name}}: {{n.run.kwh}} × {{n.grids.0.g}} / {{n.unit.kilo}} = {{n.grids.0.co2}} kg", "{{grids.1.name}}: {{n.run.kwh}} × {{n.grids.1.g}} / {{n.unit.kilo}} = {{n.grids.1.co2}} kg", "{{grids.2.name}}: {{n.run.kwh}} × {{n.grids.2.g}} / {{n.unit.kilo}} = {{n.grids.2.co2}} kg"],
  },
  { id: "compute", label: "Compute", op: "6 × N × D", out: "{{big.flops}}", lines: ["N: {{big.params}} parameters", "D: {{big.tokens}} tokens", "Tokens per parameter: {{n.scale.tokensPerParam}}", "6 × {{big.params}} × {{big.tokens}} = {{big.flops}} FLOPs"] },
  { id: "speed", label: "Speed", op: "peak × utilisation", out: "{{big.speed}}", lines: ["Peak: {{n.scale.peakTflops}} TFLOPS = {{big.peak}} FLOPs per second", "Utilisation: {{n.scale.mfu}}", "{{big.peak}} × {{n.scale.mfu}} = {{big.speed}} FLOPs per second"] },
  { id: "seconds", label: "Seconds", op: "compute / speed", out: "{{big.seconds}}", lines: ["{{big.flops}} / ({{big.speed}}) = {{big.seconds}} seconds"] },
  { id: "gpuhours", label: "GPU-hours", op: "seconds per hour", out: "{{n.scale.hoursWhole}}", lines: ["{{big.seconds}} / {{n.unit.hour}} ≈ {{n.scale.hoursWhole}} GPU-hours"] },
];

// Packet = what the box hands on.
const PACKETS = ["kW", "kWh", "kWh drawn", "N and D, new inputs","FLOPs", "FLOPs per second", "seconds"];

// Row shown from its step; keeps height before.
const ENERGY = [
  { id: "Power", from: 0, text: (n) => `${n.run.gpus} × ${n.run.kwPerGpu} kW = ${n.run.clusterKw} kW` },
  { id: "Chip energy", from: 1, text: (n) => `${n.run.clusterKw} kW × ${n.run.hours} hours = ${n.run.chipKwh} kWh` },
  { id: "Energy drawn", from: 2, text: (n) => `${n.run.chipKwh} kWh × PUE ${n.run.pue} = ${n.run.kwh} kWh` },
];
const COMPUTE = [
  { id: "Compute", from: 4, text: (n, v) => `6 × ${v.big.params} × ${v.big.tokens} = ${v.big.flops} FLOPs` },
  { id: "Speed reached", from: 5, text: (n, v) => `${v.big.peak} × ${n.scale.mfu} = ${v.big.speed} FLOPs per second` },
  { id: "Time", from: 6, text: (n, v) => `${v.big.flops} / (${v.big.speed}) = ${v.big.seconds} seconds` },
  { id: "GPU-hours", from: 7, text: (n, v) => `${v.big.seconds} / ${n.unit.hour} ≈ ${n.scale.hoursWhole} GPU-hours` },
];

function StepRows({ rows, at, v, label }) {
  return <Rows label={label} items={rows.map((r) => ({ id: r.id, words: r.text(v.n, v), wait: at < r.from }))} />;
}

/** See-it for 9.2.2: one run through energy and carbon, then through compute and GPU-hours, with the worked sums drawn beneath the flow. */
export default function See922({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  // Panel 0 energy rows (steps 0-2), 1 carbon bars (3), 2 compute rows (4-7).
  const panel = at <= 2 ? 0 : at === 3 ? 1 : 2;
  const on = (k) => ({ "data-on": panel === k ? "" : undefined, "aria-hidden": panel === k ? undefined : "true" });
  const bars = v.grids.map((g, i) => ({ label: `${cap(g.name)} grid, ${g.g} g per kWh`, value: g.co2, text: `${v.n.grids[i].co2} kg` }));

  return (
    <div className="u922-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="One training run from GPUs to carbon, then to GPU-hours, eight stages" />
      <p className="u922-hint">The run, the grids and the model size are an illustrative example.</p>
      {/* Sizer: all panels in one cell, so height never changes. */}
      <div className="u922-panels">
        <div className="u922-panel" {...on(0)}>
          <StepRows rows={ENERGY} at={at} v={v} label="Energy so far" />
        </div>
        <div className="u922-panel" {...on(1)}>
          <ValueBars groups={[{ bars }]} label="Carbon of the same energy on three grids" animate={animate} />
        </div>
        <div className="u922-panel" {...on(2)}>
          <StepRows rows={COMPUTE} at={at} v={v} label="Compute so far" />
        </div>
      </div>
    </div>
  );
}
