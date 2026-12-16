import { useId, useMemo, useRef, useState } from "react";
import { scalePow } from "d3-scale";
import { cooccurrence } from "../../../../js/core/embeddings.js"; // GloVe variant (1/d), not tfidf.cooccurrence
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import "./u2-4-4-intuition.css";
import { scrollRegion } from "../scrollRegion.js";

const MAX_MIX = 50; // percent of purple at the top count: keeps the printed number readable (>= 4.5:1)
// sqrt scale, same pattern as the 4.2.5 heat: small counts stay visibly apart from 0.
const heat = scalePow().exponent(0.5).domain([0, 1]).range([0, MAX_MIX]).clamp(true);

// 1/d weights print at 4 dp in every cell; plain counts are whole numbers and print as such. Never a mix in one matrix.
const show = (x, decay) => (decay ? fmt(x) : String(x));

const WEIGHTS = [
  { id: "decay", label: "1/d: nearer pairs count more", decay: true },
  { id: "plain", label: "1: every pair counts the same", decay: false },
];

/** Intuition figure: choose the window and the weighting, read the whole co-occurrence matrix. */
export default function Intuition244({ values }) {
  const uid = useId();
  const { sentences, wb } = values;
  const maxWin = Math.max(...sentences.map((s) => s.length)) - 1; // a wider window adds no pair
  const windows = Array.from({ length: maxWin }, (_, i) => i + 1);
  const [win, setWin] = useState(Math.min(Math.max(values.window, 1), maxWin));
  const [weight, setWeight] = useState("decay");
  const scroller = useRef(null);

  const mode = WEIGHTS.find((w) => w.id === weight);
  const { words, X } = useMemo(() => cooccurrence(sentences, win, { decay: mode.decay }), [sentences, win, mode]);
  // Colour scale fixed to the largest count any choice can give, so switching never re-stretches it.
  const top = useMemo(() => Math.max(...cooccurrence(sentences, maxWin, { decay: false }).X.flat()), [sentences, maxWin]);
  const over = useOverflow(scroller, words.length);

  const row = words.indexOf(wb);
  const others = words.map((w, j) => ({ w, x: X[row][j] })).filter((c) => c.w !== wb);
  const readout = others.map((c) => `${c.w} ${show(c.x, mode.decay)}`).join(", ");
  const spoken = `Window ${win}, ${mode.decay ? "weight 1 over the distance" : "every pair counts 1"}. Row of ${wb}: ${readout}.`;

  return (
    <div className="u244" role="group" aria-label="Co-occurrence matrix reader">
      <div className="u244-controls">
        <fieldset className="u244-set">
          <legend className="u244-legend-label">Window size</legend>
          <div className="u244-opts">
            {windows.map((n) => (
              <label key={n} className="u244-opt">
                <input type="radio" name={`${uid}-win`} checked={win === n} onChange={() => setWin(n)} />
                <span>{n}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="u244-set">
          <legend className="u244-legend-label">Weight of a pair</legend>
          <div className="u244-opts">
            {WEIGHTS.map((w) => (
              <label key={w.id} className="u244-opt">
                <input type="radio" name={`${uid}-wt`} checked={weight === w.id} onChange={() => setWeight(w.id)} />
                <span>{w.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div
        ref={scroller}
        className="u244-scroll"
        {...scrollRegion(over, "Co-occurrence matrix")}
      >
        <table className="u244-map">
          <caption>Co-occurrence counts: each cell adds up the weights of one word pair over all sentences</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Word</span>
              </th>
              {words.map((w) => (
                <th key={w} scope="col">
                  {w}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {words.map((w, i) => (
              <tr key={w}>
                <th scope="row" data-on={i === row || undefined}>
                  {w}
                  {i === row ? <span className="u244-mark">reading</span> : null}
                </th>
                {X[i].map((x, j) => (
                  <td key={words[j]} className="u244-cell" style={{ "--heat": `${heat(x / top)}%` }} data-on={i === row || undefined}>
                    {show(x, mode.decay)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="u244-key">
        <span className="u244-end">Pale = {show(0, mode.decay)}</span>
        <span className="u244-ramp" aria-hidden="true" />
        <span className="u244-end">deep = {show(top, mode.decay)}</span>
      </p>

      <p className="u244-readout">
        Row of <strong>{wb}</strong>: {readout}.
      </p>
      <p className="u244-hint">Pick a window and a weighting. Compare the row of {wb} with its column.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
    </div>
  );
}
