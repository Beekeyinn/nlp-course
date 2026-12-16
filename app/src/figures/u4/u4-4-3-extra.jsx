import { useId } from "react";
import { windowGrid, windowRows } from "../../../../js/core/efficient.js";
import { Matrix } from "../Matrix.jsx";
import "./u4-4-3-extra.css";

const group = (v) => v.toLocaleString("en-US");
const num = (v, fallback) => (Number.isFinite(v) ? v : fallback);

// The five ways of computing attention, costed at the length n the slider is on.
function methods(n, d, w) {
  const read = Math.min(n, w);
  return [
    { label: "Full attention", cells: [group(n), group(n * n * d), "Yes, n by n", "Yes"] },
    { label: `Sliding window, w = ${w}`, cells: [group(read), group(n * read * d), "No, only n by w", "No, far tokens are unread"] },
    { label: "Linear attention", cells: ["All, through a d by d summary", group(n * d * d), "No", "No, it approximates softmax"] },
    { label: "Multi-query or grouped-query", cells: [group(n), group(n * n * d), "Yes, n by n", "No, a different model"] },
    { label: "FlashAttention", cells: [group(n), group(n * n * d), "No, tiles only", "Yes"] },
  ];
}

/** Extra Intuition panels for 4.4.3: the five attention variants costed at the slider's n, and a sliding window drawn on a few tokens. */
export default function Extra443({ n, values }) {
  const uid = useId();
  const d = num(values?.d, 512);
  const w = num(values?.winTableW, 128);
  const wn = num(values?.winN, 8);
  const ww = num(values?.winW, 3);
  const rows = windowRows(wn, ww);
  const grid = windowGrid(wn, ww);
  const names = Array.from({ length: wn }, (_, i) => `t${i + 1}`);
  const pairs = rows.reduce((a, b) => a + b, 0);

  return (
    <>
      <div role="group" aria-labelledby={`${uid}-cmp`} className="u443x">
        <p id={`${uid}-cmp`} className="u443x-title">
          Five ways to compute attention at n = {group(n)} and d = {group(d)}
        </p>
        <Matrix
          caption="Attention variants compared at the current sequence length"
          columns={["Tokens each query reads", "Operations in the attention part", "n by n table in memory", "Same output as full attention"]}
          rows={methods(n, d, w)}
          corner="Method"
        />
      </div>

      <div role="group" aria-labelledby={`${uid}-win`} className="u443x">
        <p id={`${uid}-win`} className="u443x-title">
          A causal window of {ww} on {wn} tokens
        </p>
        <Matrix
          caption={`Sliding window of ${ww}: row token reads column token`}
          columns={[...names, "Tokens read"]}
          rows={names.map((t, i) => ({ label: t, cells: [...grid[i].map((g) => <span className="u443x-cell" data-read={g ? "" : undefined}>{g ? "reads" : "skipped"}</span>), rows[i]] }))}
          corner="Token"
        />
        <p className="u443x-live">
          The window keeps {pairs} pairs, against {(wn * (wn + 1)) / 2} for full causal attention and {wn * wn} for full attention.
        </p>
      </div>
    </>
  );
}
