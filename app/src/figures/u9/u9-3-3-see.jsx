import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import Rows from "./rows.jsx";
import { cap } from "../../subjects/u9-shared.js";
import "./u9-3-3-intuition.css";

const LAST = 5;

// op = job before its step; out = live result; lines = dialog values.
const STAGES = [
  { id: "rated", label: "Rated", op: "collect the answers", out: "{{total}} answers", lines: ["Rated answers: {{total}}"] },
  { id: "split", label: "Split", op: "sort by task type", out: "{{byType.0.total}} and {{byType.1.total}}", lines: ["{{byType.0.name}}: {{byType.0.total}}", "{{byType.1.name}}: {{byType.1.total}}", "{{byType.0.total}} + {{byType.1.total}} = {{total}}"] },
  { id: "count", label: "Count", op: "count the helpful", out: "{{byType.0.helpful}} and {{byType.1.helpful}}", lines: ["{{byType.0.name}}: {{byType.0.helpful}} helpful", "{{byType.1.name}}: {{byType.1.helpful}} helpful", "{{byType.0.helpful}} + {{byType.1.helpful}} = {{helpful}}"] },
  { id: "rate", label: "Rate", op: "helpful / rated", out: "{{n.byType.0.rate}} and {{n.byType.1.rate}}", lines: ["{{byType.0.name}}: {{byType.0.helpful}} / {{byType.0.total}} = {{n.byType.0.rate}}", "{{byType.1.name}}: {{byType.1.helpful}} / {{byType.1.total}} = {{n.byType.1.rate}}"] },
  { id: "pool", label: "Pool", op: "all helpful / all rated", out: "{{n.overall}}", lines: ["{{helpful}} / {{total}} = {{n.overall}}"] },
  { id: "report", label: "Report", op: "give both", out: "{{n.overall}} and {{n.byType.1.rate}}", lines: ["Overall: {{n.overall}}", "{{byType.1.name}}: {{n.byType.1.rate}}"] },
];

// Packet = what the box hands on.
const PACKETS = ["answers", "counts", "helpful counts", "rates", "overall rate"];

// Row shown from its step; keeps its height before.
const ROWS = [
  { id: "Rated", from: 0, text: (v) => `${v.total} answers` },
  { id: "By type", from: 1, text: (v) => `${v.byType[0].total} ${v.byType[0].name}, ${v.byType[1].total} ${v.byType[1].name}` },
  { id: "Helpful", from: 2, text: (v) => `${v.byType[0].helpful} ${v.byType[0].name}, ${v.byType[1].helpful} ${v.byType[1].name}` },
  { id: "Rates", from: 3, text: (v) => `${v.n.byType[0].rate} ${v.byType[0].name}, ${v.n.byType[1].rate} ${v.byType[1].name}` },
  { id: "Pooled", from: 4, text: (v) => `${v.helpful} / ${v.total} = ${v.n.overall}` },
  { id: "Report", from: 5, text: (v) => `overall ${v.n.overall}; ${v.byType[1].name} ${v.n.byType[1].rate}` },
];

/** See-it for 9.3.3: the rated answers split by task type, counted, rated and pooled, with the worked sums and both rates drawn beneath the flow. */
export default function See933({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const bars = [
    ...v.byType.map((t, i) => ({ label: `${cap(t.name)} rate`, value: t.rate, text: v.n.byType[i].rate })),
    { label: "Overall rate, counts pooled", value: v.overall, text: v.n.overall, mark: "overall" },
  ];
  const last = at >= LAST;

  return (
    <div className="u933-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="Rating an assistant by task type, six stages" />
      <p className="u933-hint">The task types and the counts are illustrative.</p>
      {/* Rows and bars both stay in the DOM and keep their space until their step, so the height never changes. */}
      <Rows label="Worked sums so far" items={ROWS.map((r) => ({ id: r.id, words: r.text(v), wait: at < r.from }))} />
      <div className="u933-bars" data-wait={last ? undefined : ""} aria-hidden={last ? undefined : "true"}>
        <ValueBars groups={[{ bars }]} max={1} label="Helpful rate of each task type and the overall rate, on a scale from 0 to 1" animate={animate} />
      </div>
    </div>
  );
}
