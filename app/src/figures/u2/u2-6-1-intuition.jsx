import { useId, useRef, useState } from "react";
import { cosine } from "../../../../js/core/tfidf.js";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import "./u2-6-1-intuition.css";
import { bar } from "../figureHelpers.js";
import { scrollRegion } from "../scrollRegion.js";


const indexOr = (vocab, w, fallback) => (vocab.indexOf(w) >= 0 ? vocab.indexOf(w) : fallback);

/** Intuition figure: pick two words, read their neighbour-count rows and the cosine between them. */
export default function Intuition261({ values }) {
  const uid = useId();
  const { vocab, M, sentences, window: span } = values;
  const [a, setA] = useState(indexOr(vocab, "cat", 0));
  const [b, setB] = useState(indexOr(vocab, "dog", 1));
  const scroller = useRef(null);
  const over = useOverflow(scroller, vocab.length);

  const rowA = M[a];
  const rowB = M[b];
  const cos = cosine(rowA, rowB);
  const ok = Number.isFinite(cos); // all-zero row: cosine undefined, say so instead of a number
  const shared = vocab.filter((_, j) => rowA[j] > 0 && rowB[j] > 0);
  const same = a === b;

  const verdict = !ok
    ? "undefined: one row is all zeros"
    : shared.length === 0
      ? "no neighbour in common"
      : cos > 0.9999
        ? "the rows point the same way"
        : "the rows overlap partly";
  const names = same ? `${vocab[a]} with itself` : `${vocab[a]} and ${vocab[b]}`;
  const shareText = shared.length === 0 ? "no shared neighbours" : `shared neighbours: ${shared.join(", ")}`;
  const spoken = `${names}: ${shareText}. Cosine ${ok ? fmt(cos) : "undefined"}, ${verdict}.`;

  const picker = (legend, pick, set, key) => (
    <fieldset className="u261-set">
      <legend className="u261-legend-label">{legend}</legend>
      <div className="u261-opts">
        {vocab.map((w, i) => (
          <label key={w} className="u261-opt">
            <input type="radio" name={`${uid}-${key}`} checked={pick === i} onChange={() => set(i)} />
            <span>{w}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  return (
    <div className="u261" role="group" aria-label="Compare the neighbours of two words">
      <div className="u261-controls">
        {picker("First word", a, setA, "a")}
        {picker("Second word", b, setB, "b")}
      </div>

      <div>
        <p id={`${uid}-text`} className="u261-text-label">
          The text
        </p>
        <ul className="u261-text" aria-labelledby={`${uid}-text`}>
          {sentences.map((s) => (
            <li key={s.join(" ")}>{s.join(" ")}</li>
          ))}
        </ul>
      </div>

      <div
        ref={scroller}
        className="u261-scroll"
        {...scrollRegion(over, "Neighbour counts")}
      >
        <table className="u261-map">
          <caption>
            Neighbour counts, window {span}: one row per chosen word, one column per neighbour
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Word</span>
              </th>
              {vocab.map((w, j) => (
                <th key={w} scope="col">
                  {w}
                  {rowA[j] > 0 && rowB[j] > 0 ? <span className="u261-mark">shared</span> : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ["first", a, rowA],
              ["second", b, rowB],
            ].map(([slot, i, row]) => (
              <tr key={slot}>
                <th scope="row">{vocab[i]}</th>
                {row.map((n, j) => (
                  <td key={vocab[j]} data-shared={(rowA[j] > 0 && rowB[j] > 0) || undefined}>
                    {n}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <ul className="u261-bars" aria-label="Cosine of the two rows">
          <li className="u261-bar">
            <span className="u261-name">{names}</span>
            <svg className="u261-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u261-track" x="0" y="0" width="100" height="8" />
              {ok ? <rect className="u261-fill" x="0" y="0" width={bar(cos)} height="8" /> : null}
            </svg>
            <span className="u261-val">{ok ? fmt(cos) : "undefined"}</span>
          </li>
        </ul>
        <p className="u261-result">
          Cosine {ok ? fmt(cos) : "undefined"}: {verdict}.
        </p>
      </div>

      <p className="u261-hint">Pick a word in each group. The bar shows the cosine of the two rows, from 0 to 1.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {spoken}
      </p>
    </div>
  );
}
