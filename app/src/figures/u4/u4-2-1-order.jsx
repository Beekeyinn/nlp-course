import { useState } from "react";
import { attention, matmul } from "../../../../js/core/attention.js";
import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import "./u4-2-1-order.css";

const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const vec = (v) => `[${v.map(show).join(", ")}]`;

/** Intuition figure part: swap two input rows and watch the output rows swap with them. */
export default function Order421({ values }) {
  const { X, Wq, Wk, Wv } = values;
  const [swapped, setSwapped] = useState(false);
  // Position r holds token order[r]; with two tokens a swap is the only other order.
  const order = X.map((_, i) => i);
  if (swapped && order.length > 1) [order[0], order[1]] = [order[1], order[0]];
  const Xp = order.map((i) => X[i]);
  const Z = attention(matmul(Xp, Wq), matmul(Xp, Wk), matmul(Xp, Wv)).output;
  const rows = Z.map((z, r) => ({ label: `Position ${r + 1}`, cells: [`Token ${order[r] + 1}`, vec(Xp[r]), vec(z)] }));
  const first = Z[order.indexOf(0)];

  return (
    <div className="u421o" role="group" aria-label="Swapping two tokens">
      <label className="u421o-opt">
        <input type="checkbox" checked={swapped} onChange={(e) => setSwapped(e.target.checked)} />
        Swap tokens 1 and 2
      </label>
      <Matrix caption="Input rows and output rows by position" columns={["Token", "Input row", "Output row"]} rows={rows} corner="Position" />
      <p className="u421o-line">
        Token 1 gets the output <code>{vec(first)}</code> {swapped ? "at position 2" : "at position 1"}.
      </p>
      <p className="u421o-hint">Tick the box to put token 2 first, then compare the output rows.</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {`${swapped ? "Tokens swapped" : "Original order"}. Token 1 gets the output ${vec(first)} at position ${order.indexOf(0) + 1}.`}
      </p>
    </div>
  );
}
