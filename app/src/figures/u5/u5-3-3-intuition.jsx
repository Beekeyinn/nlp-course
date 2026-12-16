import { useId, useRef, useState } from "react";
import { moeRoute, scalingBudget } from "../../../../js/core/foundation.js";
import { clampInt } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u5-3-3-intuition.css";

const GIGA = 1e9;
const PARAMS = { min: 0.1, max: 1000 }; // billions of parameters, log slider
const STOP = 0.1; // arrow on the slider: a tenth of a decade (about a quarter more or less)
const EXPERTS = { min: 2, max: 16, big: 4 };
// Typed text can still grow to legal value. Whole-number boxes: legal value starts with it.
const startsLegal = (legal) => (t) => legal.some((g) => String(g).startsWith(t.trim()));
// Continuous box: digits + one dot, <= max, can still reach min. Appended f decimals add < 10^-f: "0.05" tops 0.0599 < 0.1, so error.
const partialParams = (t) => {
  const s = t.trim();
  if (!/^\d*\.?\d*$/.test(s)) return false;
  const v = Number(s.replace(/\.$/, "") || 0);
  const f = s.includes(".") ? s.length - s.indexOf(".") - 1 : 0;
  return v <= PARAMS.max && v + 10 ** -f > PARAMS.min;
};
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const CELL = 12; // expert square, svg units
const GAP = 4;
const ROW_W = EXPERTS.max * (CELL + GAP) - GAP;
const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 1, PageDown: -1 };

const group = (n) => n.toLocaleString("en-US");
const pct = (v) => `${Number((v * 100).toFixed(2))}%`;
// Two significant digits: the slider lands on round sizes (7, 7.1, 8.9), not 7.0794.
const snapB = (x) => Math.min(PARAMS.max, Math.max(PARAMS.min, Number(x.toPrecision(2))));
// Three sig digits, trailing zeros dropped (1.20 -> 1.2): same form as bind sci. fmt() would print 5.88e21 as "5.88e+21".
const sci = (x) => {
  const [mant, e] = x.toExponential(2).split("e");
  return { mant: String(Number(mant)), exp: Number(e) };
};

// Budget from the core: D = tpp N, C = 6 N D. Share = top k of n experts (equal scores: the share depends on counts only).
function model({ b, n, k }, tpp) {
  const N = Math.round(b * GIGA);
  const { D, C } = scalingBudget(N, tpp);
  return { N, D, C: sci(C), share: moeRoute(new Array(n).fill(0), k).share };
}

const speak = (st, tpp) => {
  const m = model(st, tpp);
  return `Parameters ${st.b} billion, tokens ${group(m.D)}, operations ${m.C.mant} times 10 to the power ${m.C.exp}. With ${st.n} experts and the top ${st.k} used, ${pct(m.share)} of the expert weights run and all ${st.n} stay in memory.`;
};

function Cells({ n, on, className }) {
  return (
    <svg className="u533-cells" viewBox={`0 0 ${ROW_W} ${CELL}`} preserveAspectRatio="xMinYMid meet" aria-hidden="true" focusable="false">
      {Array.from({ length: n }, (_, i) => (
        <rect key={i} className={i < on ? className : "u533-idle"} x={i * (CELL + GAP)} y="0" width={CELL} height={CELL} />
      ))}
    </svg>
  );
}

