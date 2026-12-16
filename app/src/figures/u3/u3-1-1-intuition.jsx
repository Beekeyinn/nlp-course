import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { softmaxParts } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import Bag311 from "./u3-1-1-bag.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-1-1-intuition.css";

const MIN = -5;
const MAX = 5;
const STEP = 0.5; // slider arrow step
const BIG_STEP = 2; // Shift + arrow
const FALLBACK = [2, 1, 0]; // used only if the bound scores are missing

const clamp = (n) => Math.min(MAX, Math.max(MIN, Math.round(n * 100) / 100));
const bar = scaleLinear().domain([0, 1]).range([0, 100]);

const say = (xs) => xs.map((x) => fmt(x)).join(", ");
const sayScores = (xs) => xs.join(", ");

/** Intuition figure: change the three class scores, watch softmax turn them into shares that add up to 1. */
export default function Intuition311({ values }) {
  const start = (Array.isArray(values?.logits) && values.logits.length === 3 ? values.logits : FALLBACK).map(clamp);
  const [scores, setScores] = useState(start);
  const [heard, setHeard] = useState(start); // scores the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes a score every frame; the live region only speaks once the pointer is released.
  const apply = (i, n) => {
    const next = now.current.map((s, j) => (j === i ? n : s));
    now.current = next;
    setScores(next);
    if (!pa.hold()) setHeard(next);
  };
  const reset = () => {
    now.current = start;
    setScores(start);
    setHeard(start);
  };
  const live = softmaxParts(scores);
  const spoken = softmaxParts(heard);
  const total = live.weights.reduce((t, x) => t + x, 0);

  return (
    <div className="u311" ref={pa.ref} role="group" aria-label="Softmax shares from three class scores">
      <div className="u311-controls">
        {scores.map((s, i) => (
          <NumberSlider
            key={i}
            label={`Score for class ${i + 1}`}
            name={`Score for class ${i + 1}`}
            value={s}
            onChange={(n) => apply(i, n)}
            min={MIN}
            max={MAX}
            step={STEP}
            boxStep="any"
            snap={clamp}
            big={BIG_STEP}
          />
        ))}
      </div>

      <table className="u311-table">
        <caption className="sr-only">Exponential and softmax share for each class</caption>
        <thead>
          <tr>
            <th scope="col">Class</th>
            <th scope="col">Score</th>
            <th scope="col">
              <span aria-hidden="true">e</span>
              <sup aria-hidden="true">score</sup>
              <span className="sr-only">e to the score</span>
            </th>
            <th scope="col">Share</th>
          </tr>
        </thead>
        <tbody>
          {scores.map((s, i) => (
            <tr key={i}>
              <th scope="row">Class {i + 1}</th>
              <td className="u311-n">{s}</td>
              <td className="u311-n">{fmt(live.exps[i])}</td>
              <td>
                <span className="u311-share">
                  <svg className="u311-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <rect className="u311-track" x="0" y="0" width="100" height="8" />
                    <rect className="u311-fill" x="0" y="0" width={bar(live.weights[i])} height="8" />
                  </svg>
                  <span className="u311-n">{fmt(live.weights[i])}</span>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={2}>
              Total
            </th>
            <td className="u311-n">{fmt(live.sum)}</td>
            <td className="u311-n">{fmt(total)}</td>
          </tr>
        </tfoot>
      </table>

      <div className="u311-actions">
        <button type="button" className="u311-reset" onClick={reset}>
          Reset to the worked scores
        </button>
      </div>
      {values?.bag ? <Bag311 values={values} /> : null}
      <p className="u311-hint">Drag a slider or type a score. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`Scores ${sayScores(heard)}. Softmax shares ${say(spoken.weights)}. They add up to ${fmt(spoken.weights.reduce((t, x) => t + x, 0))}.`}
      </p>
    </div>
  );
}
