import { useMemo } from "react";
import { StageFlow } from "../StageFlow.jsx";
import { StepData } from "../StepData.jsx";
import "./unrolled.css";

// Recurrent chains (RNN, BPTT, encoder-decoder, per-step cost): one Flow + In -> Out strip. Pure helpers exported for tests.

const SUBS = "₀₁₂₃₄₅₆₇₈₉";

/** 12 -> "₁₂". */
export const sub = (n) => String(n).replace(/\d/g, (d) => SUBS[d]);

/** One stage per step t = 0..n-1; make(t) -> stage; col = col0 + t. */
export const perStep = (n, make, col0 = 0) => Array.from({ length: n }, (_, t) => ({ col: col0 + t, ...make(t) }));

// Edge = {id, source, target, idle, live, at, ...route}: symbol (idle) until step `at`, then live value.
export function livePackets(edges, step) {
  return edges.map(({ idle, live, at, ...rest }) => ({ ...rest, packet: step >= at ? live : idle }));
}

// stages need `at` (first step reaching them). lit[k] = ids lit at step k. strip[k](values) -> StepData props.
export function Unrolled({ stages, edges, lit, strip, step = 0, values, animate = true, label, groups, gap = 130, rowGap = 40 }) {
  const at = Math.min(Math.max(step, 0), lit.length - 1);
  const flowEdges = useMemo(() => livePackets(edges, at), [edges, at]);
  const data = strip?.[at]?.(values);
  return (
    <div className="unrolled">
      <StageFlow stages={stages} edges={flowEdges} active={lit} groups={groups} step={at} values={values} gap={gap} rowGap={rowGap} animate={animate} label={label} />
      {data ? <StepData {...data} /> : null}
    </div>
  );
}
