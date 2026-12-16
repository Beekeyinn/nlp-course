import { useId, useState } from "react";
import { charNgrams } from "../../../../js/core/embeddings.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u2-4-5-intuition.css";

const SIZES = [2, 3, 4, 5, 6];
const MAX = 24; // letters; keeps the chip rows short
const DEVANAGARI = /[ऀ-ॿ]/;

const hasSpace = (t) => /\s/.test(t.trim());

/** One row of piece chips. Edge pieces (first and last, marked row only) carry < or > and a heavier border. */
function Chips({ id, label, pieces, edges, lang }) {
  return (
    <div className="u245-group">
      <p id={id} className="u245-name">
        {label}: {pieces.length}
      </p>
      {pieces.length ? (
        <ul className="u245-chips" aria-labelledby={id} lang={lang}>
          {pieces.map((p, i) => (
            <li key={i} className="u245-chip" data-edge={edges && (i === 0 || i === pieces.length - 1) ? "" : undefined}>
              {p}
            </li>
          ))}
        </ul>
      ) : (
        <p className="u245-none">No piece fits: the word is shorter than the window.</p>
      )}
    </div>
  );
}

/** Intuition figure: type a word, pick the window size, see the pieces with and without markers. */
export default function Intuition245({ values }) {
  const uid = useId();
  const practice = values?.s?.word ?? "";
  const nepali = values?.s?.ne0 ?? "";
  const [text, setText] = useState(practice); // what the box shows
  const [word, setWord] = useState(practice); // last word without spaces: the figure reads this
  const startN = SIZES.includes(values?.n) ? values.n : 3;
  const [n, setN] = useState(startN);
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, { word: practice, n: startN }); // word and size the live region speaks

  const load = (w) => {
    setText(w);
    setWord(w);
    speakNow({ word: w, n });
  };

  const bad = hasSpace(text);
  const letters = Array.from(word).length;
  const plain = charNgrams(word, n, n);
  const marked = charNgrams(word, n, n, { boundary: true });
  const distinct = new Set(marked).size;
  const lang = DEVANAGARI.test(word) ? "ne" : undefined;
  const empty = word === "";

  const hp = charNgrams(heard.word, heard.n, heard.n);
  const hm = charNgrams(heard.word, heard.n, heard.n, { boundary: true });
  const spoken = heard.word === "" ? "No word typed." : `${heard.word}, window ${heard.n}: ${hp.length} pieces without markers, ${hm.length} with markers, ${new Set(hm).size} distinct.`;

  const sum = marked.length
    ? `${letters} letters + 2 markers = ${letters + 2} characters, and ${letters + 2} - ${n} + 1 = ${marked.length} pieces.`
    : `${letters} letters + 2 markers = ${letters + 2} characters, fewer than ${n}.`;

  return (
    <div className="u245" role="group" aria-label="Character pieces of a word">
      <div className="u245-field">
        <label htmlFor={`${uid}-word`} className="u245-label">
          Word
        </label>
        <input
          id={`${uid}-word`}
          type="text"
          className="u245-text"
          value={text}
          maxLength={MAX}
          autoComplete="off"
          spellCheck={false}
          lang={DEVANAGARI.test(text) ? "ne" : undefined}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            if (!hasSpace(t)) {
              setWord(t.trim());
              schedule({ word: t.trim(), n });
            }
          }}
          onBlur={() => {
            if (bad) setText(word);
            speakNow();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") speakNow();
          }}
        />
        <div className="u245-load">
          <button type="button" className="ctl" onClick={() => load(practice)}>
            Practice word
          </button>
          <button type="button" className="ctl" onClick={() => load(nepali)}>
            Nepali word
          </button>
        </div>
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u245-error">
          Type one word, without spaces. The figure keeps the last good word.
        </p>
      ) : null}

      <fieldset className="u245-sizes">
        <legend className="u245-label">Window size n (characters per piece)</legend>
        {SIZES.map((s) => (
          <label key={s} className="u245-size">
            <input type="radio" name={`${uid}-n`} checked={n === s} onChange={() => {
                setN(s);
                speakNow({ word, n: s });
              }}
            />
            <span>{s}</span>
          </label>
        ))}
      </fieldset>

      {empty ? (
        <p className="u245-empty">Type a word to see its pieces.</p>
      ) : (
        <>
          <Chips id={`${uid}-plain`} label="Pieces without markers" pieces={plain} lang={lang} />
          <Chips id={`${uid}-marked`} label="Pieces with markers < and >" pieces={marked} edges lang={lang} />
          {lang ? <p className="u245-note u245-script">Pieces are cut by character, so a piece can begin with a vowel sign.</p> : null}
          <dl className="u245-counts">
            <div>
              <dt>Letters</dt>
              <dd>{letters}</dd>
            </div>
            <div>
              <dt>Without markers</dt>
              <dd>{plain.length}</dd>
            </div>
            <div>
              <dt>With markers</dt>
              <dd>{marked.length}</dd>
            </div>
            <div>
              <dt>Distinct with markers</dt>
              <dd>{distinct}</dd>
            </div>
          </dl>
          <p className="u245-sum">{sum}</p>
        </>
      )}

      <p className="u245-note">Letters are counted as Unicode code points. A piece with a heavy border touches a marker.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
    </div>
  );
}
