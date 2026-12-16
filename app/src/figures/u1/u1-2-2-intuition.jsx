import { useId, useRef, useState } from "react";
import { bpeEncode, bpeTrain, initWords, pairCounts, parseCorpus } from "../../../../js/core/preprocessing.js";
import { CORPUS, NEW_WORD } from "../../subjects/u1-2-2.js";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import "./u1-2-2-intuition.css";
import { bar, clampInt, wholeIn as wholeInRange } from "../figureHelpers.js";

const MIN = 0;
const BIG_STEP = 5; // Shift + arrow
const SHOWN = 5; // pair bars drawn

// Whole training run once per load; the slider only picks a prefix of it.
const START = initWords(parseCorpus(CORPUS));
const RUN = bpeTrain(START, 500);
const MAX = RUN.merges.length;

const clamp = (n) => clampInt(n, MIN, MAX);
const wholeIn = (text) => wholeInRange(text, MIN, MAX);
const symbolsIn = (words) => words.reduce((t, w) => t + w.count * w.symbols.length, 0);
// Screen readers would spell the marker out as markup.
const spoken = (s) => s.replace(/\s*<\/w>/g, " end marker");

// State after k merges: corpus, pair table for merge k+1, merged symbols, new word pieces.
function stateAt(k) {
  const made = RUN.merges.slice(0, k);
  const words = k ? RUN.trace[k - 1].words : START;
  const counts = pairCounts(words);
  const top = counts[0]?.count ?? 0;
  return {
    words,
    counts: counts.slice(0, SHOWN),
    top,
    tied: counts.filter((c) => c.count === top).length,
    merged: new Set(made.map((m) => m.symbol)),
    mergedList: made.map((m) => m.symbol),
    symbols: symbolsIn(words),
    vocab: RUN.base.length + k,
    pieces: bpeEncode(NEW_WORD, made),
  };
}

const pairText = (c) => `${c.pair[0]} + ${c.pair[1]}`;

function say(k, s) {
  const next = s.counts[0];
  const nextText = next
    ? `Next pair ${spoken(pairText(next))}, ${next.count} times${s.tied > 1 ? `, tied with ${s.tied - 1} other ${s.tied > 2 ? "pairs" : "pair"}` : ""}.`
    : "No pair is left to merge.";
  return `${k} ${k === 1 ? "merge" : "merges"} done. The corpus has ${s.symbols} symbols and the vocabulary ${s.vocab}. ${nextText} ${NEW_WORD} is ${s.pieces.length} pieces: ${spoken(s.pieces.join(" "))}.`;
}

function Chips({ symbols, merged }) {
  return (
    <span className="u122-chips" aria-hidden="true">
      {symbols.map((t, i) => (
        <span key={`${i}-${t}`} className="u122-chip" data-merged={merged.has(t) || undefined}>
          {t}
        </span>
      ))}
    </span>
  );
}

/** Intuition figure: move the merge count, watch the pair counts and the words change. */
export default function Intuition122() {
  const uid = useId();
  const [k, setK] = useState(0);
  const [draft, setDraft] = useState(null); // text in the number box while typing; null = mirror k
  const [heard, setHeard] = useState(0); // value the live region speaks
  const now = useRef(0);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // A drag changes k every frame; the live region only speaks once the pointer is released.
  const apply = (n) => {
    now.current = n;
    setK(n);
    if (!pa.hold()) setHeard(n);
  };
  const onKeyDown = (e) => {
    const d = { ArrowRight: BIG_STEP, ArrowUp: BIG_STEP, ArrowLeft: -BIG_STEP, ArrowDown: -BIG_STEP }[e.key];
    if (!e.shiftKey || d === undefined) return;
    e.preventDefault();
    setDraft(null);
    apply(clamp(k + d));
  };

  const s = stateAt(k);
  const bad = draft !== null && draft.trim() !== "" && !wholeIn(draft); // empty = mid-edit, not an error
  const lead = s.counts[0];

  return (
    <div className="u122" ref={pa.ref} role="group" aria-label="Byte-pair encoding, merge by merge">
      <div className="u122-controls">
        <label htmlFor={`${uid}-range`} className="u122-label">
          Merges done
        </label>
        <input
          id={`${uid}-range`}
          type="range"
          className="u122-range"
          min={MIN}
          max={MAX}
          step={1}
          value={k}
          onChange={(e) => {
            setDraft(null);
            apply(clamp(Number(e.target.value)));
          }}
          onKeyDown={onKeyDown}
        />
        <input
          type="number"
          className="u122-num"
          aria-label="Merges done as a number"
          min={MIN}
          max={MAX}
          step={1}
          value={draft ?? String(k)}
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
        <p id={`${uid}-err`} role="alert" className="u122-error">
          Use a whole number from {MIN} to {MAX}. The figure keeps the last good value.
        </p>
      ) : null}

      <div className="u122-panels">
        <div className="u122-panel" role="group" aria-labelledby={`${uid}-pairs`}>
          <h3 id={`${uid}-pairs`} className="u122-name">
            Pair counts for the next merge
          </h3>
          {lead ? (
            <>
              <ul className="u122-bars" role="list">
                {s.counts.map((c, i) => (
                  <li key={pairText(c)} className="u122-bar" data-pick={i === 0 || undefined}>
                    <span className="u122-pair">{pairText(c)}</span>
                    <svg className="u122-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                      <rect className="u122-track" x="0" y="0" width="100" height="8" />
                      <rect className="u122-fill" x="0" y="0" width={bar(c.count / s.top)} height="8" />
                    </svg>
                    <span className="u122-val">{c.count}</span>
                    <span className="u122-tag">{i === 0 ? "picked" : c.count === s.top ? "tied" : ""}</span>
                  </li>
                ))}
              </ul>
              <p className="u122-note">
                {s.tied > 1 ? `${s.tied} pairs tie at ${s.top}: the pair seen first is picked.` : `${pairText(lead)} is the only pair at ${s.top}.`}
              </p>
            </>
          ) : (
            <p className="u122-note">No pair is left: every word is one symbol.</p>
          )}
        </div>

        <div className="u122-panel" role="group" aria-labelledby={`${uid}-words`}>
          <h3 id={`${uid}-words`} className="u122-name">
            Corpus now
          </h3>
          <ul className="u122-words" role="list">
            {s.words.map((w) => (
              <li key={w.word} className="u122-word">
                <span className="u122-wname">
                  {w.word} ×{w.count}
                </span>
                <Chips symbols={w.symbols} merged={s.merged} />
                <span className="sr-only">{spoken(w.symbols.join(" "))}</span>
              </li>
            ))}
            <li className="u122-word u122-new">
              <span className="u122-wname">{NEW_WORD} (new)</span>
              <Chips symbols={s.pieces} merged={s.merged} />
              <span className="sr-only">{spoken(s.pieces.join(" "))}</span>
            </li>
          </ul>
          <p className="u122-note">
            {s.symbols} symbols in the corpus, vocabulary {s.vocab}. Merged so far: {s.mergedList.length ? s.mergedList.join(", ") : "none"}.
          </p>
        </div>
      </div>

      <p className="u122-hint">A thick outline marks a merged symbol. Drag the slider or type a number. Shift with an arrow key moves by {BIG_STEP}.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(heard, stateAt(heard))}
      </p>
    </div>
  );
}
