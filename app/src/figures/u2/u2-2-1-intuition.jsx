import { useEffect, useId, useRef, useState } from "react";
import { BOS, EOS, ngrams, sentenceTokens } from "../../../../js/core/ngram.js";
import { Gram, Tok } from "./u2-2-1-gram.jsx";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-2-1-intuition.css";

const MAX_WORDS = 12;
const MAX_N = 6;
const NAMES = ["unigrams", "bigrams", "trigrams", "four-grams", "five-grams", "six-grams"];
const FALLBACK = "I love studying NLP";

const wordsOf = (text) => sentenceTokens(text, { boundary: false });

const said = (g) => g.map((t) => (t === BOS ? "start marker" : t === EOS ? "end marker" : t)).join(" ");

// One spoken sentence for the whole state; used by the live region.
function describe({ text, n, pos, marks }) {
  const tokens = sentenceTokens(text, { boundary: marks });
  const grams = ngrams(tokens, n);
  const head = `${tokens.length} ${marks ? "tokens" : "words"}, width ${n}`;
  if (!grams.length) return `${head}: the window is wider than the sentence, so no window fits. Count 0.`;
  const at = Math.min(pos, grams.length);
  return `${head}: ${grams.length} ${NAMES[n - 1]}. Window ${at} of ${grams.length}: ${said(grams[at - 1])}.`;
}

/** Intuition figure: type a sentence, pick a width, slide the window and watch L - n + 1 change. */
export default function Intuition221({ values }) {
  const uid = useId();
  const start = typeof values?.s?.studying === "string" && wordsOf(values.s.studying).length ? values.s.studying : FALLBACK;
  const [text, setText] = useState(start); // last good sentence
  const [draft, setDraft] = useState(null); // text in the box while typing; null = mirror text
  const [n, setN] = useState(2);
  const [pos, setPos] = useState(1);
  const [marks, setMarks] = useState(false);

  const tokens = sentenceTokens(text, { boundary: marks });
  const grams = ngrams(tokens, n);
  const count = grams.length;
  const at = Math.min(pos, Math.max(count, 1)); // n or the sentence can shrink under the slider
  const inWindow = (i) => count > 0 && i >= at - 1 && i <= at - 1 + n - 1;
  const bad = draft !== null && wordsOf(draft).length > MAX_WORDS; // empty = mid-edit, not an error

  // Live region: a drag changes the value every frame, so it speaks on release; typing waits for a pause.
  const snap = { text, n, pos, marks };
  const latest = useRef(snap);
  latest.current = snap;
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, snap);
  const flush = () => speakNow(latest.current);
  const pa = usePointerAnnounce(flush);
  const speak = () => {
    if (!pa.hold()) flush();
  };
  useEffect(() => speak(), [n, pos, marks]);
  // Sentence typed and pending: speak it at the press, so the pause cannot fire mid-drag with stale values.
  const slider = { onPointerDown: () => speakNow() };

  const sum = `${tokens.length} − ${n} + 1`;

  return (
    <div className="u221" ref={pa.ref} role="group" aria-label="Sliding an n-gram window along a sentence">
      <div className="u221-controls">
        <div className="u221-field u221-wide">
          <label htmlFor={`${uid}-text`}>Sentence</label>
          <input
            id={`${uid}-text`}
            type="text"
            className="u221-text"
            maxLength={120}
            autoComplete="off"
            spellCheck={false}
            value={draft ?? text}
            aria-invalid={bad || undefined}
            aria-describedby={bad ? `${uid}-hint ${uid}-err` : `${uid}-hint`}
            onChange={(e) => {
              const v = e.target.value;
              setDraft(v);
              const w = wordsOf(v).length;
              if (w >= 1 && w <= MAX_WORDS) {
                setText(v);
                schedule({ ...latest.current, text: v });
              }
            }}
            onBlur={() => {
              setDraft(null);
              speak();
            }}
            onKeyDown={(e) => e.key === "Enter" && speak()}
          />
          <span id={`${uid}-hint`} className="u221-hint">Up to {MAX_WORDS} words.</span>
        </div>

        <div className="u221-field">
          <label htmlFor={`${uid}-n`}>
            Window width <span className="u221-num">{n}</span>
          </label>
          <input
            id={`${uid}-n`}
            type="range"
            className="u221-range"
            min={1}
            max={MAX_N}
            step={1}
            value={n}
            aria-valuetext={`${n} ${n === 1 ? "word" : "words"} wide`}
            onChange={(e) => setN(Number(e.target.value))}
            {...slider}
          />
        </div>

        <div className="u221-field">
          <label htmlFor={`${uid}-pos`}>
            Window position <span className="u221-num">{count ? `${at} of ${count}` : "none fits"}</span>
          </label>
          <input
            id={`${uid}-pos`}
            type="range"
            className="u221-range"
            min={1}
            max={Math.max(count, 1)}
            step={1}
            value={at}
            disabled={count === 0}
            aria-valuetext={count ? `Window ${at} of ${count}` : "No window fits"}
            onChange={(e) => setPos(Number(e.target.value))}
            {...slider}
          />
        </div>

        <label className="u221-check">
          <input type="checkbox" checked={marks} onChange={(e) => setMarks(e.target.checked)} />
          <span>Add start and end markers</span>
        </label>
      </div>

      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u221-error">
          Use at most {MAX_WORDS} words. The figure keeps the last good sentence.
        </p>
      ) : null}

      <ol className="u221-strip" aria-label="Tokens of the sentence">
        {tokens.map((t, i) => (
          <li key={i} className="u221-chip" data-in={inWindow(i) || undefined}>
            <Tok t={t} />
          </li>
        ))}
      </ol>

      <p className="u221-count">
        {count > 0 ? (
          <>
            <span className="u221-eq">{sum} = {count}</span> {NAMES[n - 1]}. Window {at} of {count}: “<Gram g={grams[at - 1]} />”.
          </>
        ) : (
          <>
            <span className="u221-eq">max(0, {sum}) = 0</span>: no window fits, so the count is 0.
          </>
        )}
      </p>

      {count > 0 ? (
        <ol className="u221-list" aria-label={`All ${count} ${NAMES[n - 1]}`}>
          {grams.map((g, i) => (
            <li key={i} className="u221-gram" aria-current={i === at - 1 ? "true" : undefined} data-now={i === at - 1 || undefined}>
              {i === at - 1 ? <span className="u221-now">Now</span> : null}
              <Gram g={g} />
            </li>
          ))}
        </ol>
      ) : null}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {describe(heard)}
      </p>
    </div>
  );
}
