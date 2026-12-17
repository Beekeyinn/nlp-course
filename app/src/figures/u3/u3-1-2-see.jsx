import { useEffect, useMemo, useRef } from "react";
import { fill } from "../../../../js/shared/fill.js";
import { MathText } from "../../math/MathText.jsx";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { LayerNet, cell, raw } from "../net/layers.jsx";
import LossPlot from "./u3-1-2-loss.jsx";

const LAST = 8; // steps 0-5 run forward, 6-7 carry the error back, 8 updates the weights; after LAST each step repeats the update and the loss plot grows

// Step -> lit neurons (n = hidden, o = output) and the edges feeding them. Steps 0-5 light one column each, left to right; 6 and 7 go back right to left.
const lit = (step, values) => {
  const ins = values.x.map((_, i) => `in${i}`);
  const hid = values.W1.map((_, j) => `h${j}`);
  const inEdges = values.W1.flatMap((row, j) => row.map((_, i) => `in${i}-h${j}`));
  const outEdges = hid.map((h) => `${h}-o`);
  return [ins, [...inEdges, ...hid], hid, [...outEdges, "o"], ["o"], ["o-loss", "loss"], ["loss", "o-loss", "o"], [...outEdges, ...hid], [...inEdges, ...outEdges]][step] ?? [];
};

const dialog = (title, lines, values, later) => ({
  title: later ? `${title}, first update` : title, // the worked lines use the starting weights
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
  const moved = at >= LAST; // from LAST each weight prints as old → new
  const done = moved ? Math.min(step - LAST + 1, values.train ? values.train.steps + 1 : 1) : 0; // updates applied so far: 1 at LAST, one more per later step
  const net = useMemo(() => {
    const { x, W1, b1, W2, b2, f } = values;
    const t = values.train;
    const later = done > 1; // steps 9-12: the net has been updated `done` times, so it prints its state then, not the first pass
    const now = later ? { W1: t.W1[done], W2: t.W2[done] } : values.back.next; // weights after `done` updates
    const st = later
      ? { a1: t.a1[done], h1: t.h1[done], z: t.zOut[done], y: t.ys[done], loss: t.losses[done], d2: t.d2[done], d1: t.d1[done], b1: t.b1[done], b2: t.b2[done] }
      : { a1: values.a1, h1: values.h1, z: values.zOut, y: values.y, loss: values.loss, d2: values.back.d2, d1: values.back.d1, b1: values.b1, b2: values.b2[0] };
    const bias = (old, now) => (later ? `bias ${raw(old)} → ${cell(now)}` : `bias ${raw(old)}`);
    const wLabel = (w, to) => (moved ? `${raw(w)} → ${cell(to)}` : raw(w));
    const inputs = x.map((v, i) => ({ id: `in${i}`, name: `Input ${i + 1}`, reachedAt: 0, lines: [`x = ${raw(v)}`] }));
    const hidden = W1.map((row, j) => ({
      id: `h${j}`,
      name: `Hidden ${j + 1}`,
      reachedAt: 2,
      lines: [
        bias(b1[j], st.b1[j]),
        { t: `sum a = ${cell(st.a1[j])}`, at: 1 },
        { t: `tanh h = ${cell(st.h1[j])}`, at: 2 },
        { t: `error δ = ${cell(st.d1[j])}`, at: 7 },
      ],
      math: dialog(
        `Hidden ${j + 1}`,
        [
          `$a$ = ${row.map((_, i) => `${par(`W1.${j}.${i}`)}·${par(`x.${i}`)}`).join(" + ")} + ${par(`b1.${j}`)} = {{f.a1.${j}}}`,
          `$h=\\tanh(a)$ = tanh({{f.a1.${j}}}) = {{f.h1.${j}}}`,
          `$\\delta$ = {{f.back.dh.${j}}} × {{f.back.slope.${j}}} = {{f.back.d1.${j}}}`,
        ],
        values,
        later,
      ),
    }));
    const out = {
      id: "o",
      name: "Output",
      reachedAt: 4,
      lines: [
        bias(b2[0], st.b2),
        { t: `sum z = ${cell(st.z)}`, at: 3 },
        { t: `sigmoid y = ${cell(st.y)}`, at: 4 },
        { t: `error δ = ${cell(st.d2)}`, at: 6 },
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
        later,
      ),
    };
    const loss = {
      id: "loss",
      name: "Loss",
      reachedAt: 5,
      lines: [`label ${values.label}`, { t: `L = ${cell(st.loss)}`, at: 5 }],
      math: dialog("Loss", ["label = {{label}}", String.raw`$L=-\ln y$ = −ln({{f.y}}) = {{f.loss}}`], values, later),
    };
    const layers = [
      { id: "in", title: "Input", neurons: inputs },
      { id: "hid", title: "Hidden layer: tanh", neurons: hidden },
      { id: "out", title: "Output layer: sigmoid", neurons: [out] },
      { id: "loss", title: "Loss", neurons: [loss] },
    ];
    const links = [
      ...W1.flatMap((row, j) => row.map((w, i) => ({ id: `in${i}-h${j}`, source: `in${i}`, target: `h${j}`, w: wLabel(w, now.W1[j][i]) }))),
      ...W2[0].map((w, j) => ({ id: `h${j}-o`, source: `h${j}`, target: "o", w: wLabel(w, now.W2[j]) })),
      { id: "o-loss", source: "o", target: "loss", w: "y" },
    ];
    return { layers, links };
  }, [values, moved, done]);
  const activeIds = useMemo(() => lit(at, values), [at, values]);
  const mark = useRef(null);
  const plot = step > LAST;
  const was = useRef(plot);
  useEffect(() => {
    if (was.current === plot) return; // only the no-plot <-> plot flip
    was.current = plot;
    // Plot mount/unmount shifts layout; pull the host bar back into view. No focus move.
    const bar = mark.current?.closest(".seeit")?.querySelector(".seeit-bar");
    bar?.scrollIntoView?.({ block: "nearest", behavior: "auto" }); // instant: nothing scrolls by itself
  }, [plot]);

  return (
    <>
      <span ref={mark} hidden />
      <LayerNet layers={net.layers} links={net.links} activeIds={activeIds} step={at} animate={animate} label="Feedforward network: layers, weights and loss" />
      {plot ? (
        <FigureBoundary where="above" label="Loss plot">
          <LossPlot values={values} step={step - LAST - 1} />
        </FigureBoundary>
      ) : null}
    </>
  );
}
