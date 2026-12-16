import { useId, useRef, useState } from "react";
import { skipgramPairs, tokenize } from "../../../../js/core/embeddings.js";
import { MathText } from "../../math/MathText.jsx";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u2-4-2-intuition.css";
import { clampInt, wholeIn as wholeInRange } from "../figureHelpers.js";

const MIN_C = 1;
const MAX_C = 5;
const MAX_WORDS = 12;
const FALLBACK = "the cat sat on the mat";

const clampC = (n) => clampInt(n, MIN_C, MAX_C);
const wholeIn = (text) => wholeInRange(text, MIN_C, MAX_C);
const wordsOf = (text) => tokenize(text)[0] ?? [];
const join = (list) => (list.length ? list.join(", ") : "none");

// Pairs by word position (ids 0..n-1), so a repeated word stays two separate targets.
function factsFor(words, t, C) {
  const pairs = skipgramPairs([words.map((_, i) => i)], C);
  const ctx = pairs.filter(([c]) => c === t).map(([, x]) => x);
  return { pairs, ctx, perTarget: words.map((_, i) => pairs.filter(([c]) => c === i).length) };
}

const sayFacts = (words, t, C) => {
  const f = factsFor(words, t, C);
  return `Window ${C} on each side, target ${words[t]}. Context: ${join(f.ctx.map((x) => words[x]))}. ${f.ctx.length} skip-gram pairs for this target. Whole sentence: ${f.pairs.length} skip-gram pairs and ${words.length} CBOW examples.`;
};

