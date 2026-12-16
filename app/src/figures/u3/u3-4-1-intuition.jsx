import { useRef, useState } from "react";
import { scaleLinear } from "d3-scale";
import { fmt } from "../../../../js/ui/format.js";
import { MathText } from "../../math/MathText.jsx";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u3-4-1-intuition.css";

// Probabilities held as whole hundredths: 0.25 and 0.8 stay exact, no float drift.
const MIN = 5;
const MAX = 100;
const STEP = 5;
const BIG_STEP = 25; // Shift + arrow
const FALLBACK = [50, 25, 80];

const snap = (k) => Math.min(MAX, Math.max(MIN, Math.round(k / STEP) * STEP));
// Plain decimal only: Number() alone would also take "0x1" and "1e0". null = not a value the slider can show.
const hundredths = (text) => {
  if (!/^(\d+(\.\d+)?|\.\d+)$/.test(text.trim())) return null;
  const k = Number(text) * 100;
  const r = Math.round(k);
  return Math.abs(k - r) < 1e-6 && r % STEP === 0 && r >= MIN && r <= MAX ? r : null;
};
const cost = (k) => -Math.log(k / 100) + 0; // + 0 turns -0 into 0
const LOSS_MAX = cost(MIN);
const probBar = scaleLinear().domain([0, 1]).range([0, 100]);
const lossBar = scaleLinear().domain([0, LOSS_MAX]).range([0, 100]);

const startOf = (values) => {
  const p = values?.probs;
  return Array.isArray(p) && p.length > 0 && p.every(Number.isFinite) ? p.map((x) => snap(x * 100)) : FALLBACK;
};

const sayOf = (ps) => {
  const loss = ps.map(cost);
  const total = loss.reduce((t, x) => t + x, 0);
  const P = ps.reduce((t, k) => t * (k / 100), 1);
  const top = Math.max(...loss);
  const spread = top > Math.min(...loss) + 1e-12;
  const worst = spread ? `The costliest word is word ${loss.indexOf(top) + 1}. ` : "All words cost the same. ";
  return `Probabilities ${ps.map((k) => fmt(k / 100)).join(", ")}. Costs ${loss.map((l) => fmt(l)).join(", ")}. ${worst}The costs add up to ${fmt(total)}, which is minus the natural log of the sentence probability ${fmt(P)}. Mean ${fmt(total / ps.length)} per word, perplexity ${fmt(Math.exp(total / ps.length))}.`;
};

/** Intuition figure: set the probability the model gave each correct word; see each cost, the sum, the sentence probability and the mean. */
export default function Intuition341({ values }) {
  const start = startOf(values);
  const [ps, setPs] = useState(start);
  const [heard, setHeard] = useState(start); // what the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes ps every frame; the live region only speaks once the pointer is released.
  const drag = {
    apply: (i, k) => {
      const next = now.current.map((x, j) => (j === i ? k : x));
      now.current = next;
      setPs(next);
      if (!pa.hold()) setHeard(next);
    },
  };

  const loss = ps.map(cost);
  const total = loss.reduce((t, x) => t + x, 0);
  const P = ps.reduce((t, k) => t * (k / 100), 1);
  const top = Math.max(...loss);
  const spread = top > Math.min(...loss) + 1e-12; // all equal: no word is "the largest"
  const sumBar = scaleLinear().domain([0, LOSS_MAX * ps.length]).range([0, 100]);
  const pp = Math.exp(total / ps.length);

  return (
    <div className="u341" ref={pa.ref} role="group" aria-label="Probability and cost of each correct word">
      <div className="u341-words">
        {ps.map((k, i) => (
          <fieldset key={i} className="u341-card">
            <legend className="u341-legend">Word {i + 1}</legend>
            <NumberSlider
              label={`Probability of word ${i + 1}`}
              name={`Probability of word ${i + 1}`}
              value={k}
              onChange={(n) => drag.apply(i, n)}
              min={MIN}
              max={MAX}
              step={STEP}
              boxMin={MIN / 100}
              boxMax={MAX / 100}
              boxStep={STEP / 100}
              snap={snap}
              parse={hundredths}
              format={(v) => String(v / 100)}
              valueText={String(k / 100)}
              rule={`a probability from ${MIN / 100} to ${MAX / 100} in steps of ${STEP / 100}`}
              big={BIG_STEP}
            />
            <ul className="u341-bars" role="list">
              <li className="u341-bar">
                <span className="u341-key">Probability</span>
                <svg className="u341-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u341-track" x="0" y="0" width="100" height="8" />
                  <rect className="u341-fill-p" x="0" y="0" width={probBar(k / 100)} height="8" />
                </svg>
                <span className="u341-val">{fmt(k / 100)}</span>
              </li>
              <li className="u341-bar">
                <span className="u341-key">
                  Cost <MathText text="$-\ln p$" />
                </span>
                <svg className="u341-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                  <rect className="u341-track" x="0" y="0" width="100" height="8" />
                  <rect className="u341-fill-l" x="0" y="0" width={lossBar(loss[i])} height="8" />
                </svg>
                <span className="u341-val">{fmt(loss[i])}</span>
              </li>
            </ul>
            {spread && loss[i] === top ? <p className="u341-flag">Largest cost</p> : null}
          </fieldset>
        ))}
      </div>

      <dl className="u341-sum">
        <div className="u341-srow">
          <dt>Sentence probability</dt>
          <dd>{fmt(P)}</dd>
        </div>
        <div className="u341-srow">
          <dt>Sum of the costs</dt>
          <dd>
            <svg className="u341-svg u341-sumbar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u341-track" x="0" y="0" width="100" height="8" />
              <rect className="u341-fill-l" x="0" y="0" width={sumBar(total)} height="8" />
            </svg>
            <span className="u341-val">{fmt(total)}</span>
          </dd>
        </div>
        <div className="u341-srow">
          <dt>
            <MathText text="$-\ln$" /> of the sentence probability
          </dt>
          <dd>{fmt(-Math.log(P) + 0)}</dd>
        </div>
        <div className="u341-srow">
          <dt>Mean cost per word</dt>
          <dd>{fmt(total / ps.length)}</dd>
        </div>
        <div className="u341-srow">
          <dt>Perplexity, e to the mean cost</dt>
          <dd>{fmt(pp)}</dd>
        </div>
        <div className="u341-srow">
          <dt>One over the perplexity: the even chance per word it stands for</dt>
          <dd>
            <svg className="u341-svg u341-sumbar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u341-track" x="0" y="0" width="100" height="8" />
              <rect className="u341-fill-p" x="0" y="0" width={probBar(1 / pp)} height="8" />
            </svg>
            <span className="u341-val">{fmt(1 / pp)}</span>
          </dd>
        </div>
      </dl>

      <p className="u341-hint">Drag a slider or type a probability. Shift with an arrow key moves by {BIG_STEP / 100}. Compare the sum of the costs with minus ln of the sentence probability. A perplexity of 2 is like choosing between 2 equally likely words.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {sayOf(heard)}
      </p>
    </div>
  );
}
