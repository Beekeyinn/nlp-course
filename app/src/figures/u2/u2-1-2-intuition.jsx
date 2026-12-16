import { useId, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { tally } from "../../subjects/u2-1-2.js";
import { Matrix } from "../Matrix.jsx";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u2-1-2-intuition.css";

const MAX = 160;

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Spoken summary of the tally: sizes, then the most frequent word(s).
function spoken(t) {
  if (t.N === 0) return "No words to count.";
  const top = Math.max(...t.counts);
  const best = t.vocab.filter((_, i) => t.counts[i] === top);
  const head = `${plural(t.N, "token", "tokens")}, ${plural(t.V, "vocabulary word", "vocabulary words")}.`;
  const p = fmt(top / t.N);
  if (best.length === 1) return `${head} Most frequent: ${best[0]}, ${top} of ${t.N}, probability ${p}.`;
  const list = best.slice(0, 3).join(", ") + (best.length > 3 ? ` and ${best.length - 3} more` : "");
  return `${head} Most frequent, tied: ${list}, ${top} each, probability ${p} each.`;
}

/** Intuition figure: edit a sentence, watch tokens, vocabulary and every word's probability change together. */
export default function Intuition212({ values }) {
  const uid = useId();
  const start = values?.s?.cdb ?? "";
  const [text, setText] = useState(start);
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, start); // text the live region speaks

  // Live region waits for a typing pause; blur, Enter and the example button speak now.
  const edit = (v) => {
    setText(v);
    schedule(v);
  };

  const t = tally(text);
  const blank = text.trim() === "";
  const empty = t.N === 0;
  const total = t.probs.reduce((a, b) => a + b, 0);

  // Bar = share of all tokens; the printed number carries the exact value.
  const rows = t.vocab.map((w, i) => ({
    label: w,
    cells: [
      String(t.counts[i]),
      `${t.counts[i]} / ${t.N}`,
      <span key="p" className="u212-prob">
        <svg className="u212-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <rect className="u212-track" x="0" y="0" width="100" height="8" />
          <rect className="u212-fill" x="0" y="0" width={t.probs[i] * 100} height="8" />
        </svg>
        <span className="u212-val">{fmt(t.probs[i])}</span>
      </span>,
    ],
  }));

  return (
    <div className="u212" role="group" aria-label="Counting the words of a sentence">
      <div className="u212-field">
        <label htmlFor={`${uid}-text`} className="u212-label">
          Sentence
        </label>
        <input
          id={`${uid}-text`}
          type="text"
          className="u212-text"
          value={text}
          maxLength={MAX}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={`${uid}-hint`}
          onChange={(e) => edit(e.target.value)}
          onBlur={() => speakNow()}
          onKeyDown={(e) => e.key === "Enter" && speakNow()}
        />
        <div className="u212-load">
          <button
            type="button"
            className="ctl"
            onClick={() => {
              setText(start);
              speakNow(start);
            }}
          >
            Reset to the example
          </button>
        </div>
      </div>

      {empty ? (
        <p className="u212-empty">{blank ? "Type a sentence to count its words." : "No words found. Use letters or digits."}</p>
      ) : (
        <>
          <ul className="u212-chips" aria-label="Tokens">
            {t.tokens.map((w, i) => (
              <li key={i} className="u212-chip">
                {w}
              </li>
            ))}
          </ul>

          <dl className="u212-counts">
            <div>
              <dt>Tokens, N</dt>
              <dd>{t.N}</dd>
            </div>
            <div>
              <dt>Vocabulary, V</dt>
              <dd>{t.V}</dd>
            </div>
            <div>
              <dt>Probabilities add up to</dt>
              <dd>{fmt(total)}</dd>
            </div>
          </dl>

          <Matrix caption="Probability of each word" columns={["Count", "Count / N", "Probability"]} rows={rows} corner="Word" />
        </>
      )}

      <p id={`${uid}-hint`} className="u212-note">
        Words are lower-cased and punctuation is dropped, so Cat and cat count as one word.
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken(tally(heard))}
      </p>
    </div>
  );
}
