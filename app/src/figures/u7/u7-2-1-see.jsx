import { StageFlow } from "../StageFlow.jsx";

// op = before step; out = live result; lines = dialog maths.
const STAGES = [
  {
    id: "sizes",
    label: "Sizes",
    op: "count the text per language (illustrative sizes)",
    out: "{{s.sizes}} of {{n.total}}",
    lines: ["{{s.names.0}}: {{n.sizes.0}}", "{{s.names.1}}: {{n.sizes.1}}", "{{s.names.2}}: {{n.sizes.2}}", "total: {{n.total}}"],
  },
  {
    id: "share",
    label: "Raw share p",
    op: "divide each by the total",
    out: "{{s.p}}",
    lines: ["{{n.sizes.0}} / {{n.total}} = {{n.p.0}}", "{{n.sizes.1}} / {{n.total}} = {{n.p.1}}", "{{n.sizes.2}} / {{n.total}} = {{n.p.2}}"],
  },
  {
    id: "power",
    label: "Power α",
    op: "raise each share to α",
    out: "{{s.pow}}",
    lines: ["α = {{n.a1}}", "{{n.p.0}} to the power {{n.a1}} = {{n.pow.0}}", "{{n.p.1}} to the power {{n.a1}} = {{n.pow.1}}", "{{n.p.2}} to the power {{n.a1}} = {{n.pow.2}}"],
  },
  {
    id: "sum",
    label: "Sum",
    op: "add the powered shares",
    out: "sum = {{n.powSum}}",
    lines: ["{{n.pow.0}} + {{n.pow.1}} + {{n.pow.2}}", "sum = {{n.powSum}}"],
  },
  {
    id: "norm",
    label: "Share q",
    op: "divide each by the sum",
    out: "{{s.q}}",
    lines: ["{{n.pow.0}} / {{n.powSum}} = {{n.q.0}}", "{{n.pow.1}} / {{n.powSum}} = {{n.q.1}}", "{{n.pow.2}} / {{n.powSum}} = {{n.q.2}}"],
  },
  {
    id: "small",
    label: "Small language",
    op: "compare before and after",
    out: "{{n.p.2}} to {{n.q.2}}",
    lines: ["before: {{n.p.2}}", "after: {{n.q.2}}", "about {{s.lift}} times as often"],
  },
];

// Packet = value handed on.
const PACKETS = ["sizes", "p", "p, powered", "sum {{n.powSum}}", "q"];

/** See-it 7.2.1: sizes to flattened shares, six stages. */
export default function See721({ step = 0, values, animate = true }) {
  return <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Flattening the sampling shares of three languages, six stages" />;
}
