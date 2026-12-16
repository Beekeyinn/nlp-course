import { useId, useState } from "react";
import { countMatrix, termFrequency } from "../../../../js/core/tfidf.js";
import { fmt } from "../../../../js/ui/format.js";
import { bagOf } from "../../subjects/u2-3-1.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u2-3-1-intuition.css";
import { bar } from "../figureHelpers.js";

const MAX_CHARS = 100;
const FALLBACK = "I like NLP I like Python NLP is fun"; // used only if the bound document is missing

// Spoken and printed sentence for one state. A reversed order never changes a count: counts ignore order.
function describe(text, reversed) {
  const bag = bagOf(text);
  const n = bag.tokens.length;
  if (n === 0) return "No words yet. Type a document to see its counts.";
  const tfTotal = bag.tf.reduce((t, x) => t + x, 0);
  return `${n} ${n === 1 ? "word" : "words"}, ${bag.vocab.length} distinct. The counts add up to ${n} and the term frequencies add up to ${fmt(tfTotal)}.${
    reversed ? " The word order is reversed and every count is unchanged." : ""
  }`;
}

/** Intuition figure: edit a document, see one count and one term frequency per distinct word; reverse the order and the counts hold. */
export default function Intuition231({ values }) {
  const uid = useId();
  const start = typeof values?.s?.doc === "string" ? values.s.doc : FALLBACK;
  const [text, setText] = useState(start);
  const [reversed, setReversed] = useState(false);
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, { text: start, reversed: false }); // state the live region speaks

  // Live region waits for a typing pause; blur, Enter and the buttons speak now.
  const edit = (v) => {
    setText(v);
    schedule({ text: v, reversed });
  };

  // Slots come from the typed text; reversing only reorders the words that are counted into them.
  const bag = bagOf(text);
  const n = bag.tokens.length;
  const order = bag.tokens.map((_, i) => i);
  if (reversed) order.reverse();
  const counts = countMatrix([order.map((i) => bag.tokens[i])], bag.vocab)[0];
  const tf = termFrequency([counts])[0];
  const tfTotal = tf.reduce((t, x) => t + x, 0);

  return (
    <div className="u231" role="group" aria-label="Bag of words and term frequency of a document">
      <div className="u231-field">
        <label htmlFor={`${uid}-doc`} className="u231-label">
          Document
        </label>
        <input
          id={`${uid}-doc`}
          type="text"
          className="u231-text"
          value={text}
          maxLength={MAX_CHARS}
          spellCheck={false}
          autoComplete="off"
          aria-describedby={`${uid}-hint`}
          onChange={(e) => edit(e.target.value)}
          onBlur={() => speakNow()}
          onKeyDown={(e) => e.key === "Enter" && speakNow()}
        />
      </div>
      <p id={`${uid}-hint`} className="u231-hint">
        Words are letters and digits; punctuation is ignored. Up to {MAX_CHARS} characters.
      </p>

      <div className="u231-actions">
        <button type="button" className="u231-btn" aria-pressed={reversed} disabled={n === 0} onClick={() => {
            setReversed(!reversed);
            speakNow({ text, reversed: !reversed });
          }}
        >
          Reverse the word order
        </button>
        <button
          type="button"
          className="u231-btn"
          onClick={() => {
            setText(start);
            setReversed(false);
            speakNow({ text: start, reversed: false });
          }}
        >
          Reset to the example
        </button>
      </div>

      {n > 0 ? (
        <>
          <div>
            <p id={`${uid}-words`} className="u231-sub">
              {reversed ? "Words in reverse order" : "Words in order"}
            </p>
            <ol className="u231-words" aria-labelledby={`${uid}-words`}>
              {order.map((i, k) => (
                <li key={k} className="u231-chip">
                  {bag.surface[i]}
                </li>
              ))}
            </ol>
          </div>

          <table className="u231-table">
            <caption className="sr-only">Count and term frequency of each distinct word</caption>
            <thead>
              <tr>
                <th scope="col">Word</th>
                <th scope="col">Count</th>
                <th scope="col">Term frequency</th>
              </tr>
            </thead>
            <tbody>
              {bag.vocab.map((w, j) => (
                <tr key={w}>
                  <th scope="row">{bag.shown[j]}</th>
                  <td className="u231-n">{counts[j]}</td>
                  <td>
                    <span className="u231-share">
                      <svg className="u231-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                        <rect className="u231-track" x="0" y="0" width="100" height="8" />
                        <rect className="u231-fill" x="0" y="0" width={bar(tf[j])} height="8" />
                      </svg>
                      <span className="u231-n">{fmt(tf[j])}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td className="u231-n">{counts.reduce((t, x) => t + x, 0)}</td>
                <td className="u231-n">{fmt(tfTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </>
      ) : null}

      <p className="u231-summary" aria-hidden="true">
        {describe(text, reversed)}
      </p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {describe(heard.text, heard.reversed)}
      </p>
    </div>
  );
}
