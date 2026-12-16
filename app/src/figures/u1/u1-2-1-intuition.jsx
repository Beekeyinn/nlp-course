import { useId, useState } from "react";
import { END, isWord } from "../../../../js/core/preprocessing.js";
import { LEVEL_TEXT, MAX_LEN, levelsOf } from "../../subjects/u1-2-1.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u1-2-1-intuition.css";

// pick = row tokens; unit = noun after count.
const ROWS = [
  { id: "chars", name: "Character", unit: "characters", pick: (l) => l.chars, punct: true },
  { id: "sub", name: "Subword", unit: "pieces", pick: (l) => l.subword, punct: true, hint: "Pieces come from a tiny practice corpus. An underscore ends a word." },
  { id: "rule", name: "Word, split by rules", unit: "tokens", pick: (l) => l.rule, punct: true, hint: "Punctuation becomes its own token (dashed outline)." },
  { id: "space", name: "Word, split at spaces", unit: "tokens", pick: (l) => l.spaces, hint: "Punctuation stays glued to the word." },
  { id: "sent", name: "Sentence", unit: "sentences", pick: (l) => l.sentences },
];

const plural = (n, unit) => (n === 1 ? unit.replace(/s$/, "") : unit);

// End marker -> "_" plus spoken "word end".
function Chip({ t, punct }) {
  const ends = t.endsWith(END);
  const base = ends ? t.slice(0, -END.length) : t;
  const dashed = punct && base !== "" && !isWord(base);
  return (
    <li className="u121-chip" data-punct={dashed || undefined}>
      {dashed ? <span className="sr-only">punctuation </span> : null}
      {base}
      {ends ? (
        <>
          <span aria-hidden="true">_</span>
          <span className="sr-only"> word end</span>
        </>
      ) : null}
    </li>
  );
}

const say = (l) =>
  ROWS.map((r) => {
    const n = r.pick(l).length;
    return `${n} ${plural(n, r.unit)}`;
  }).join(", ");

/** Intuition figure: type a sentence, see it cut at five levels with a live count each. */
export default function Intuition121({ values }) {
  const uid = useId();
  const start = values?.s?.level ?? LEVEL_TEXT;
  const [text, setText] = useState(start);
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, start); // text the live region speaks

  // Typing waits for pause; blur, Enter, button speak now.
  const edit = (t) => {
    setText(t);
    schedule(t);
  };

  const levels = levelsOf(text);
  const empty = text.trim() === "";

  return (
    <div className="u121" role="group" aria-label="One sentence cut at five levels">
      <div className="u121-controls">
        <label htmlFor={`${uid}-in`} className="u121-label">
          Sentence
        </label>
        <input
          id={`${uid}-in`}
          type="text"
          className="u121-in"
          value={text}
          maxLength={MAX_LEN}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={`${uid}-hint`}
          onChange={(e) => edit(e.target.value)}
          onBlur={() => speakNow()}
          onKeyDown={(e) => {
            if (e.key === "Enter") speakNow();
          }}
        />
        <button type="button" className="ctl" onClick={() => {
            setText(start);
            speakNow(start);
          }}>
          Reset to the example
        </button>
      </div>
      <p id={`${uid}-hint`} className="u121-hint">
        Type up to {MAX_LEN} characters. Each row cuts the same sentence and prints its count.
      </p>

      <ul className="u121-rows" role="list">
        {ROWS.map((r) => {
          const toks = r.pick(levels);
          return (
            <li key={r.id} className="u121-row">
              <p id={`${uid}-${r.id}`} className="u121-name">
                {r.name}
                <span className="u121-count">
                  {toks.length} {plural(toks.length, r.unit)}
                </span>
              </p>
              {toks.length ? (
                <ul className="u121-chips" role="list" aria-labelledby={`${uid}-${r.id}`}>
                  {toks.map((t, i) => (
                    <Chip key={`${i}-${t}`} t={t} punct={r.punct} />
                  ))}
                </ul>
              ) : (
                <p className="u121-none">{empty ? "Type a sentence to see its tokens." : "No tokens at this level."}</p>
              )}
              {r.hint ? <p className="u121-rowhint">{r.hint}</p> : null}
            </li>
          );
        })}
      </ul>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {heard.trim() === "" ? "The sentence is empty, so every level has no tokens." : `Counts: ${say(levelsOf(heard))}.`}
      </p>
    </div>
  );
}
