import { useId, useRef, useState } from "react";
import NumberSlider from "../NumberSlider.jsx";
import { usePointerAnnounce } from "../usePointerAnnounce.js";
import ValueBars from "./value-bars.jsx";
import "./u7-2-3-intuition.css";

const BIG = 10; // Shift + arrow step

const unit = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`;

/** Part 1: pick a word; its code points sit in cluster boxes with bytes and kind printed. */
function Picker({ values }) {
  const uid = useId();
  const { w, cards, s } = values;
  const [i, setI] = useState(0);
  const u = w[i];
  const said = `: ${unit(u.codePoints, "code point")}, ${unit(u.clusters, "cluster")}, ${unit(u.bytes, "byte")}.`;
  return (
    <div className="u723" role="group" aria-label="Pick a word to see its code points, clusters and bytes">
      <fieldset className="u723-pick">
        <legend className="u723-legend">Word</legend>
        <div className="u723-opts">
          {s.picker.map((text, k) => (
            <label key={text} className="u723-opt">
              <input type="radio" name={`${uid}-word`} checked={i === k} onChange={() => setI(k)} />
              <span lang="ne">{text}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <ol className="u723-clusters" role="list" aria-label="Grapheme clusters of the chosen word">
        {cards[i].map((cluster, c) => (
          <li key={c} className="u723-cluster">
            <span className="u723-cluster-name">
              <span className="sr-only">Cluster </span>
              {c + 1}
            </span>
            <ul className="u723-cps" role="list">
              {cluster.map((cp, j) => (
                <li key={j} className="u723-cp" data-kind={cp.kind}>
                  <span className="u723-ch" lang="ne">{cp.char}</span>
                  <span className="u723-hex">{cp.hex}</span>
                  <span className="u723-bytes">
                    {unit(cp.bytes, "byte")}: {cp.byteHex}
                  </span>
                  <span className="u723-kind">{cp.kind}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      <p className="u723-out">
        <span lang="ne">{u.text}</span> is {unit(u.codePoints, "code point")}, {unit(u.clusters, "cluster")} and {unit(u.bytes, "UTF-8 byte")}.
      </p>
      <p className="u723-hint">Box = cluster. Dashed card = sign.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        <span lang="ne">{u.text}</span>
        {said}
      </p>
    </div>
  );
}

// Printed value of one bar: tokens from the raw row, fertility from the trimmed row.
const barText = (r, shown, nepali) => `${unit(nepali ? r.nepali : r.english, "token")}, fertility ${nepali ? shown.fertNepali : shown.fertEnglish}`;

/** Part 2: merges slider; token counts of both sentences under each training corpus. */
export function Merges({ values }) {
  const { sweep, sweepMax, sent, enWords, merges: toy, n } = values;
  const top = toy.bothMerges;
  const [k, setK] = useState(top);
  const [heard, setHeard] = useState(top); // live region value
  const now = useRef(top);
  const pa = usePointerAnnounce(() => setHeard(now.current));

  // Drag: speak on release.
  const apply = (v) => {
    now.current = v;
    setK(v);
    if (!pa.hold()) setHeard(v);
  };

  const groups = (at) => {
    const bars = (corpus) => [
      { label: `Nepali sentence, ${unit(sent.words, "word")}`, value: sweep[corpus][at].nepali, text: barText(sweep[corpus][at], n.sweep[corpus][at], true) },
      { label: `English sentence, ${unit(enWords, "word")}`, value: sweep[corpus][at].english, text: barText(sweep[corpus][at], n.sweep[corpus][at], false) },
    ];
    return [
      { title: "Tokenizer trained on English only", bars: bars("en") },
      { title: "Tokenizer trained on English and Nepali", bars: bars("both") },
    ];
  };
  const say = (at) => {
    const e = sweep.en[at];
    const b = sweep.both[at];
    return `${unit(at, "merge")}. English only: Nepali ${unit(e.nepali, "token")}, English ${unit(e.english, "token")}. English and Nepali: Nepali ${unit(b.nepali, "token")}, English ${unit(b.english, "token")}.`;
  };

  return (
    <div className="u723" ref={pa.ref} role="group" aria-label="How many merges the tokenizer has learned, and the tokens each sentence costs">
      <NumberSlider
        label="Merges learned"
        name="Merges"
        value={k}
        onChange={apply}
        min={0}
        max={top}
        whole
        big={BIG}
        hint="Drag, type a value, or use arrow keys. Shift with an arrow moves further."
      />
      <ValueBars label="Tokens for the Nepali and the English sentence, under two tokenizers" max={sweepMax} groups={groups(k)} />
      <p className="u723-hint">Illustrative: a toy tokenizer learned from a handful of sentences.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {say(heard)}
      </p>
    </div>
  );
}

/** Intuition 7.2.3: a word as code points, clusters and bytes; merges against the token cost of each language. */
export default function Intuition723({ values }) {
  return (
    <div className="u723-stack">
      <Picker values={values} />
      <Merges values={values} />
    </div>
  );
}
