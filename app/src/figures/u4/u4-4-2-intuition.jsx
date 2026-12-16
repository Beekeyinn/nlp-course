import { useId, useState } from "react";
import { visibilityGrid, visiblePairs } from "../../../../js/core/attention.js";
import { Matrix } from "../Matrix.jsx";
import Extra442 from "./u4-4-2-extra.jsx";
import "./u4-4-2-intuition.css";

const FAMILIES = [
  { id: "enc", name: "Encoder-only", models: "BERT", use: "classification, tagging, retrieval" },
  { id: "dec", name: "Decoder-only", models: "GPT, Llama", use: "writing text, chat, following instructions" },
  { id: "encdec", name: "Encoder-decoder", models: "T5, translation models", use: "translation, summarisation" },
];

const FALLBACK = { n: 4, nSrc: 4, nTgt: 4 };
const names = (prefix, count) => Array.from({ length: count }, (_, i) => `${prefix}${i + 1}`);
const list = (a) => (a.length <= 2 ? a.join(" and ") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

// Word in the cell, so meaning never rests on tint alone.
const cell = (seen) => (
  <span className="u442-cell" data-seen={seen || undefined}>
    {seen ? "sees" : "blocked"}
  </span>
);

/** Intuition figure: pick a family and a query token; the table shows who may read whom. */
export default function Intuition442({ values }) {
  const uid = useId();
  const { n, nSrc, nTgt } = { ...FALLBACK, ...values };
  const [family, setFamily] = useState("dec");
  const [asked, setAsked] = useState(Math.floor(n / 2)); // 0-based query row

  // Rows = query tokens; encoder-decoder shows the decoder rows, with the cross columns after the causal ones.
  const rowCount = family === "encdec" ? nTgt : n;
  const q = Math.min(asked, rowCount - 1);
  const selfGrid = visibilityGrid(rowCount, family === "enc" ? "full" : "causal");
  const cols = family === "encdec" ? [...names("t", nTgt), ...names("s", nSrc)] : names("t", n);
  const grid = selfGrid.map((r) => (family === "encdec" ? [...r, ...Array.from({ length: nSrc }, () => 1)] : r));
  const rowNames = names("t", rowCount);
  const seen = cols.filter((_, j) => grid[q][j] !== null);
  const info = FAMILIES.find((f) => f.id === family);

  const enc = visiblePairs(nSrc, "full");
  const dec = visiblePairs(nTgt, "causal");
  const cross = nSrc * nTgt;
  const total =
    family === "enc"
      ? `Visible pairs in one layer: ${visiblePairs(n, "full")} of ${n * n}.`
      : family === "dec"
        ? `Visible pairs in one layer: ${visiblePairs(n, "causal")} of ${n * n}; ${n * n - visiblePairs(n, "causal")} blocked.`
        : `Visible pairs in one layer of each: encoder ${enc} + decoder ${dec} + cross ${cross} = ${enc + dec + cross}.`;
  const line = `${info.name}: ${rowNames[q]} reads ${seen.length} of ${cols.length} tokens (${list(seen)}). ${total}`;

  const captions = {
    enc: "Encoder-only: row token reads column token",
    dec: "Decoder-only: row token reads column token",
    encdec: "Encoder-decoder, decoder rows: row token reads target tokens t and source tokens s",
  };

  return (
    <div className="u442" role="group" aria-label="Who may read whom in each model family">
      <div className="u442-controls">
        <fieldset className="u442-set">
          <legend className="u442-legend">Model family</legend>
          <div className="u442-opts">
            {FAMILIES.map((f) => (
              <label key={f.id} className="u442-opt">
                <input type="radio" name={`${uid}-family`} checked={family === f.id} onChange={() => setFamily(f.id)} />
                {f.name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="u442-set">
          <legend className="u442-legend">Query token</legend>
          <div className="u442-opts">
            {rowNames.map((t, i) => (
              <label key={t} className="u442-opt">
                <input type="radio" name={`${uid}-query`} checked={q === i} onChange={() => setAsked(i)} />
                {t}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <Matrix
        caption={captions[family]}
        columns={cols}
        rows={rowNames.map((t, i) => ({ label: t, cells: grid[i].map((g) => cell(g !== null)) }))}
        highlight={{ row: q, col: q }}
      />

      <p className="u442-live" aria-live="polite" aria-atomic="true">
        {line}
      </p>
      <p className="u442-hint">
        The marked cell is the token itself. Typical use: {info.use} ({info.models}).
      </p>

      <Extra442 values={values} />
    </div>
  );
}
