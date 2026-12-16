import { Matrix } from "../Matrix.jsx";

/** Comparison table under the 3.2.1 Intuition figure: a feedforward window network against an RNN, same hidden size and word size. */
export default function Compare321({ values }) {
  const { window: win, c, nh, nx } = values;
  const [first, , last] = win.sizes;
  return (
    <div className="u321-compare" role="group" aria-label="Feedforward window network compared with an RNN">
      <Matrix
        caption="Feedforward window network and RNN, side by side"
        corner="Criterion"
        columns={[`Feedforward, window of ${first} words`, "RNN"]}
        rows={[
          { label: "Input size", cells: [`Fixed: ${first} words × ${nx} = ${win.inputs[0]} numbers`, "One word at a time, any length"] },
          { label: "Memory between positions", cells: ["None: each window is handled alone", "The hidden state carries a summary forward"] },
          { label: "Weights across positions", cells: ["A separate block for each position in the window", "One set reused at every step"] },
          { label: `Parameters with ${nh} hidden units`, cells: [`${c.window.params[0]} for ${first} words, ${c.window.params[2]} for ${last} words`, `${c.paramsOne} for any length`] },
          { label: "Positions computed in parallel", cells: ["Yes: all positions at once", "No: step t waits for step t − 1"] },
          { label: "What goes wrong", cells: ["Words outside the window are lost", "Early inputs fade as the sequence grows"] },
        ]}
      />
    </div>
  );
}
