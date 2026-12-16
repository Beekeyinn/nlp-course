import { useId, useRef, useState } from "react";
import { cosine, mixVectors } from "../../../../js/core/embeddings.js";
import { fmt } from "../../../../js/ui/format.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-6-2-intuition.css";
import { bar, clampInt, wholeIn as wholeInRange } from "../figureHelpers.js";

const MIN = 0;
const MAX = 100;
const BIG_STEP = 10; // Shift + arrow

const clamp = (n) => clampInt(n, MIN, MAX);
const wholeIn = (text) => wholeInRange(text, MIN, MAX);
// Cosines of these non-negative toy vectors sit in 0..1; clamp keeps a bar inside its track anyway.

// The one static vector: pct percent of the finance sense, the rest river. Never a zero vector, so no NaN cosine.
function readFor(pct, values) {
  const blend = mixVectors(values.finance, values.river, pct / 100);
  const senses = [
    { id: "fin", name: "Finance sense", c: cosine(blend, values.finance) },
    { id: "riv", name: "River sense", c: cosine(blend, values.river) },
  ];
  const words = Object.entries(values.neighbourVecs)
    .map(([w, v]) => ({ w, c: cosine(blend, v) }))
    .sort((a, b) => b.c - a.c);
  return { senses, words };
}

const say = (pct, r) =>
  `Finance share ${pct} percent. Cosine with the finance sense ${fmt(r.senses[0].c)}, with the river sense ${fmt(r.senses[1].c)}. Closest word ${r.words[0].w} at ${fmt(r.words[0].c)}.`;

function Bar({ value }) {
  return (
    <svg className="u262-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <rect className="u262-track" x="0" y="0" width="100" height="8" />
      <rect className="u262-fill" x="0" y="0" width={bar(value)} height="8" />
    </svg>
  );
}

/** Intuition figure: change the share of each sense in one static vector and watch cosines and ranks move. */
export default function Intuition262({ values }) {
  const uid = useId();
  const start = clamp(values.share * 100);
  const [pct, setPct] = useState(start);
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror pct
  const [heard, setHeard] = useState(start); // value the live region speaks
  const now = useRef(start);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes pct every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setPct(n);
    if (!pa.hold()) setHeard(n);
  };
  const onKeyDown = (e) => {
    const d = { ArrowRight: BIG_STEP, ArrowUp: BIG_STEP, ArrowLeft: -BIG_STEP, ArrowDown: -BIG_STEP }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(null);
    apply(clamp(pct + d));
  };

  const r = readFor(pct, values);
  const bad = draft !== null && draft.trim() !== "" && !wholeIn(draft); // empty = mid-edit, not an error

  return (
    <div className="u262" ref={pa.ref} role="group" aria-label="One static vector for two senses of a word">
      <div className="u262-controls">
        <label htmlFor={`${uid}-range`} className="u262-label">
          Finance share of the vector (percent)
        </label>
        <input
          id={`${uid}-range`}
          type="range"
          className="u262-range"
          min={MIN}
          max={MAX}
          step={1}
          value={pct}
          onChange={(e) => {
            setDraft(null);
            apply(clamp(Number(e.target.value)));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u262-num"
          aria-label="Finance share as a number"
          min={MIN}
          max={MAX}
          step={1}
          value={draft ?? String(pct)}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const text = e.target.value;
            setDraft(text);
            if (wholeIn(text)) apply(Number(text));
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setDraft(null)}
        />
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u262-error">
          Use a whole number from {MIN} to {MAX}. The figure keeps the last good value.
        </p>
      ) : null}
      <p className="u262-mix">
        Finance {pct} percent, river {MAX - pct} percent
      </p>

      <div className="u262-cols">
        <div className="u262-col">
          <p id={`${uid}-senses`} className="u262-name">
            Cosine of the blend with each sense
          </p>
          <ul className="u262-bars" role="list" aria-labelledby={`${uid}-senses`}>
            {r.senses.map((s) => (
              <li key={s.id} className="u262-bar">
                <span className="u262-key">{s.name}</span>
                <Bar value={s.c} />
                <span className="u262-val">{fmt(s.c)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="u262-col">
          <p id={`${uid}-words`} className="u262-name">
            Neighbour words, closest first
          </p>
          <ol className="u262-bars" role="list" aria-labelledby={`${uid}-words`}>
            {r.words.map((x, i) => (
              <li key={x.w} className="u262-bar">
                <span className="u262-key">
                  {i + 1}. {x.w}
                </span>
                <Bar value={x.c} />
                <span className="u262-val">{fmt(x.c)}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <p className="u262-hint">Drag the slider or type a share. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(heard, readFor(heard, values))}
      </p>
    </div>
  );
}
