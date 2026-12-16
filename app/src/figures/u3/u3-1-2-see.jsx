import { useMemo } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { LayerNet, cell, raw } from "../net/layers.jsx";

const LAST = 8; // steps 0-5 run forward, 6-7 carry the error back, 8 updates the weights

// Step -> lit neurons (n = hidden, o = output) and the edges feeding them. Steps 0-5 light one column each, left to right; 6 and 7 go back right to left.
const lit = (step, values) => {
  const ins = values.x.map((_, i) => `in${i}`);
  const hid = values.W1.map((_, j) => `h${j}`);
  const inEdges = values.W1.flatMap((row, j) => row.map((_, i) => `in${i}-h${j}`));
  const outEdges = hid.map((h) => `${h}-o`);
  return [ins, [...inEdges, ...hid], hid, [...outEdges, "o"], ["o"], ["o-loss", "loss"], ["loss", "o-loss", "o"], [...outEdges, ...hid], [...inEdges, ...outEdges]][step] ?? [];
};

const dialog = (title, lines, values) => ({
  title,
  content: (
    <div>
      {lines.map((t) => (
        <p key={t}>
          <MathText text={fill(t, values)} />
        </p>
      ))}
    </div>
  ),
});

const par = (a) => `({{${a}}})`; // negative numbers read clearly in a sum

/** See-it figure for 3.1.2: the real network (inputs, tanh neurons, sigmoid neuron, loss) with weights on the edges; one layer per step. */
export default function See312({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const moved = at >= LAST; // last step prints each weight as old → new
  const net = useMemo(() => {
    const { x, W1, b1, W2, b2, f } = values;
    const wLabel = (w, to) => (moved ? `${raw(w)} → ${cell(to)}` : raw(w));
    const inputs = x.map((v, i) => ({ id: `in${i}`, name: `Input ${i + 1}`, reachedAt: 0, lines: [`x = ${raw(v)}`] }));
    const hidden = W1.map((row, j) => ({
      id: `h${j}`,
      name: `Hidden ${j + 1}`,
      reachedAt: 2,
      lines: [
        `bias ${raw(b1[j])}`,
        { t: `sum a = ${cell(values.a1[j])}`, at: 1 },
        { t: `tanh h = ${cell(values.h1[j])}`, at: 2 },
        { t: `error δ = ${cell(values.back.d1[j])}`, at: 7 },
      ],
      math: dialog(
        `Hidden ${j + 1}`,
        [
          `$a$ = ${row.map((_, i) => `${par(`W1.${j}.${i}`)}·${par(`x.${i}`)}`).join(" + ")} + ${par(`b1.${j}`)} = {{f.a1.${j}}}`,
          `$h=\\tanh(a)$ = tanh({{f.a1.${j}}}) = {{f.h1.${j}}}`,
          `$\\delta$ = {{f.back.dh.${j}}} × {{f.back.slope.${j}}} = {{f.back.d1.${j}}}`,
        ],
        values,
      ),
    }));
    const out = {
      id: "o",
      name: "Output",
      reachedAt: 4,
      lines: [
        `bias ${raw(b2[0])}`,
        { t: `sum z = ${cell(values.zOut)}`, at: 3 },
        { t: `sigmoid y = ${cell(values.y)}`, at: 4 },
        { t: `error δ = ${cell(values.back.d2)}`, at: 6 },
      ],
      math: dialog(
        "Output",
        [
          `$z$ = ${W2[0].map((_, j) => `${par(`W2.0.${j}`)}·(${f.h1[j]})`).join(" + ")} + ${par("b2.0")} = {{f.zOut}}`,
          String.raw`$y=\dfrac{1}{1+e^{-z}}$ = 1 / (1 + $e^{{{f.negZ}}}$)`,
          "$y$ = 1 / (1 + {{f.expNegZ}}) = {{f.y}}",
          String.raw`$\delta_2=\hat y-y$ = {{f.y}} − {{label}} = {{f.back.d2}}`,
        ],
        values,
      ),
    };
    const loss = {
      id: "loss",
      name: "Loss",
      reachedAt: 5,
      lines: [`label ${values.label}`, { t: `L = ${cell(values.loss)}`, at: 5 }],
      math: dialog("Loss", ["label = {{label}}", String.raw`$L=-\ln y$ = −ln({{f.y}}) = {{f.loss}}`], values),
    };
    const layers = [
      { id: "in", title: "Input", neurons: inputs },
      { id: "hid", title: "Hidden layer: tanh", neurons: hidden },
      { id: "out", title: "Output layer: sigmoid", neurons: [out] },
      { id: "loss", title: "Loss", neurons: [loss] },
    ];
    const links = [
      ...W1.flatMap((row, j) => row.map((w, i) => ({ id: `in${i}-h${j}`, source: `in${i}`, target: `h${j}`, w: wLabel(w, values.back.next.W1[j][i]) }))),
      ...W2[0].map((w, j) => ({ id: `h${j}-o`, source: `h${j}`, target: "o", w: wLabel(w, values.back.next.W2[j]) })),
      { id: "o-loss", source: "o", target: "loss", w: "y" },
    ];
    return { layers, links };
  }, [values, moved]);
  const activeIds = useMemo(() => lit(at, values), [at, values]);

  return <LayerNet layers={net.layers} links={net.links} activeIds={activeIds} step={at} animate={animate} label="Feedforward network: layers, weights and loss" />;
}
