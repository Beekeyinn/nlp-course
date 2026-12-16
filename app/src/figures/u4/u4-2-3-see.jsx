import { useMemo } from "react";
import { StageFlow } from "../StageFlow.jsx";
import { lit, sizeOf } from "./transformer-block.jsx";

const GAP = 96; // fits "q,k,v: 1×1" beside the arrow
const ROW_GAP = 32;

// One head's four boxes. h = 0 or 1: reads q3Heads.h, head output z. Lane = row h. lines = the box's maths for the dialog.
const lane = (h) => {
  const n = h + 1;
  const g = `q3Heads.${h}`;
  const out = h === 0 ? "head1" : "head2";
  return [
    {
      id: `p${n}`,
      label: `Head ${n}: project`,
      col: 1,
      row: h,
      at: 0,
      op: "x · weights",
      out: "q, k, v",
      title: `Head ${n}: project`,
      body: { lines: [`q = {{${g}.q}}`, `k = {{${g}.k}}`, `v = {{${g}.v}}`] },
      lines: [
        String.raw`$\q{q}$ = {{x}}·{{heads.${h}.wq}} = {{${g}.q}}`,
        String.raw`$\k{k}$ = {{x}}·{{heads.${h}.wk}} = {{${g}.k}}`,
        String.raw`$\v{v}$ = {{x}}·{{heads.${h}.wv}} = {{${g}.v}}`,
      ],
    },
    {
      id: `s${n}`,
      label: `Head ${n}: score`,
      col: 2,
      row: h,
      at: 1,
      op: "q · k",
      out: `s = {{${g}.score}}`,
      title: `Head ${n}: score`,
      lines: [String.raw`$\q{q}\cdot\k{k}$ = {{${g}.q}}·{{${g}.k}} = {{${g}.score}}`],
    },
    {
      id: `a${n}`,
      label: `Head ${n}: softmax`,
      col: 3,
      row: h,
      at: 2,
      op: "one score",
      out: `a = {{${g}.weight}}`,
      title: `Head ${n}: softmax`,
      lines: [String.raw`softmax([{{${g}.score}}]) = $e^{{{${g}.score}}}$ / $e^{{{${g}.score}}}$ = {{${g}.weight}}`],
    },
    {
      id: `z${n}`,
      label: `Head ${n}: blend`,
      col: 4,
      row: h,
      at: 3,
      op: "a · v",
      out: `z = {{${out}}}`,
      title: `Head ${n}: blend`,
      lines: [String.raw`{{${g}.weight}}·$\v{v}$ = {{${g}.weight}}·{{${g}.v}} = {{${out}}}`],
    },
  ];
};

const chain = (n) => [
  { id: `x-p${n}`, source: "x", target: `p${n}`, packet: "x: 1×1", at: 0 },
  { id: `p-s${n}`, source: `p${n}`, target: `s${n}`, packet: "q,k,v: 1×1", at: 1 },
  { id: `s-a${n}`, source: `s${n}`, target: `a${n}`, packet: "s: 1×1", at: 2 },
  { id: `a-z${n}`, source: `a${n}`, target: `z${n}`, packet: "a: 1×1", at: 3 },
  { id: `z-c${n}`, source: `z${n}`, target: "cat", packet: "z: 1×1", at: 4 },
];
const EDGES = [...chain(1), ...chain(2)];

/** See-it figure for 4.2.3: two head lanes (project, score, softmax, blend) side by side, merging in Concatenate. */
export default function See423({ step = 0, values, animate = true }) {
  const stages = useMemo(() => {
    const lanes = [...lane(0), ...lane(1)];
    // x and Concatenate sit on the line between the two lanes.
    const hp = Math.max(...lanes.filter((s) => s.id[0] === "p").map((s) => sizeOf(s, values).h));
    const y = (2 * hp + ROW_GAP) / 2 - 32;
    const x = {
      id: "x",
      label: "Input x",
      col: 0,
      row: 0,
      y,
      at: 0,
      op: "one token",
      out: "x = {{x}}",
      title: "Input x",
      lines: [String.raw`Both heads read the same $x$ = {{x}}, each with its own weights.`],
    };
    const cat = {
      id: "cat",
      label: "Concatenate",
      col: 5,
      row: 0,
      y,
      at: 4,
      op: "side by side",
      out: "[{{concat.0}}, {{concat.1}}]",
      title: "Concatenate",
      lines: [String.raw`Concat({{head1}}, {{head2}}) = [{{concat.0}}, {{concat.1}}]`],
    };
    return [x, ...lanes, cat];
  }, [values]);
  const active = useMemo(() => lit(stages, EDGES, 5), [stages]);
  return <StageFlow stages={stages} edges={EDGES} active={active} step={step} values={values} gap={GAP} rowGap={ROW_GAP} animate={animate} label="Multi-head attention: two head lanes merging in Concatenate" />;
}
