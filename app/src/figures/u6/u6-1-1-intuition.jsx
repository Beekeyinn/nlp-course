import { useId, useRef, useState } from "react";
import { tempSoftmax, topK, topP } from "../../../../js/core/genai.js";
import { entropy, tokenLoss } from "../../../../js/core/generation.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import TokenBars from "./token-bars.jsx";
import "./u6-1-1-intuition.css";

// Temperature in tenths from 0.2 to 2 (T must stay above 0).
const T_MIN = 0.2;
const T_MAX = 2;
const T_STEP = 0.1;
const snapT = (x) => Math.min(T_MAX, Math.max(T_MIN, Math.round(x * 10) / 10)) + 0;
const LEGAL = Array.from({ length: Math.round((T_MAX - T_MIN) / T_STEP) + 1 }, (_, i) => snapT(T_MIN + i * T_STEP));

const imax = (a) => a.indexOf(Math.max(...a));

// One state: probabilities at T, then the chosen cut. Pure, from js/core.
function model(z, T, mode, k, p) {
  const probs = tempSoftmax(z, T);
  const cut = mode === "k" ? topK(probs, k) : mode === "p" ? topP(probs, p) : null;
  const shown = cut ? cut.probs : probs;
  const top = imax(shown);
  return { probs, cut, shown, top, keep: cut ? cut.keep : undefined, entropy: entropy(probs), loss: tokenLoss(probs[imax(probs)]) };
}

const speak = (T, m, tokens) =>
  `Temperature ${T}. Top token ${tokens[m.top]}, ${fmt(m.shown[m.top])}. Entropy ${fmt(m.entropy)} nats.${m.cut ? ` ${m.cut.keep.length} tokens kept, mass ${fmt(m.cut.mass)}.` : ""}`;

/** Intuition figure for 6.1.1: temperature slider and top-k / top-p choice drive the token bars. */
export default function Intuition611({ values }) {
  const { z, tokens, k, p } = values;
  const start = snapT(values.startT);
  const uid = useId();
  const [T, setT] = useState(start);
  const [mode, setMode] = useState("none");
  const [heard, setHeard] = useState({ T: start, mode: "none" });
  const now = useRef({ T: start, mode: "none" });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // A drag moves T every frame; the live region speaks once the pointer is released.
  const apply = (next) => {
    now.current = next;
    setT(next.T);
    setMode(next.mode);
    if (!pa.hold()) setHeard(next);
  };

  const m = model(z, T, mode, k, p);
  const heardM = model(z, heard.T, heard.mode, k, p);
  const CUTS = [
    ["none", "No cut"],
    ["k", `Top-k, k = ${k}`],
    ["p", `Top-p, p = ${p}`],
  ];

  return (
    <div className="u611" ref={pa.ref} role="group" aria-label="Temperature and cut settings, and the next-token probabilities">
      <div className="u611-controls">
        <NumberSlider
          label="Temperature T"
          name="Temperature"
          value={T}
          onChange={(v) => apply({ T: v, mode: now.current.mode })}
          min={T_MIN}
          max={T_MAX}
          step={T_STEP}
          onStep
          snap={snapT}
          partial={(t) => LEGAL.some((g) => String(g).startsWith(t.trim()))}
          big={0.5}
        />
        <fieldset className="u611-set">
          <legend className="u611-legend">Cut the tail</legend>
          <div className="u611-opts">
            {CUTS.map(([id, name]) => (
              <label key={id} className="u611-opt">
                <input type="radio" name={`${uid}-cut`} checked={mode === id} onChange={() => apply({ T: now.current.T, mode: id })} />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <TokenBars tokens={tokens} probs={m.shown} keep={m.keep} chosen={m.top} label={m.cut ? "Probabilities after the cut and renormalising" : "Next-token probabilities"} />

      <ul className="u611-facts">
        <li>
          Entropy: <span className="u611-num">{fmt(m.entropy)}</span> nats
        </li>
        <li>
          Loss of the top token: <span className="u611-num">{fmt(m.loss)}</span>
        </li>
        {m.cut ? (
          <li>
            Mass kept before renormalising: <span className="u611-num">{fmt(m.cut.mass)}</span>
          </li>
        ) : null}
      </ul>

      <p className="u611-hint">Drag the slider or type a temperature. Shift with an arrow key moves by half a unit. A low T makes the top token dominate; a high T flattens the bars.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard.T, heardM, tokens)}
      </p>
    </div>
  );
}
