import { useId, useState } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { FIRST, MAX_LEN, displayMap, followers } from "../../subjects/u2-1-1.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u2-1-1-intuition.css";
import { bar } from "../figureHelpers.js";

const FALLBACK = ["I love AI", "I love NLP", "I love Python"]; // used only if the bound corpus is missing
const nameFn = (ss) => {
  const names = displayMap(ss);
  return (t) => names.get(t) ?? t;
};

/** Intuition figure: edit the sentences, pick a word, see how the counts after it become probabilities. */
export default function Intuition211({ values }) {
  const uid = useId();
  const start = Array.isArray(values?.s?.corpus) && values.s.corpus.length === 3 ? values.s.corpus : FALLBACK;
  const [sentences, setSentences] = useState(start);
  const [pick, setPick] = useState(FIRST);

  // Live region waits for a typing pause; blur, Enter and a new word pick speak now.
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, { sentences: start, pick: FIRST });
  const edit = (i, value) => {
    const next = sentences.map((x, j) => (j === i ? value : x));
    setSentences(next);
    schedule({ sentences: next, pick });
  };

  // The picked word may vanish from an edited sentence: fall back to the first word left.
  const view = (ss, pk) => {
    const probe = followers(ss, pk);
    const word = probe.vocab.includes(pk) ? pk : probe.vocab[0];
    const { total, rows } = word === undefined ? { total: 0, rows: [] } : word === pk ? probe : followers(ss, word);
    return { probe, word, total, rows, nameOf: nameFn(ss) };
  };
  const { probe, word, total, rows, nameOf } = view(sentences, pick);

  const said = view(heard.sentences, heard.pick);
  const summary =
    said.word === undefined
      ? "No words yet. Type a sentence."
      : said.total === 0
        ? `Nothing follows ${said.nameOf(said.word)} in these sentences, so its probability is undefined.`
        : `After ${said.nameOf(said.word)}, ${said.total} ${said.total === 1 ? "pair starts" : "pairs start"} with it. ${said.rows
            .map((r) => `${said.nameOf(r.word)} ${r.count} of ${said.total}, probability ${fmt(r.p)}`)
            .join(". ")}.`;
  const none = word === undefined;

  return (
    <div className="u211" role="group" aria-label="Next-word probabilities from counted sentences">
      <fieldset className="u211-box">
        <legend className="u211-legend">Training sentences</legend>
        {sentences.map((s, i) => (
          <div key={i} className="u211-field">
            <label htmlFor={`${uid}-s${i}`} className="u211-label">
              Sentence {i + 1}
            </label>
            <input
              id={`${uid}-s${i}`}
              type="text"
              className="u211-text"
              value={s}
              maxLength={MAX_LEN}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => edit(i, e.target.value)}
              onBlur={() => speakNow()}
              onKeyDown={(e) => e.key === "Enter" && speakNow()}
            />
          </div>
        ))}
      </fieldset>

      <fieldset className="u211-box">
        <legend className="u211-legend">Word to continue</legend>
        {none ? (
          <p className="u211-empty">Type at least one word in a sentence to pick from.</p>
        ) : (
          <div className="u211-radios">
            {probe.vocab.map((t) => (
              <label key={t} className="u211-radio">
                <input type="radio" name={`${uid}-word`} checked={t === word} onChange={() => {
                    setPick(t);
                    speakNow({ sentences, pick: t });
                  }} />
                <span>{nameOf(t)}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>

      {none ? null : (
        <div className="u211-out">
          {total === 0 ? (
            <p className="u211-empty">
              Nothing follows “{nameOf(word)}” in these sentences, so there are no counts to divide: its probability is undefined, not zero.
            </p>
          ) : (
            <>
              <p id={`${uid}-out`} className="u211-name">
                After “{nameOf(word)}”: {total} {total === 1 ? "pair starts" : "pairs start"} with it
              </p>
              <ul className="u211-bars" role="list" aria-labelledby={`${uid}-out`}>
                {rows.map((r) => (
                  <li key={r.word} className="u211-bar">
                    <span className="u211-word">
                      {nameOf(r.word)}
                      <span className="u211-count">
                        {r.count} of {total}
                      </span>
                    </span>
                    <svg className="u211-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <rect className="u211-track" x="0" y="0" width="100" height="8" />
                      <rect className="u211-fill" x="0" y="0" width={bar(r.p)} height="8" />
                    </svg>
                    <span className="u211-val">{fmt(r.p)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      <div className="u211-actions">
        <button
          type="button"
          className="u211-reset"
          onClick={() => {
            setSentences(start);
            setPick(FIRST);
            speakNow({ sentences: start, pick: FIRST });
          }}
        >
          Reset to the example
        </button>
        <p className="u211-hint">Edit a sentence or pick another word. The bars update as you type.</p>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {summary}
      </p>
    </div>
  );
}
