import { useMemo } from "react";
import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";
import "./u1-stage.css";

// Step 0 = nothing checked; step k (1..n) = sentence k checked; step n + 1 = the score. No motion, so `animate` has nothing to switch off.
const PENDING = "not checked yet";

/** See-it figure for 1.4.3: the five test sentences through the sentiment rule, with a running count of wrong calls. */
export default function See143({ step = 0, values, animate = true }) {
  const s = values.s;
  const n = s.sentences.length;
  const checked = Math.min(step, n);
  const scored = step > n;

  const stream = useMemo(
    () => ({
      columns: ["Rule says", "Correct label", "Result"],
      rows: s.sentences.map((text, i) => ({
        label: text,
        cells: i < checked ? [s.said[i], s.gold[i], s.verdict[i]] : [PENDING, PENDING, PENDING],
      })),
    }),
    [s, checked],
  );

  const score = useMemo(
    () => ({
      columns: ["Count or share"],
      rows: [
        { label: "Right positive calls", cells: [String(values.tp)] },
        { label: "Wrong positive calls", cells: [String(values.fp)] },
        { label: "Missed positives", cells: [String(values.fn)] },
        { label: "Precision", cells: [values.f.precision] },
        { label: "Recall", cells: [values.f.recall] },
        { label: "Coverage", cells: [values.f.coverage] },
      ],
    }),
    [values],
  );

  // Four boxes over the table: rule, check (steps 1..n), tally and precision/recall (both reached at the score step).
  const stages = useMemo(
    () => [
      { id: "rule", label: "Rule", op: "one test per text", out: "same rule for all", body: { lines: [`${n} test sentences`] } },
      {
        id: "check",
        label: "Check each sentence",
        at: 1,
        op: "rule vs correct label",
        out: `${checked} of ${n} checked`,
        body: { lines: [`Wrong so far: ${values.running[checked]}`] },
      },
      { id: "tally", label: "Tally", at: n + 1, op: "count the calls", out: `${values.tp} right, ${values.fp} wrong, ${values.fn} missed` },
      { id: "pr", label: "Precision, recall", at: n + 1, op: "divide the counts", out: `P ${values.f.precision}, R ${values.f.recall}` },
    ],
    [n, checked, values],
  );
  const edges = useMemo(
    () => [
      { id: "e0", source: "rule", target: "check", packet: `${n} sentences` },
      { id: "e1", source: "check", target: "tally", packet: `${n} verdicts` },
      { id: "e2", source: "tally", target: "pr", packet: `${values.tp}, ${values.fp}, ${values.fn}` },
    ],
    [n, values],
  );
  const active = useMemo(
    () => [["rule"], ...Array.from({ length: n }, () => ["e0", "check"]), ["e1", "tally", "e2", "pr"]],
    [n],
  );

  return (
    <div className="u1s">
      <StageFlow
        label="Checking a rule on five sentences, then scoring it"
        stages={stages}
        edges={edges}
        step={step}
        active={active}
        animate={animate}
      />
      <Matrix
        caption="Rule: if the text contains good, label it positive"
        corner="Sentence"
        columns={stream.columns}
        rows={stream.rows}
        highlight={checked > 0 && !scored ? { row: checked - 1, col: 2 } : undefined}
      />
      <p>{`Checked ${checked} of ${n}. Wrong so far: ${values.running[checked]}.`}</p>
      {scored ? <Matrix caption="Score of the rule on these sentences" corner="Measure" columns={score.columns} rows={score.rows} /> : null}
    </div>
  );
}
