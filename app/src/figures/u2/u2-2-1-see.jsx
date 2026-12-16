import { useId, useRef } from "react";
import { ngrams, sentenceTokens } from "../../../../js/core/ngram.js";
import { useOverflow } from "../useOverflow.js";
import { Gram, Tok } from "./u2-2-1-gram.jsx";
import "./u2-2-1-intuition.css";
import { scrollRegion } from "../scrollRegion.js";

// Group i = windows of width i + 1 (steps 0-3); "marks" = bigrams once the markers are added (step 4).
const NAMES = ["Unigrams", "Bigrams", "Trigrams", "Four-grams"];

/** See-it figure for 2.2.1: windows of growing width under the words, then the markers; no pipeline, so no Flow. */
export default function See221({ step = 0, values, animate = true }) {
  const uid = useId();
  const at = Math.min(Math.max(step, 0), 4);
  const withMarks = at === 4;
  const tokens = sentenceTokens(values.s.studying, { boundary: withMarks });
  // Groups on show: every width up to this step, or just the bigrams once markers are in.
  const groups = withMarks
    ? [{ id: "marks", n: 2, name: "Bigrams with markers" }]
    : NAMES.slice(0, at + 1).map((name, i) => ({ id: `g${i + 1}`, n: i + 1, name }));

  // Board width follows the step; focusable and named only while it scrolls sideways.
  const scroller = useRef(null);
  const over = useOverflow(scroller, at);

  return (
    <div
      ref={scroller}
      className="u221-scroll"
      {...scrollRegion(over, "N-gram windows")}
    >
      <div className="u221-board" style={{ "--cols": tokens.length }}>
        <ol className="u221-grid" aria-label={withMarks ? "Tokens with markers" : "Words"}>
          {tokens.map((t, i) => (
            <li key={i}>
              <Tok t={t} />
            </li>
          ))}
        </ol>
        {groups.map((g, k) => {
          const grams = ngrams(tokens, g.n);
          const now = k === groups.length - 1;
          return (
            <div key={g.id} className="u221-group" data-now={now || undefined} data-animate={(animate && now) || undefined}>
              <p id={`${uid}-${g.id}`} className="u221-name">
                {g.name}: {grams.length}
              </p>
              {/* Width 1 sits on one row; wider windows overlap, so each takes its own row, one word further along. */}
              <ol className="u221-grid" aria-labelledby={`${uid}-${g.id}`}>
                {grams.map((gram, i) => (
                  <li key={i} className="u221-win" style={{ gridColumn: `${i + 1} / span ${g.n}`, gridRow: g.n === 1 ? 1 : i + 1 }}>
                    <Gram g={gram} />
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </div>
    </div>
  );
}
