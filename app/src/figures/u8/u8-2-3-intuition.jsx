import { useRef, useState } from "react";
import { signed, snapTo, trim4 as show, twoWordGame } from "../../subjects/u8-shared.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "../u7/value-bars.jsx";
import { BAR_MAX, sharingGroup } from "./u8-2-3-shared.js";
import "./u8-2-3-intuition.css";

const hear = (words, baseline, h, run) =>
  `Neither word ${show(baseline)}, only ${words[0]} ${show(h.a)}, only ${words[1]} ${show(h.b)}, both ${show(h.both)}. ` +
  `Occlusion: ${words[0]} ${signed(run.occ[0])}, ${words[1]} ${signed(run.occ[1])}, sum ${signed(run.occSum)}. ` +
  `Shapley: ${words[0]} ${signed(run.shap.phi[0])}, ${words[1]} ${signed(run.shap.phi[1])}, sum ${signed(run.phiSum)}. The shift is ${signed(run.shift)}.`;

/** Intuition 8.2.3: three model scores move; occlusion and Shapley share the same shift in two ways. */
export default function Intuition823({ values }) {
  const { words, baseline, solo, both } = values.nb;
  const { min, max, step } = values.sliders;
  const start = { a: solo[0], b: solo[1], both };
  const [g, setG] = useState(start);
  const [heard, setHeard] = useState(start); // live region value
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  const snap = snapTo(min, max, step);
  const set = (key) => (v) => {
    const next = { ...now.current, [key]: snap(v) };
    now.current = next;
    setG(next);
    if (!pa.hold()) setHeard(next);
  };
  const play = (s) => twoWordGame(words, { baseline, solo: [s.a, s.b], both: s.both });
  const run = play(g);
  const occ = sharingGroup("Occlusion", words, run.occ, run.shift);
  const shap = sharingGroup("Shapley", words, run.shap.phi, run.shift);

  const slider = (key, label) => (
    <NumberSlider key={key} label={label} name={label} value={g[key]} onChange={set(key)} min={min} max={max} step={step} snap={snap} onStep format={(v) => v.toFixed(2)} big={0.2} />
  );

  return (
    <div className="u823" ref={pa.ref} role="group" aria-label="Share a prediction between two words">
      <p className="u823-note">
        <strong>Illustrative scores.</strong> The model gives {show(baseline)} to an input with neither word. Move the three other scores, by dragging, by typing a value in steps of {step}, or with the arrow keys; Shift with an arrow moves further.
      </p>
      {slider("a", `Score with only ${words[0]}`)}
      {slider("b", `Score with only ${words[1]}`)}
      {slider("both", "Score with both words")}
      <ValueBars groups={[occ.group]} max={BAR_MAX} bracket={occ.bracket} label="Occlusion scores against the shift" animate />
      <ValueBars groups={[shap.group]} max={BAR_MAX} bracket={shap.bracket} label="Shapley values against the shift" animate />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {hear(words, baseline, heard, play(heard))}
      </p>
    </div>
  );
}
