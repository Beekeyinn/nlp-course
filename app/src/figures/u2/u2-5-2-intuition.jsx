import { useId, useMemo, useState } from "react";
import { scaleLinear } from "d3-scale";
import { cosine, euclidean } from "../../../../js/core/embeddings.js";
import { fmt } from "../../../../js/ui/format.js";
import "./u2-5-2-intuition.css";

const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

// Others ranked twice; rank maps give place in the other list.
function rankings(query, royal) {
  const rows = Object.keys(royal)
    .filter((w) => w !== query)
    .map((word) => ({ word, d: euclidean(royal[query], royal[word]), c: cosine(royal[query], royal[word]) }));
  const byD = [...rows].sort((a, b) => a.d - b.d);
  const byC = [...rows].sort((a, b) => b.c - a.c);
  const place = (list) => Object.fromEntries(list.map((r, i) => [r.word, i + 1]));
  return { byD, byC, rankD: place(byD), rankC: place(byC) };
}

// Farthest pair fixes distance scale: bars never rescale between words.
function axes(royal) {
  const names = Object.keys(royal);
  let far = 0;
  for (const a of names) for (const b of names) far = Math.max(far, euclidean(royal[a], royal[b]));
  return { d: scaleLinear().domain([0, far]).range([0, 100]), c: scaleLinear().domain([0, 1]).range([0, 100]).clamp(true) };
}

function verdictOf({ byD, byC, rankC }) {
  const k = byD.length;
  const [nearD, farD] = [byD[0], byD[k - 1]];
  const [nearC, farC] = [byC[0], byC[k - 1]];
  const same = byD.every((r, i) => r.word === byC[i].word);
  const head = `By distance ${nearD.word} is closest (${fmt(nearD.d)}) and ${farD.word} is farthest (${fmt(farD.d)}). By cosine ${nearC.word} is closest (${fmt(nearC.c)}) and ${farC.word} is last (${fmt(farC.c)}).`;
  if (same) return `${head} The two measures give the same order.`;
  if (farD.word === farC.word) return `${head} ${cap(farD.word)} is last by both measures.`;
  return `${head} ${cap(farD.word)} is farthest by distance but number ${rankC[farD.word]} of ${k} by cosine.`;
}

function Ranked({ uid, id, title, rule, rows, metric, scale, otherName, otherRank }) {
  return (
    <div className="u252-list">
      <p id={`${uid}-${id}`} className="u252-name">
        {title}
        <span className="u252-rule">{rule}</span>
      </p>
      <ol className="u252-rows" role="list" aria-labelledby={`${uid}-${id}`}>
        {rows.map((r, i) => (
          <li key={r.word} className="u252-row">
            <span className="u252-rank">{i + 1}</span>
            <span className="u252-word">
              {r.word}
              <span className="u252-note">
                {otherName} rank {otherRank[r.word]}
              </span>
            </span>
            <svg className="u252-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
              <rect className="u252-track" x="0" y="0" width="100" height="8" />
              <rect className="u252-fill" x="0" y="0" width={scale(r[metric])} height="8" />
            </svg>
            <span className="u252-val">{fmt(r[metric])}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Intuition figure: pick a word, see the other words ranked by distance and by cosine, side by side. */
export default function Intuition252({ values }) {
  const uid = useId();
  const { royal } = values;
  const words = values.s.words;
  const [query, setQuery] = useState(words.includes("boy") ? "boy" : words[0]);
  const scale = useMemo(() => axes(royal), [royal]);
  const rk = rankings(query, royal);

  return (
    <div className="u252" role="group" aria-label="Distance and cosine rankings">
      <fieldset className="u252-set">
        <legend className="u252-legend">Rank the other words by closeness to</legend>
        <div className="u252-opts">
          {words.map((w) => (
            <label key={w} className="u252-opt">
              <input type="radio" name={`${uid}-word`} checked={query === w} onChange={() => setQuery(w)} />
              <span>{w}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="u252-lists">
        <Ranked uid={uid} id="d" title="By distance" rule="shorter bar is closer" rows={rk.byD} metric="d" scale={scale.d} otherName="cosine" otherRank={rk.rankC} />
        <Ranked uid={uid} id="c" title="By cosine" rule="longer bar is closer" rows={rk.byC} metric="c" scale={scale.c} otherName="distance" otherRank={rk.rankD} />
      </div>

      <p className="u252-verdict" aria-live="polite" aria-atomic="true">
        {`${cap(query)}. ${verdictOf(rk)}`}
      </p>
      <p className="u252-hint">Pick a word. Each list puts the other words in order, closest first; the small note gives the word's rank in the other list.</p>
    </div>
  );
}
