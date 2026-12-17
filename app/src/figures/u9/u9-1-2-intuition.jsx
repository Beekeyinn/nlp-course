import { useRef, useState } from "react";
import { association, cosine, mean } from "../../../../js/core/ethics.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import { trim4, vec as vecOf } from "../../subjects/u9-shared.js";
import "./u9-1-2-intuition.css";

const LO = -4;
const HI = 4;
const STEP = 0.5;
const BIG = 1; // Shift + arrow step
const show = (x) => (Number.isFinite(x) ? trim4(x) : "not defined");
const vec = (v) => vecOf(v, show);

// Cosines, means, s from core. Zero w: NaN, printed not defined.
function model(w, A, B) {
  const cosA = A.map((a) => cosine(w, a));
  const cosB = B.map((b) => cosine(w, b));
  return { cosA, cosB, meanA: mean(cosA), meanB: mean(cosB), s: association(w, A, B) };
}

const speak = (w, m) => `w is ${vec(w)}: mean cosine to A ${show(m.meanA)}, to B ${show(m.meanB)}, s ${show(m.s)}.`;

/** Part 1: sliders set w; cosines, means, s follow. */
function Cosines({ values }) {
  const { A, B } = values;
  const start = values.w;
  const [w, setW] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: speak on release.
  const set = (i) => (v) => {
    const next = now.current.map((x, k) => (k === i ? v : x));
    now.current = next;
    setW(next);
    if (!pa.hold()) setHeard(next);
  };
  const m = model(w, A, B);
  const rows = [
    ...A.map((a, i) => ({ set: "A", v: a, c: m.cosA[i] })),
    ...B.map((b, i) => ({ set: "B", v: b, c: m.cosB[i] })),
  ];

  return (
    <div className="u912" ref={pa.ref} role="group" aria-label="Association of a word vector with two attribute sets">
      <p className="u912-hint">The vectors of w, A and B are illustrative.</p>
      <NumberSlider label="First entry of w" name="First entry of w" value={w[0]} onChange={set(0)} min={LO} max={HI} step={STEP} onStep big={BIG} hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further." />
      <NumberSlider label="Second entry of w" name="Second entry of w" value={w[1]} onChange={set(1)} min={LO} max={HI} step={STEP} onStep big={BIG} />
      <table className="u912-table">
        <caption>Cosine of w with each vector</caption>
        <thead>
          <tr>
            <th scope="col">Set</th>
            <th scope="col">Vector</th>
            <th scope="col">Cosine</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <th scope="row">{r.set}</th>
              <td>{vec(r.v)}</td>
              <td>{show(r.c)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="u912-line">
        Mean to A {show(m.meanA)}, mean to B {show(m.meanB)}, s = {show(m.s)}.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, model(heard, A, B))}
      </p>
    </div>
  );
}

/** Part 2: remove gender direction; gap closes, d and purity hold. */
function Debias({ values }) {
  const { toy, s } = values;
  const [off, setOff] = useState(false);
  const m = off ? toy.after : toy.before;
  // One scale both states: bar keeps length when only data change.
  const max = Math.max(toy.before.diff, toy.before.std, toy.after.diff, toy.after.std);
  const said = `${off ? "Gender direction removed" : "Gender direction kept"}: mean association difference ${show(m.diff)}, spread ${show(m.std)}, effect size ${show(m.d)}, neighbour purity ${show(m.purity)}.`;

  return (
    <div className="u912" role="group" aria-label="Remove the gender direction from a six-word test">
      <p className="u912-hint">
        Illustrative six words: {s.toyX} against {s.toyY}.
      </p>
      <label className="u912-opt">
        <input type="checkbox" checked={off} onChange={(e) => setOff(e.target.checked)} />
        Remove the gender direction
      </label>
      <ValueBars
        label="Mean association difference and spread of the six words"
        max={max}
        groups={[
          {
            bars: [
              { label: "Mean association difference", value: m.diff, text: show(m.diff) },
              { label: "Spread of the scores", value: m.std, text: show(m.std) },
            ],
          },
        ]}
        animate
      />
      <ValueBars label="Neighbour purity of the six words" max={1} groups={[{ bars: [{ label: "Neighbour purity", value: m.purity, text: show(m.purity) }] }]} animate />
      <p className="u912-line">
        Effect size d = mean difference / spread = {show(m.d)}.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}

/** Intuition 9.1.2: move w for s; remove gender direction, gap closes, neighbours stay. */
export default function Intuition912({ values }) {
  return (
    <div className="u912-stack">
      <Cosines values={values} />
      <Debias values={values} />
    </div>
  );
}
