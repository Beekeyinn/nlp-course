import { useId, useState } from "react";
import { lemmatize, porterStem } from "../../../../js/core/preprocessing.js";
import { PICKS, POS_NAME, howText, inLexicon, ruleList } from "../../subjects/u1-2-3.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u1-2-3-intuition.css";

const MAX = 20;
const POS = ["n", "v", "a"];
const letters = (t) => /^[A-Za-z]+$/.test(t) && t.length <= MAX;

// Everything the cards print for one word and tag; the spoken text reads the same object.
function view(word, pos) {
  const st = porterStem(word);
  const lm = lemmatize(word, pos);
  const known = inLexicon(st.stem);
  const flag = known ? "Stem is in the word list." : st.stem === word ? "Word left unchanged." : "Stem is not in the word list: a key, not a known word.";
  return {
    stem: st.stem,
    rules: ruleList(st.trace),
    flag,
    key: !known && st.stem !== word,
    lemma: lm.lemma,
    how: howText(lm.how),
    same: st.stem === lm.lemma,
  };
}

const article = (noun) => (/^[aeiou]/i.test(noun) ? "an" : "a"); // by sound; POS names here start with a vowel only for adjective/adverb
const say = (word, pos) => {
  const v = view(word, pos);
  return `${word} as ${article(POS_NAME[pos])} ${POS_NAME[pos]}. Stem ${v.stem}. ${v.flag} Lemma ${v.lemma}: ${v.how}. Stem and lemma are ${v.same ? "the same string" : "different strings"}.`;
};

/** Intuition figure: one word, one tag; stemmer and lemmatizer answers side by side. */
export default function Intuition123() {
  const uid = useId();
  const [word, setWord] = useState(PICKS[1][0]);
  const [pos, setPos] = useState(PICKS[1][1]);
  const [draft, setDraft] = useState(null); // text while typing; null = mirror word
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, say(PICKS[1][0], PICKS[1][1])); // typing waits for a pause

  const v = view(word, pos);
  const bad = draft !== null && draft.trim() !== "" && !letters(draft.trim()); // empty = mid-edit, not an error

  const commit = (w, p) => speakNow(say(w, p)); // blur, Enter, buttons speak now

  return (
    <div className="u123" role="group" aria-label="Stem and lemma of one word">
      <div className="u123-controls">
        <label htmlFor={`${uid}-word`} className="u123-label">
          Word
        </label>
        <input
          id={`${uid}-word`}
          type="text"
          className="u123-word"
          value={draft ?? word}
          maxLength={MAX}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-err` : undefined}
          onChange={(e) => {
            const t = e.target.value;
            setDraft(t);
            if (letters(t.trim())) {
              const w = t.trim().toLowerCase();
              setWord(w);
              schedule(say(w, pos));
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(word, pos);
          }}
          onBlur={() => {
            setDraft(null);
            commit(word, pos);
          }}
        />
      </div>
      {bad ? (
        <p id={`${uid}-err`} role="alert" className="u123-error">
          Use letters a to z only, up to {MAX}. The figure keeps the last good word.
        </p>
      ) : null}

      <div className="u123-picks" role="group" aria-labelledby={`${uid}-try`}>
        <span id={`${uid}-try`} className="u123-picks-label">
          Try one:
        </span>
        {PICKS.map(([w, p]) => (
          <button
            key={w}
            type="button"
            className="ctl u123-pick"
            aria-pressed={w === word && p === pos}
            onClick={() => {
              setWord(w);
              setPos(p);
              setDraft(null);
              commit(w, p);
            }}
          >
            {w}
          </button>
        ))}
      </div>

      <fieldset className="u123-set">
        <legend className="u123-legend">Part of speech</legend>
        <div className="u123-opts">
          {POS.map((p) => (
            <label key={p} className="u123-opt">
              <input
                type="radio"
                name={`${uid}-pos`}
                checked={pos === p}
                onChange={() => {
                  setPos(p);
                  commit(word, p);
                }}
              />
              <span>{POS_NAME[p]}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="u123-cards">
        <div className="u123-card" role="group" aria-labelledby={`${uid}-sh`}>
          <p id={`${uid}-sh`} className="u123-card-h">
            Stemmer<span className="u123-card-sub">rules only, ignores the tag</span>
          </p>
          <p className="u123-out" data-key={v.key || undefined}>
            <span className="sr-only">Stem </span>
            {v.stem}
          </p>
          <p className="u123-line">Rules that fired: {v.rules}</p>
          <p className="u123-flag">{v.flag}</p>
        </div>
        <div className="u123-card" role="group" aria-labelledby={`${uid}-lh`}>
          <p id={`${uid}-lh`} className="u123-card-h">
            Lemmatizer<span className="u123-card-sub">word list plus the tag</span>
          </p>
          <p className="u123-out">
            <span className="sr-only">Lemma </span>
            {v.lemma}
          </p>
          <p className="u123-line">Found by: {v.how}</p>
          <p className="u123-flag">{v.same ? "Stem and lemma are the same string." : "Stem and lemma are different strings."}</p>
        </div>
      </div>

      <p className="u123-hint">Type a word, or try one, then change the part of speech and watch which card changes.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {heard}
      </p>
    </div>
  );
}
