import { Matrix } from "../Matrix.jsx";
import "./u3-3-3-compare.css";

const COLUMNS = ["RNN", "LSTM", "GRU", "Transformer"];

// One row per criterion; numbers come from the bound values, words are the comparison.
function rowsOf({ compare: k, c, nx, nh }) {
  return [
    { label: `Steps one after another (n = ${k.n})`, cells: [`${k.n}`, `${k.n}`, `${k.n}`, "1, all positions at once"] },
    { label: "Path from first to last token", cells: [`${k.path} steps`, `${k.path} steps`, `${k.path} steps`, "1 step"] },
    { label: "Cost per layer", cells: ["$n\\,d^2$", "$n\\,d^2$, four blocks", "$n\\,d^2$, three blocks", "$n^2 d$ in attention"] },
    { label: `Parameters per layer (nₓ = ${nx}, nₕ = ${nh}; d = ${k.d})`, cells: [c.rnn, c.lstm, c.gru, `${c.attn}, attention only`] },
    { label: "Gradient over a long gap", cells: ["shrinks or grows at every step", "forget gate can hold it near 1", "update gate can hold it near 1", "one direct link, no chain"] },
    { label: "What carries the past", cells: ["hidden state", "hidden and cell state", "hidden state", "keys and values of every position"] },
  ];
}

/** Comparison table for topic 3.3: RNN, LSTM, GRU and Transformer on the same criteria, with the bound counts. */
export default function Compare333({ values }) {
  return (
    <div className="u333c" role="group" aria-label="Recurrent cells and the Transformer compared">
      <Matrix caption="RNN, LSTM, GRU and Transformer compared" columns={COLUMNS} rows={rowsOf(values)} corner="Criterion" />
    </div>
  );
}
