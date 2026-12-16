import { useId, useRef, useState } from "react";
import { visiblePairs } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import NumberSlider from "../NumberSlider.jsx";
import { useOverflow } from "../useOverflow.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import MaskGrid from "./mask-grid.jsx";
import "./u5-1-2-intuition.css";

const MIN = 2;
const MAX = 8;
const BIG_STEP = 2; // Shift + arrow

const words = (n) => Array.from({ length: n }, (_, i) => `Word ${i + 1}`);

// Live summary: pair counts for n words, then the toy numbers for hidden word t.
function speak({ n, t }, v) {
  const [full, causal] = [visiblePairs(n, "full"), visiblePairs(n, "causal")];
  const w = v.byWord[t];
  return `${n} words: the full mask lets ${full} pairs read each other and the causal mask ${causal}. Hidden word ${t + 1}, ${v.s.said[t]}. Reading both sides: probability ${fmt(w.pMLM)}, loss ${fmt(w.lossMLM)}. Reading the left side only: probability ${fmt(w.pAR)}, loss ${fmt(w.lossAR)}.`;
}

/** Intuition figure for 5.1.2: n slider drives the grids, the radio picks the hidden toy word. */
export default function Intuition512({ values }) {
  const uid = useId();
  const { s, byWord } = values;
  const start = { n: Math.min(MAX, Math.max(MIN, values.nMask)), t: values.hiddenNo - 1 };
  const [pick, setPick] = useState(start);
  const [heard, setHeard] = useState(start); // what the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));
  const scroller = useRef(null);
  const over = useOverflow(scroller, pick.t);

  // A drag changes n every frame; the live region speaks once the pointer is released.
  const commit = (next) => {
    now.current = next;
    setPick(next);
    if (!pa.hold()) setHeard(next);
  };

  const { n, t } = pick;
  const [full, causal] = [visiblePairs(n, "full"), visiblePairs(n, "causal")];
  const w = byWord[t];
  const last = t === s.tokens.length - 1;
  const left = t > 0 ? s.said[t - 1] : "the start symbol";
  const right = last ? null : s.said[t + 1];

  return (
    <div className="u512" ref={pa.ref} role="group" aria-label="Full and causal masks, and one hidden word in a toy sentence">
      <div className="u512-controls">
        <NumberSlider
          label="Words in the grid"
          name="Number of words"
          value={n}
          onChange={(v) => commit({ n: v, t })}
          min={MIN}
          max={MAX}
          whole
          big={BIG_STEP}
        />
        <fieldset className="u512-set">
          <legend className="u512-legend">Hidden word in the toy sentence</legend>
          <div className="u512-opts">
            {s.names.map((name, i) => (
              <label key={name} className="u512-opt">
                <input type="radio" name={`${uid}-hidden`} checked={t === i} onChange={() => commit({ n, t: i })} />
                <span>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <ul className="u512-pairs">
        <li>
          Full mask: <span className="u512-count">{`${n} × ${n} = ${full}`}</span> pairs
        </li>
        <li>
          Causal mask: <span className="u512-count">{`${n}(${n} + 1) / 2 = ${causal}`}</span> pairs
        </li>
      </ul>

      <div className="u512-grids">
        <MaskGrid n={n} kind="full" tokens={words(n)} caption={`Full mask: ${full} pairs read each other`} />
        <MaskGrid n={n} kind="causal" tokens={words(n)} caption={`Causal mask: ${causal} pairs read each other`} />
      </div>

      <div
        ref={scroller}
        className="u512-scroll"
        {...(over ? { tabIndex: 0, role: "group", "aria-label": "Toy probabilities (scrolls sideways)" } : {})}
      >
        <table className="u512-map">
          <caption>{`Toy sentence: ${s.sentence} Hidden word: ${s.said[t]}`}</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Quantity</span>
              </th>
              <th scope="col">Masked: both sides</th>
              <th scope="col">Next word: left side only</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Words it reads</th>
              <td>{right === null ? `${left} (nothing on the right)` : `${left}, ${right}`}</td>
              <td>{left}</td>
            </tr>
            <tr>
              <th scope="row">Probability of the hidden word</th>
              <td className="u512-num">{fmt(w.pMLM)}</td>
              <td className="u512-num">{fmt(w.pAR)}</td>
            </tr>
            <tr>
              <th scope="row">Loss on the hidden word</th>
              <td className="u512-num">{fmt(w.lossMLM)}</td>
              <td className="u512-num">{fmt(w.lossAR)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {last ? <p className="u512-note">The last word has no word on its right, so both views read the same words.</p> : null}

      <p className="u512-hint">Drag the slider or type a number of words. Shift with an arrow key moves by {BIG_STEP}. Pick the hidden word with the buttons.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard, values)}
      </p>
    </div>
  );
}
