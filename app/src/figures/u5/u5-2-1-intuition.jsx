import { useId, useRef, useState } from "react";
import { visibilityGrid } from "../../../../js/core/attention.js";
import { groupCount } from "../figureHelpers.js";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import MaskGrid from "./mask-grid.jsx";
import "./u5-2-1-intuition.css";

const MAX_HEADS = 64; // largest head count offered
const ARROW = { ArrowUp: 1, ArrowDown: -1 };

// Head counts that split the width evenly.
const divisorsOf = (d) => Array.from({ length: Math.min(d, MAX_HEADS) }, (_, i) => i + 1).filter((h) => d % h === 0);

// One head: no "each", no plural.
const headsPhrase = (h, d) => (h === 1 ? `1 head, ${d} numbers wide` : `${h} heads, each ${d / h} numbers wide`);

/** Slider walks the divisor list; box takes listed counts only. */
function headsControl(choices, heads, onChange, d) {
  const last = choices.length - 1;
  const parse = (t) => {
    const s = t.trim();
    return /^\d+$/.test(s) && choices.includes(Number(s)) ? Number(s) : null;
  };
  // Up/down in box step the list: native step lands on non-divisors.
  const boxKey = (e, v) => {
    const dir = ARROW[e.key];
    return dir === undefined ? undefined : choices[Math.min(last, Math.max(0, choices.indexOf(v) + dir))];
  };
  return (
    <NumberSlider
      label="Attention heads"
      name="Attention heads"
      rangeName="Attention heads"
      value={heads}
      onChange={onChange}
      min={choices[0]}
      max={choices[last]}
      slider={{ min: 0, max: last, step: 1, value: choices.indexOf(heads), from: (raw) => choices[Math.round(raw)] }}
      parse={parse}
      partial={(t) => choices.some((c) => String(c).startsWith(t.trim()))}
      boxKey={boxKey}
      valueText={headsPhrase(heads, d)}
      rule={`a head count that divides ${d}: ${choices.join(", ")}`}
    />
  );
}

/** Intuition figure for 5.2.1: head count splits the width; the hidden word picks the framed row of the full grid. */
export default function Intuition521({ values }) {
  const uid = useId();
  // No fallback data: a missing or illegal value throws to FigureBoundary.
  const { dModel: d, tokens: words, heads: startHeads, maskAt: startAt } = values;
  const choices = divisorsOf(d);
  const n = words.length;
  if (!(Number.isInteger(d) && d > 0 && n > 0 && choices.includes(startHeads) && Number.isInteger(startAt) && startAt >= 0 && startAt < n)) {
    throw new Error("5.2.1 intuition: values.dModel, tokens, heads and maskAt are missing or out of range");
  }
  const [heads, setHeads] = useState(startHeads);
  const [at, setAt] = useState(startAt);
  const [heard, setHeard] = useState({ heads: startHeads, at: startAt }); // what live region speaks
  const now = useRef({ heads: startHeads, at: startAt });
  const pa = usePointerAnnounce(() => setHeard({ ...now.current }));

  // Drag fires every frame; live region speaks on release.
  const apply = (patch) => {
    now.current = { ...now.current, ...patch };
    if (patch.heads !== undefined) setHeads(patch.heads);
    if (patch.at !== undefined) setAt(patch.at);
    if (!pa.hold()) setHeard({ ...now.current });
  };

  const attnWeights = values.c.attn; // bind always supplies the grouped count
  const readsOf = (i) => visibilityGrid(n, "full")[i].filter(Boolean).length;
  const scoreNumbers = (h) => groupCount(h * n * n);
  const names = words.map((w, i) => (i === at ? "[MASK]" : w));
  const gap = Math.min(0.4, 20 / heads); // slice gap in bar units, never wider than a slice

  const speak = (s) =>
    `${headsPhrase(s.heads, d)}. Learned attention numbers ${attnWeights}. Score numbers ${scoreNumbers(s.heads)}. Hidden word is position ${s.at + 1} of ${n}: it reads ${readsOf(s.at)} of ${n} tokens, ${s.at} on its left and ${n - 1 - s.at} on its right.`;

  return (
    <div className="u521" ref={pa.ref} role="group" aria-label="Attention heads and the hidden word">
      <div className="u521-controls">{headsControl(choices, heads, (h) => apply({ heads: h }), d)}</div>

      <div className="u521-split">
        <svg className="u521-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect className="u521-track" x="0" y="0" width="100" height="8" />
          {Array.from({ length: heads }, (_, i) => (
            <rect key={i} className="u521-slice" x={(i * 100) / heads + gap / 2} y="1" width={100 / heads - gap} height="6" />
          ))}
        </svg>
        <dl className="u521-facts">
          <div>
            <dt>Model width</dt>
            <dd>{d}</dd>
          </div>
          <div>
            <dt>Head width</dt>
            <dd>{d / heads}</dd>
          </div>
          <div>
            <dt>Learned numbers in the attention block</dt>
            <dd>{attnWeights}</dd>
          </div>
          <div>
            <dt>Score numbers for {n} tokens</dt>
            <dd>{scoreNumbers(heads)}</dd>
          </div>
        </dl>
      </div>

      <fieldset className="u521-hide">
        <legend className="u521-label">Hidden word</legend>
        <div className="u521-choices">
          {words.map((w, i) => (
            <label key={i} className="u521-choice">
              <input type="radio" name={`${uid}-at`} value={i} checked={at === i} onChange={() => apply({ at: i })} />
              {i + 1}. {w}
            </label>
          ))}
        </div>
      </fieldset>

      <MaskGrid n={n} kind="full" target={at} tokens={names} targetLabel="hidden" caption="Full grid: each token reads every token" />
      <p className="u521-reads">
        [MASK] at position {at + 1} reads {readsOf(at)} of {n} tokens: {at} on its left, itself and {n - 1 - at} on its right.
      </p>

      <p className="u521-hint">Drag the slider or type a head count; the up and down arrow keys in the box step through the counts that divide the width.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {speak(heard)}
      </p>
    </div>
  );
}
