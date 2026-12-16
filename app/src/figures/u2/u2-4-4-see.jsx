import { useRef } from "react";
import { fmt } from "../../../../js/ui/format.js";
import { useOverflow } from "../useOverflow.js";
import { StageFlow } from "../StageFlow.jsx";
import "./u2-4-4-intuition.css";
import { scrollRegion } from "../scrollRegion.js";
// The strip is always in 1/d mode: every share and total prints at 4 dp, whole or not.

// out = live result (plain text, short so it fits the box); op = what the box does until its step.
// body = live numbers inside the box once reached; lines = the box's maths for the dialog; {{x}} fills from bind().
// col/row place the objective lane: f(X), ln X and the prediction all feed the weighted error.
const STAGES = [
  {
    id: "split",
    label: "Split",
    op: "sentences to words",
    out: "{{nSent}} sentences",
    title: "Split",
    lines: [
      "Sentence 1: {{s.sent.0}}",
      "Sentence 2: {{s.sent.1}}",
      "Sentence 3: {{s.sent.2}}",
      "Window {{window}}: a pair counts when its words are at most {{window}} places apart.",
    ],
  },
  {
    id: "measure",
    label: "Distance",
    op: "d between the pair",
    out: "d = {{s.gaps}}",
    title: "Distance",
    lines: [
      "Sentence 1: {{wb}} is word {{spots.0.b}}, {{wa}} is word {{spots.0.a}}, so d = {{gap.0}}.",
      "Sentence 2: there is no {{wb}}, so there is nothing to measure.",
      "Sentence 3: {{wb}} is word {{spots.2.b}}, {{wa}} is word {{spots.2.a}}, so d = {{gap.2}}.",
    ],
  },
  {
    id: "weight",
    label: "Weight 1/d",
    op: "1 over d",
    out: "{{s.parts}}",
    title: "Weight 1/d",
    lines: ["Sentence 1: 1/{{gap.0}} = {{f.part.0}}", "Sentence 2: adds {{f.part.1}}", "Sentence 3: 1/{{gap.2}} = {{f.part.2}}"],
  },
  {
    id: "add",
    label: "Add up",
    op: "sum of the shares",
    out: "X = {{f.xCell}}",
    title: "Add up",
    lines: ["{{f.part.0}} + {{f.part.2}} = {{f.xCell}}", "X({{wb}}, {{wa}}) holds the same total: the matrix is symmetric."],
  },
  {
    id: "scale",
    label: "Weigh",
    op: "f(X)",
    out: "f = {{f.fCell}}",
    title: "Weigh",
    row: 0,
    col: 4,
    body: { lines: ["({{f.xCell}} / {{xMax}}) ^ {{alpha}}"] },
    lines: ["f(X) = (X / {{xMax}}) to the power {{alpha}}", "({{f.xCell}} / {{xMax}}) to the power {{alpha}} = {{f.fCell}}"],
  },
  {
    id: "target",
    label: "Target",
    op: "log of the count",
    out: "ln X = {{f.glove.logX}}",
    title: "Target",
    row: 1,
    col: 4,
    body: { lines: ["ln({{f.xCell}})"] },
    lines: [String.raw`$\ln X$ = $\ln$ ({{f.xCell}}) = {{f.glove.logX}}`, "This is the number the vectors should reach."],
  },
  {
    id: "predict",
    label: "Predict",
    op: "dot + two biases",
    out: "pred = {{f.glove.pred}}",
    title: "Predict",
    row: 2,
    col: 4,
    body: (v) => ({
      grid: [
        ["word", "dim 1", "dim 2", "bias"],
        [v.wa, v.glove.wi[0], v.glove.wi[1], v.glove.bi],
        [v.wb, v.glove.wj[0], v.glove.wj[1], v.glove.bj],
      ],
      gridLabel: "Vectors and biases of the pair",
      lines: ["dot = {{f.glove.dot}}"],
    }),
    lines: [
      String.raw`$\mathbf w_i\cdot\tilde{\mathbf w}_j$ = {{f.glove.wi.0}}·{{f.glove.wj.0}} + ({{f.glove.wi.1}})·{{f.glove.wj.1}} = {{f.glove.dot}}`,
      String.raw`$\mathbf w_i\cdot\tilde{\mathbf w}_j+b_i+\tilde b_j$ = {{f.glove.dot}} + {{f.glove.bi}} + ({{f.glove.bj}}) = {{f.glove.pred}}`,
      "These starting vectors are small made-up numbers, not trained ones.",
    ],
  },
  {
    id: "loss",
    label: "Weighted error",
    op: "f · (pred − ln X)²",
    out: "loss {{f.glove.term}}",
    title: "Weighted error",
    row: 1,
    col: 5,
    body: (v) => ({
      grid: [
        ["prediction", v.glove.pred],
        ["target ln X", v.glove.logX],
        ["error", v.glove.err],
        ["squared", v.glove.sq],
        ["weight f", v.glove.f],
        ["pair loss", v.glove.term],
      ],
      gridLabel: "From the prediction to the pair's loss",
    }),
    lines: [
      String.raw`error = {{f.glove.pred}} − ({{f.glove.logX}}) = {{f.glove.err}}`,
      String.raw`squared = {{f.glove.sq}}`,
      String.raw`$f(X)$ × squared = {{f.glove.f}} × {{f.glove.sq}} = {{f.glove.term}}`,
    ],
  },
];

