import { useId, useState } from "react";
import { NEGATED, normalise } from "../../subjects/u1-1-2.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u1-1-2-intuition.css";

const MAX = 120;
const CLOSING = /^[.,;:!?)\]}%]+$/; // glued to the token before it in the "Left:" line
const STEPS = [
  { key: "lower", label: "Lower-case every token" },
  { key: "dropDot", label: "Drop the full stop and other punctuation" },
  { key: "stop", label: "Remove stop words" },
  { key: "notStop", label: "Count not and no as stop words", needs: "stop" },
];

// Plain text from tokens: closing punctuation attaches to the word before it, no gap before the dot.
const joinTokens = (toks) => toks.reduce((out, t, i) => (i > 0 && CLOSING.test(t) ? out + t : i > 0 ? `${out} ${t}` : t), "");

/** Intuition figure: switch pipeline steps on, watch tokens drop out and the counts change. */
export default function Intuition112({ values }) {
  const uid = useId();
  const practice = values?.s?.sentence ?? "";
  const [text, setText] = useState(practice);
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, practice); // sentence the live region speaks
  const [on, setOn] = useState({ lower: false, dropDot: false, stop: false, notStop: false });

  // Live region waits for a typing pause; blur, Enter and the buttons speak now. Switch changes speak at once.
  const edit = (t) => {
    setText(t);
    schedule(t);
  };
  const load = (t) => {
    setText(t);
    speakNow(t);
  };

  const r = normalise(text, on);
  const leftText = r.left.length ? joinTokens(r.left.map((t) => t.shown)) : "nothing";
  const empty = r.tokens.length === 0;

  const h = normalise(heard, on);
  const heardLeft = h.left.length ? joinTokens(h.left.map((t) => t.shown)) : "nothing";
  const spoken = h.tokens.length === 0 ? "No sentence typed." : `${h.tokens.length} tokens in, ${h.left.length} left, ${h.distinct} distinct. Left: ${heardLeft}${/[.!?]$/.test(heardLeft) ? "" : "."}`;

  return (
    <div className="u112" role="group" aria-label="Pipeline steps on a sentence">
      <div className="u112-field">
        <label htmlFor={`${uid}-text`} className="u112-label">
          Sentence
        </label>
        <input id={`${uid}-text`} type="text" className="u112-text" value={text} maxLength={MAX} autoComplete="off" spellCheck={false} onChange={(e) => edit(e.target.value)} onBlur={() => speakNow()} onKeyDown={(e) => e.key === "Enter" && speakNow()} />
        <div className="u112-load">
          <button type="button" className="ctl" onClick={() => load(practice)}>
            Practice sentence
          </button>
          <button type="button" className="ctl" onClick={() => load(NEGATED)}>
            Negation example
          </button>
        </div>
      </div>

      <fieldset className="u112-steps">
        <legend className="u112-label">Steps to switch on</legend>
        {STEPS.map((s) => {
          const off = s.needs && !on[s.needs];
          return (
            <label key={s.key} className="u112-step" data-off={off || undefined}>
              <input type="checkbox" checked={on[s.key]} disabled={off} onChange={(e) => setOn((o) => ({ ...o, [s.key]: e.target.checked }))} />
              <span>
                {s.label}
                {s.needs ? <span className="u112-hint"> (works only while stop words are removed)</span> : null}
              </span>
            </label>
          );
        })}
      </fieldset>

      {empty ? (
        <p className="u112-empty">Type a sentence to see its tokens.</p>
      ) : (
        <ul className="u112-chips" aria-label="Tokens">
          {r.tokens.map((t, i) => (
            <li key={i} className="u112-chip" data-gone={t.gone ? "" : undefined}>
              <span className="u112-tok">{t.shown}</span>
              {t.gone ? <span className="u112-why">removed: {t.gone}</span> : null}
            </li>
          ))}
        </ul>
      )}

      <dl className="u112-counts">
        <div>
          <dt>Tokens in</dt>
          <dd>{r.tokens.length}</dd>
        </div>
        <div>
          <dt>Tokens left</dt>
          <dd>{r.left.length}</dd>
        </div>
        <div>
          <dt>Distinct tokens left</dt>
          <dd>{r.distinct}</dd>
        </div>
      </dl>
      <p className="u112-left">Left: {leftText}</p>

      <p className="u112-note">Each box switches one step on. A removed token stays on screen, struck through, with the step that removed it.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
    </div>
  );
}
