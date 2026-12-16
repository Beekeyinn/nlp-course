import { useId, useMemo } from "react";
import { StageSee } from "./u1-stage.jsx";
import "./u1-2-1-see.css";

// Chip rows per step: the data strip under the boxes.
const ROWS_AT = [["tokens"], ["tokens", "types"], ["tokens", "bigrams"], ["tokens", "trigrams"], ["tokens", "types", "ratio"]];

// Lit ids per step: the box and the arrows into it. The last step joins types and tokens.
const ACTIVE = [["e0", "tokens"], ["tt", "types"], ["tb", "bigrams"], ["t3", "trigrams"], ["tr", "kr", "ratio"]];

function Chips({ items, marks = [], ordinal = false }) {
  return (
    <ol className="u121s-chips" role="list">
      {items.map((t, i) => (
        <li key={`${i}-${t}`} className="u121s-chip" data-repeat={marks[i] || undefined}>
          {ordinal ? (
            <span className="u121s-ord" aria-hidden="true">
              {i + 1}
            </span>
          ) : null}
          {t}
          {marks[i] ? <span className="u121s-tag"> repeat</span> : null}
        </li>
      ))}
    </ol>
  );
}

/** 1.2.1 See-it: text, tokens, types, bigrams, trigrams and the ratio as boxes, with the chip rows as the data strip. */
export default function See121({ step = 0, values, animate = true }) {
  const uid = useId();
  const { list, count, f } = values;
  const last = Math.min(Math.max(step, 0), ROWS_AT.length - 1);
  const at = ROWS_AT[last];
  // Mark later copies from step 1: shows types collapse.
  const seen = new Set();
  const repeats = list.count.map((w) => {
    const again = seen.has(w);
    seen.add(w);
    return step >= 1 && again;
  });

  const rows = {
    tokens: { title: `Tokens, n = ${count.tokens}`, body: <Chips items={list.count} marks={repeats} /> },
    types: { title: `Types (${count.types})`, body: <Chips items={list.types} /> },
    bigrams: { title: `Bigrams, n − 1 (${count.bigrams})`, body: <Chips items={list.bigrams} ordinal /> },
    trigrams: { title: `Trigrams, n − 2 (${count.trigrams})`, body: <Chips items={list.trigrams} ordinal /> },
    ratio: {
      title: "Types over tokens",
      body: (
        <>
          <p className="u121s-frac">
            {count.types} / {count.tokens} = {f.count.ttr}
          </p>
          <svg className="u121s-svg" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <rect className="u121s-track" x="0" y="0" width="100" height="8" />
            <rect className="u121s-fill" data-animate={animate || undefined} x="0" y="0" width={count.ttr * 100} height="8" />
          </svg>
        </>
      ),
    },
  };

  const strip = (
    <div className="u121s" role="group" aria-label="Counting tokens, types, bigrams, trigrams and the ratio">
      {at.map((id) => (
        <div key={id} className="u121s-row" role="group" aria-labelledby={`${uid}-${id}`} data-animate={animate || undefined}>
          <p id={`${uid}-${id}`} className="u121s-name">
            {rows[id].title}
          </p>
          {rows[id].body}
        </div>
      ))}
    </div>
  );

  const stages = useMemo(
    () => [
      { id: "text", label: "Text", op: "one sentence", out: "one sentence", col: 0, row: 0, at: 0, title: "The text", lines: [values.s.count], body: { lines: [values.s.count] } },
      {
        id: "tokens",
        label: "Tokens",
        op: "cut into words",
        out: `${count.tokens} tokens`,
        col: 1,
        row: 0,
        at: 0,
        title: "Tokens",
        lines: [`${count.tokens} tokens: ${values.s.countWords}.`],
        body: { lines: [`n = ${count.tokens}`, `the appears ${count.the} times`] },
      },
      {
        id: "types",
        label: "Types",
        op: "one copy of each",
        out: `${count.types} types`,
        col: 2,
        row: 0,
        at: 1,
        title: "Types",
        lines: [`${count.types} types: ${values.s.types}.`],
        body: { lines: [`the counts once`, `${count.tokens} tokens in, ${count.types} out`] },
      },
      {
        id: "bigrams",
        label: "Bigrams",
        op: "window of two",
        out: `${count.bigrams} bigrams`,
        col: 2,
        row: 1,
        at: 2,
        title: "Bigrams",
        lines: [`${count.tokens} − 1 = ${count.bigrams} pairs.`],
        body: { lines: [`${count.tokens} − 1 = ${count.bigrams}`] },
      },
      {
        id: "trigrams",
        label: "Trigrams",
        op: "window of three",
        out: `${count.trigrams} trigrams`,
        col: 3,
        row: 1,
        at: 3,
        title: "Trigrams",
        lines: [`${count.tokens} − 2 = ${count.trigrams} triples.`],
        body: { lines: [`${count.tokens} − 2 = ${count.trigrams}`] },
      },
      {
        id: "ratio",
        label: "Type-token ratio",
        op: "types / tokens",
        out: f.count.ttr,
        col: 3,
        row: 0,
        at: 4,
        title: "Type-token ratio",
        lines: [`${count.types} / ${count.tokens} = ${f.count.ttr}`],
        body: { lines: [`${count.types} types over ${count.tokens} tokens`] },
      },
    ],
    [count, f, values.s],
  );
  const edges = useMemo(
    () => [
      { id: "e0", source: "text", target: "tokens", packet: "one sentence" },
      { id: "tt", source: "tokens", target: "types", packet: `${count.tokens} tokens` },
      { id: "tb", source: "tokens", target: "bigrams", packet: `${count.tokens} tokens` },
      { id: "t3", source: "tokens", target: "trigrams", route: "skip", fromSide: "bottom", toSide: "bottom", packet: `${count.tokens} tokens` },
      { id: "tr", source: "types", target: "ratio", packet: `${count.types} types` },
      { id: "kr", source: "tokens", target: "ratio", route: "skip", fromSide: "top", toSide: "top", packet: `${count.tokens} tokens` },
    ],
    [count],
  );

  return (
    <StageSee
      label="Counting: text, tokens, types, bigrams, trigrams, type-token ratio"
      stages={stages}
      edges={edges}
      step={last}
      values={values}
      active={ACTIVE}
      animate={animate}
      data={strip}
    />
  );
}
