import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";

const f4 = (v) => fmt(v); // map would pass the index as the decimals
const STEPS = (n) => Array.from({ length: n }, (_, i) => `Step ${i + 1}`);

/** Two tables under the 3.2.2 Intuition figure: every parameter's term at each step, and what a loss at every step adds. */
export default function Terms322({ values }) {
  const { delta, terms, xs, gW, gWxh, gb, seq } = values;
  const cols = STEPS(delta.length);
  return (
    <div className="u322-tables" role="group" aria-label="Gradient terms and the loss at every step">
      <Matrix
        caption="Gradient terms, one per step: δ × old state, δ × input, δ × 1"
        corner="Step"
        columns={["Recurrent weight", "Input weight", "Bias"]}
        rows={[
          ...cols.map((label, i) => ({ label, cells: [f4(terms[i]), f4(delta[i] * xs[i]), f4(delta[i])] })),
          { label: "Sum", cells: [f4(gW), f4(gWxh), f4(gb)] },
        ]}
      />
      <Matrix
        caption="A loss at every step"
        corner="Quantity"
        columns={cols}
        rows={[
          { label: "State h", cells: seq.h.map(f4) },
          { label: "Error h − y at this step", cells: seq.own.map(f4) },
          { label: "Error sent back from the next step", cells: seq.back.map(f4) },
          { label: "Gradient at h (the two added)", cells: seq.dh.map(f4) },
          { label: "Step loss ½(h − y)²", cells: seq.losses.map(f4) },
        ]}
      />
      <p className="u322-total">
        Total loss {fmt(seq.loss)}. A loss on the last step alone is {fmt(values.loss)}.
      </p>
    </div>
  );
}