// Packet on each arrow = what the next box receives; the objective lane carries live values.
const EDGES = [
  { source: "split", target: "measure", packet: "word lists" },
  { source: "measure", target: "weight", packet: "distances d" },
  { source: "weight", target: "add", packet: "shares 1/d" },
  { source: "add", target: "scale", packet: "count X" },
  { source: "add", target: "target", packet: "count X" },
  { source: "scale", target: "loss", packet: "f = {{f.fCell}}" },
  { source: "target", target: "loss", packet: "ln X = {{f.glove.logX}}" },
  { source: "predict", target: "loss", packet: "pred = {{f.glove.pred}}" },
];

/** See-it figure for 2.4.4: one matrix cell (split, d, 1/d, sum), then its objective term (f, ln X, prediction, weighted error); the sentence table is the data strip. */
export default function See244({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), STAGES.length - 1);
  // Strip grows a column or a row per step: re-measure per step; focusable only while it scrolls.
  const scroller = useRef(null);
  const over = useOverflow(scroller, at);
  const { sentences, spots, gap, part, wa, wb } = values;
  const cols = 3 + (at >= 1 ? 1 : 0) + (at >= 2 ? 1 : 0);
  const caption = `Pair ${wa} and ${wb}, sentence by sentence`;

  return (
    <>
      <StageFlow stages={STAGES} edges={EDGES} step={step} values={values} animate={animate} label="One co-occurrence cell and its objective term, eight stages" />
      <div
        ref={scroller}
        className="u244-scroll u244-strip"
        {...scrollRegion(over, `${caption}`)}
      >
        <table className="u244-map">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Sentence</th>
              <th scope="col">Place of {wb}</th>
              <th scope="col">Place of {wa}</th>
              {at >= 1 ? <th scope="col">Distance d</th> : null}
              {at >= 2 ? <th scope="col">Adds 1/d</th> : null}
            </tr>
          </thead>
          <tbody>
            {sentences.map((s, i) => (
              <tr key={s.join(" ")}>
                <th scope="row" className="u244-sentence">
                  {s.join(" ")}
                </th>
                <td>{spots[i].b || "none"}</td>
                <td>{spots[i].a || "none"}</td>
                {at >= 1 ? <td>{gap[i] || "none"}</td> : null}
                {at >= 2 ? <td className="u244-total">{fmt(part[i])}</td> : null}
              </tr>
            ))}
          </tbody>
          {at >= 3 ? (
            <tfoot>
              <tr>
                <th scope="row" colSpan={cols - 1}>
                  Total X
                </th>
                <td className="u244-total">{fmt(values.xCell)}</td>
              </tr>
              {at >= 4 ? (
                <tr>
                  <th scope="row" colSpan={cols - 1}>
                    Weight f(X)
                  </th>
                  <td className="u244-total">{fmt(values.fCell)}</td>
                </tr>
              ) : null}
            </tfoot>
          ) : null}
        </table>
      </div>
    </>
  );
}
