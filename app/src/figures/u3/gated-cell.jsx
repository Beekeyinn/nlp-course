import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./gated-cell.css";

const lit = (item, step) => item.on?.includes(step);

// Packet label before its arrow's step: the name only ("f = {{x}}" -> "f"), so no value shows early.
const nameOf = (packet) => packet.split("{{")[0].replace(/\s*=\s*$/, "").trim() || undefined;

/**
 * Drawing of a recurrent cell (LSTM, GRU) or a chain of links, shared by 3.3.x See-its.
 * spec.stages: {id, label, sub, x, y, height, on: [steps it is active], at (step it appears; default first on),
 *   body: {lines} | (values, step) => {lines}, title, lines (dialog maths)}
 * spec.edges: {id, source, target, packet, early?, on, route, fromSide, toSide, lift}; spec.groups: [{id, label, nodeIds}]
 * wrap={false}: one canonical shape, never cut into bands (LSTM and GRU, D42).
 * spec.data[step]: {input, output} = [{name, value}] with {{key}} templates for the In -> Out strip.
 */
export function GatedCell({ spec, step = 0, values, animate = true, wrap = true, label }) {
  const { stages, edges, groups, data } = spec;
  const steps = data.length;
  const at = Math.min(Math.max(step, 0), steps - 1);

  const flow = useMemo(
    () => ({
      stages: stages.map((s) => ({
        id: s.id,
        label: s.label,
        sub: s.sub,
        x: s.x,
        y: s.y,
        height: s.height,
        title: s.title,
        lines: s.lines,
        at: s.at ?? Math.min(...s.on),
        body: typeof s.body === "function" ? s.body(values, at) : s.body,
      })),
      // slot = the full packet: the chip shows the bare name early, but layout reserves the full width, so no step moves a box.
      // early: null = no chip before the arrow's step (a bare name would only repeat the same words on every arrow).
      edges: edges.map(({ on, packet, early, ...e }) => {
        const live = packet === undefined || at >= Math.min(...on);
        return { ...e, packet: live ? packet : early === undefined ? nameOf(packet) : early ?? undefined, slot: packet };
      }),
      active: Array.from({ length: steps }, (_, k) => [...stages, ...edges].filter((it) => lit(it, k)).map((it) => it.id)),
    }),
    [stages, edges, steps, values, at],
  );

  const strip = data[at];
  const items = (list) => list?.map((it) => ({ name: it.name, value: fill(it.value, values) }));

  return (
    <div className="gated-cell">
      <StageFlow {...flow} groups={groups} step={at} values={values} animate={animate} wrap={wrap} label={label} />
      <StepData input={items(strip.input)} output={items(strip.output)} />
    </div>
  );
}
