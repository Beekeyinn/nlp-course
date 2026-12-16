import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { boxSize } from "../Flow.jsx";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./fam-shared.css"; // .fam wrapper, shared with the family See-it figures

const call = (v, values) => (typeof v === "function" ? v(values) : v);

// Stages in one row. op shows before the step, out after; body (grid and lines) shows once reached; lines = dialog text.
// Grid cells are strings already printed by bind, so StageFlow does not round them again.
const STAGES = [
  {
    id: "pair",
    label: "Training pair",
    op: "take one pair",
    out: "{{nWords}} words in two parts",
    width: 210,
    body: { lines: ["instruction: {{s.instruction}}", "response: {{s.response}}"] },
    lines: ["Instruction: {{s.instruction}}", "Response: {{s.response}}"],
  },
  {
    id: "tpl",
    label: "Chat template",
    op: "add role tokens",
    out: "{{nAll}} tokens",
    body: (v) => ({ grid: v.rows.map((r) => [r.word, r.side]), gridLabel: "Tokens and the side each one is on" }),
    lines: ["Tokens: {{s.template}}"],
  },
  {
    id: "mask",
    label: "Loss mask",
    op: "set 0 or 1 per token",
    out: "{{nResp}} ones, {{nPrompt}} zeros",
    body: (v) => ({ grid: v.rows.map((r) => [r.word, String(r.mask)]), gridLabel: "Tokens and their mask value" }),
    lines: ["Mask: {{s.maskPairs}}"],
  },
  {
    id: "loss",
    label: "Loss on response tokens",
    op: "minus ln p where mask is 1",
    out: "mean = {{f.meanResp}}",
    body: (v) => ({
      lines: ["sum {{f.sumResp}} over {{nResp}} tokens"],
      grid: v.rows.map((r, i) => [r.word, v.f.rows[i].p, r.mask === 1 ? v.f.rows[i].loss : "left out"]),
      gridLabel: "Tokens, their probability and their loss",
    }),
    lines: ["Sum of the response losses: {{f.sumResp}}", "Mean over {{nResp}} tokens: {{f.meanResp}}"],
  },
  {
    id: "update",
    label: "Weight update",
    op: "change the weights",
    out: "new values, same shapes",
    body: { lines: ["loss in: {{f.meanResp}}"] },
    lines: ["Mean loss in: {{f.meanResp}}", "Weights out: new values, same shapes."],
  },
];

// Packet on each arrow = shape or value that travels. The loop edge carries the next pair back to the start.
const edge = (a, b, packet) => ({ id: `${a}-${b}`, source: a, target: b, packet });
const EDGES = [
  edge("pair", "tpl", "words: 1×{{nWords}}"),
  edge("tpl", "mask", "tokens: 1×{{nAll}}"),
  edge("mask", "loss", "mask: 1×{{nAll}}"),
  edge("loss", "update", "loss: {{f.meanResp}}"),
  { id: "again", source: "update", target: "pair", route: "loop", packet: "next pair" },
];

// Ids lit per step: the box, the arrow into it, and the loop arrow on the last step.
const ACTIVE = [["pair"], ["pair-tpl", "tpl"], ["tpl-mask", "mask"], ["mask-loss", "loss"], ["loss-update", "update", "again"]];

// Real size of a stage as StageFlow draws it, so the boxes centre on one line and the straight arrows run level.
const sizeOf = (s, v) => {
  const b = call(s.body, v);
  return boxSize({ label: s.label, op: fill(s.op, v), out: fill(s.out, v), lines: b?.lines?.map((l) => fill(l, v)), grid: b?.grid, width: s.width });
};

function place(v) {
  const sizes = STAGES.map((s) => sizeOf(s, v));
  const high = Math.max(...sizes.map((z) => z.h));
  return STAGES.map((s, i) => ({ ...s, y: (high - sizes[i].h) / 2 }));
}

const item = (name, value) => ({ name, value });

// In and Out strip per step: strings from bind, so nothing is rounded twice.
function dataAt(step, v) {
  const { s, f } = v;
  const tokens = item("Tokens", s.template);
  const mask = item("Mask", s.maskRow);
  const losses = item("Response losses", v.resp.map((_, i) => f.resp[i].loss).join(", "));
  return [
    { input: [], output: [item("Instruction", s.instruction), item("Response", s.response)] },
    { input: [item("Instruction", s.instruction), item("Response", s.response)], output: [tokens] },
    { input: [tokens], output: [mask] },
    { input: [mask, item("Response probabilities", s.respProbs)], output: [losses, item("Mean loss", f.meanResp)] },
    { input: [item("Mean loss", f.meanResp)], output: [item("Weights", "new values, same shapes"), item("Next", "the next training pair")] },
  ][step];
}

/** See-it figure for 5.3.1: one instruction and response pair through template, mask, loss and update, then back to the next pair (5 steps). */
export default function See531({ step = 0, values, animate = true }) {
  const stages = useMemo(() => place(values), [values]);
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  const label = "One instruction and response pair through the loss mask";
  return (
    <div className="fam">
      <StageFlow stages={stages} edges={EDGES} active={ACTIVE} step={step} values={values} animate={animate} label={label} />
      <StepData label={`${label}: data at this step`} {...dataAt(at, values)} />
    </div>
  );
}