/** Intuition figure for 5.3.3: a parameter slider sets the training budget; expert counts set the share that runs. */
export default function Intuition533({ values }) {
  const uid = useId();
  // No fallback data: a missing value throws to FigureBoundary. ops is a label only: the core owns the factor.
  const { tokensPerParam: tpp, opsPerToken: ops, N, experts, topK } = values;
  if (!(tpp > 0 && ops > 0 && N > 0 && Number.isInteger(experts) && Number.isInteger(topK))) {
    throw new Error("5.3.3 intuition: values.tokensPerParam, opsPerToken, N, experts and topK are missing or out of range");
  }
  const n0 = clampInt(experts, EXPERTS.min, EXPERTS.max);
  const first = { b: snapB(N / GIGA), n: n0, k: clampInt(topK, 1, n0) };
  const [st, setSt] = useState(first);
  const [heard, setHeard] = useState(first); // state the live region speaks
  const latest = useRef(first);
  const pa = usePointerAnnounce(() => setHeard(latest.current));

  // A drag changes the value every frame; the live region only speaks once the pointer is released.
  const set = (key) => (v) => {
    const next = { ...latest.current, [key]: v };
    if (key === "n") next.k = Math.min(next.k, v); // k never exceeds the experts
    latest.current = next;
    setSt(next);
    if (!pa.hold()) setHeard(next);
  };

  // Slider keys: arrow = one stop, Shift or Page = a decade, Home and End = the ends. Box: Shift + arrow = a decade.
  const rangeKey = (e, b) => {
    if (e.key === "Home") return PARAMS.min;
    if (e.key === "End") return PARAMS.max;
    const dir = KEYS[e.key];
    return dir === undefined ? undefined : snapB(b * 10 ** (dir * (e.shiftKey || e.key.startsWith("Page") ? 1 : STOP)));
  };
  const boxKey = (e, b) => {
    const dir = KEYS[e.key];
    return e.shiftKey && dir !== undefined && !e.key.startsWith("Page") ? snapB(b * 10 ** dir) : undefined;
  };

  const m = model(st, tpp);
  const { n, k } = st;
  return (
    <div className="u533" ref={pa.ref} role="group" aria-label="Training budget and mixture of experts share">
      <div className="u533-block" role="group" aria-labelledby={`${uid}-budget`}>
        <p className="u533-title" id={`${uid}-budget`}>
          Training budget for one model
        </p>
        <NumberSlider
          label="Parameters, in billions"
          name="Parameters in billions"
          rangeName="Parameters in billions"
          value={st.b}
          onChange={set("b")}
          min={PARAMS.min}
          max={PARAMS.max}
          boxStep="any"
          keepTyped
          snap={snapB}
          partial={partialParams}
          slider={{ min: Math.log10(PARAMS.min), max: Math.log10(PARAMS.max), step: "any", value: Math.log10(st.b), from: (raw) => snapB(10 ** raw) }}
          valueText={`${st.b} billion parameters`}
          rule={`a number from ${PARAMS.min} to ${PARAMS.max}`}
          rangeKey={rangeKey}
          boxKey={boxKey}
        />
        <dl className="u533-facts">
          <div className="u533-row">
            <dt>Parameters N</dt>
            <dd>{group(m.N)}</dd>
          </div>
          <div className="u533-row">
            <dt>Training tokens D, {tpp} per parameter</dt>
            <dd>{group(m.D)}</dd>
          </div>
          <div className="u533-row">
            <dt>Training operations C, about {ops} × N × D</dt>
            <dd>
              <span aria-hidden="true">
                {m.C.mant} × 10<sup>{m.C.exp}</sup>
              </span>
              <span className="sr-only">
                {m.C.mant} times 10 to the power {m.C.exp}
              </span>
            </dd>
          </div>
        </dl>
      </div>

      <div className="u533-block" role="group" aria-labelledby={`${uid}-experts`}>
        <p className="u533-title" id={`${uid}-experts`}>
          One mixture of experts layer
        </p>
        <div className="u533-controls">
          <NumberSlider label="Experts" name="Experts" value={n} onChange={set("n")} min={EXPERTS.min} max={EXPERTS.max} whole snap={(v) => clampInt(v, EXPERTS.min, EXPERTS.max)} partial={startsLegal(range(EXPERTS.min, EXPERTS.max))} big={EXPERTS.big} />
          <NumberSlider label="Experts used for each token" name="Experts used" value={k} onChange={set("k")} min={1} max={n} whole snap={(v) => clampInt(v, 1, n)} partial={startsLegal(range(1, n))} big={EXPERTS.big} />
        </div>
        <ul className="u533-bars">
          <li className="u533-bar">
            <span className="u533-key">Held in memory</span>
            <Cells n={n} on={n} className="u533-held" />
            <span className="u533-val">
              {n} of {n}
            </span>
          </li>
          <li className="u533-bar">
            <span className="u533-key">Run for one token</span>
            <Cells n={n} on={k} className="u533-run" />
            <span className="u533-val">
              {k} of {n}
            </span>
          </li>
        </ul>
        <p className="u533-note">A dashed square is an expert that does not run for this token.</p>
        <dl className="u533-facts">
          <div className="u533-row">
            <dt>Share of the expert weights that run</dt>
            <dd>{pct(m.share)}</dd>
          </div>
        </dl>
      </div>

      <p className="u533-hint">
        Drag a slider or type a number. On the parameter slider an arrow key changes the size by about a quarter, and Shift with an arrow by a factor of 10.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, tpp)}
      </p>
    </div>
  );
}