/** Intuition figure: type a sentence, pick a target and a window, read off the pairs and the counts. */
export default function Intuition242({ values }) {
  const uid = useId();
  const startText = values?.s?.sentence ?? FALLBACK;
  const startWords = wordsOf(startText);
  const startC = Number.isInteger(values?.C) ? clampC(values.C) : 2;
  const [text, setText] = useState(startText);
  const [words, setWords] = useState(startWords);
  const [target, setTarget] = useState(Math.max(0, startWords.indexOf(values?.s?.target)));
  const [C, setC] = useState(startC);
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror C
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, { words: startWords, t: Math.max(0, startWords.indexOf(values?.s?.target)), C: startC }); // state the live region speaks
  const t = Math.min(target, words.length - 1);
  const cur = useRef({ words, t, C });
  cur.current = { words, t, C };
  const pa = usePointerAnnounce(() => speakNow(cur.current));

  // A drag changes C every frame; the live region only speaks once the pointer is released.
  const apply = (n, speak) => {
    setC(n);
    if (speak) speakNow({ ...cur.current, C: n });
  };

  const { pairs, ctx, perTarget } = factsFor(words, t, C);
  const role = (i) => (i === t ? "target" : ctx.includes(i) ? "context" : "outside");
  const ctxWords = ctx.map((x) => words[x]);

  const parsed = wordsOf(text);
  const badText = text.trim() !== "" && (parsed.length === 0 || parsed.length > MAX_WORDS);
  const badC = draft !== null && draft.trim() !== "" && !wholeIn(draft); // empty = mid-edit, not an error

  const onText = (e) => {
    const next = e.target.value;
    setText(next);
    const w = wordsOf(next);
    if (w.length < 2 || w.length > MAX_WORDS) return;
    // Keep the chosen word: same place if it still holds it, else its first place, else the first word.
    const keep = w[t] === words[t] ? t : Math.max(0, w.indexOf(words[t]));
    setWords(w);
    setTarget(keep);
    schedule({ words: w, t: keep, C });
  };

  return (
    <div className="u242" ref={pa.ref} role="group" aria-label="Context window on a sentence">
      <div className="u242-controls">
        <div className="u242-field u242-field-text">
          <label htmlFor={`${uid}-text`} className="u242-label">
            Sentence
          </label>
          <input
            id={`${uid}-text`}
            type="text"
            className="u242-text"
            value={text}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={badText || undefined}
            aria-describedby={`${uid}-text-hint${badText ? ` ${uid}-text-err` : ""}`}
            onChange={onText}
            onBlur={() => {
              setText(words.join(" "));
              speakNow();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") speakNow();
            }}
          />
        </div>
        <div className="u242-field">
          <label htmlFor={`${uid}-range`} className="u242-label">
            Words on each side, <MathText text="$C$" />
          </label>
          <div className="u242-cbox">
            <input
              id={`${uid}-range`}
              type="range"
              className="u242-range"
              min={MIN_C}
              max={MAX_C}
              step={1}
              value={C}
              onChange={(e) => {
                setDraft(null);
                apply(clampC(Number(e.target.value)), !pa.hold());
              }}
            />
            <input
              type="number"
              className="u242-num"
              aria-label="Words on each side as a number"
              min={MIN_C}
              max={MAX_C}
              step={1}
              value={draft ?? String(C)}
              aria-invalid={badC || undefined}
              aria-describedby={badC ? `${uid}-c-err` : undefined}
              onChange={(e) => {
                const next = e.target.value;
                setDraft(next);
                if (wholeIn(next)) apply(Number(next), true);
              }}
              onBlur={() => setDraft(null)}
            />
          </div>
        </div>
      </div>
      <p id={`${uid}-text-hint`} className="u242-hint">
        Type 2 to {MAX_WORDS} words. The figure keeps the last good sentence.
      </p>
      {badText ? (
        <p id={`${uid}-text-err`} role="alert" className="u242-error">
          Use 2 to {MAX_WORDS} words made of letters or digits.
        </p>
      ) : null}
      {badC ? (
        <p id={`${uid}-c-err`} role="alert" className="u242-error">
          Use a whole number from {MIN_C} to {MAX_C}. The figure keeps the last good value.
        </p>
      ) : null}

      <fieldset className="u242-set">
        <legend className="u242-label">Target word</legend>
        <ul className="u242-chips" role="list">
          {words.map((w, i) => (
            <li key={`${i}-${w}`}>
              <label className="u242-chip" data-role={role(i)}>
                <input type="radio" name={`${uid}-target`} checked={i === t} onChange={() => {
                    setTarget(i);
                    speakNow({ words, t: i, C });
                  }}
                />
                <span className="u242-word">{w}</span>
                <span className="u242-role">{role(i)}</span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      <div className="u242-cards">
        <section className="u242-card" aria-labelledby={`${uid}-sg`}>
          <p id={`${uid}-sg`} className="u242-name">
            Skip-gram: the target in, each context word out
          </p>
          {ctx.length ? (
            <ul className="u242-pairs" role="list">
              {ctx.map((x, k) => (
                <li key={`${x}-${k}`} className="u242-pair">
                  {`(${words[t]}, ${words[x]})`}
                </li>
              ))}
            </ul>
          ) : (
            <p className="u242-none">No context words fit.</p>
          )}
          <p className="u242-count">
            {ctx.length} {ctx.length === 1 ? "pair" : "pairs"} for this target
          </p>
        </section>
        <section className="u242-card" aria-labelledby={`${uid}-cb`}>
          <p id={`${uid}-cb`} className="u242-name">
            CBOW: the context words in, the target out
          </p>
          <p className="u242-flow">
            <span className="u242-pair">{ctxWords.length ? ctxWords.join(", ") : "none"}</span>
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> predicts </span>
            <span className="u242-pair">{words[t]}</span>
          </p>
          <p className="u242-count">1 example for this target</p>
        </section>
      </div>

      <dl className="u242-facts">
        <div>
          <dt>
            Window length <MathText text="$2C+1$" />
          </dt>
          <dd>
            {2 * C + 1} words in a full window
            {ctx.length < 2 * C ? `; this target has only ${ctx.length} context ${ctx.length === 1 ? "word" : "words"}` : ""}
          </dd>
        </div>
        <div>
          <dt>Pairs per target, in order</dt>
          <dd>{`${perTarget.join(" + ")} = ${pairs.length}`}</dd>
        </div>
        <div>
          <dt>Whole sentence</dt>
          <dd>{`${pairs.length} skip-gram pairs, ${words.length} CBOW examples`}</dd>
        </div>
      </dl>

      <p className="u242-hint">Pick a target, then drag the slider or type a window size.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {sayFacts(heard.words, Math.min(heard.t, heard.words.length - 1), heard.C)}
      </p>
    </div>
  );
}
