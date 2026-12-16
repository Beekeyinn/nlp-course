import { fmt } from "../../../../js/ui/format.js";
import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";

// op = what the box does (shown until its step); out = its live result; body = the live data inside the box once reached.
// Four boxes = the four steps; the tables below are the data strip.
const STAGES = [
  {
    id: "words",
    label: "Words",
    op: "split the document",
    out: "{{words}} words",
    title: "Words",
    body: (v) => ({ lines: [v.s.words] }),
    lines: ["{{s.doc}}", "{{words}} words, in the order they stand."],
  },
  {
    id: "count",
    label: "Count",
    op: "one slot per word",
    out: "{{vocabSize}} slots",
    title: "Count",
    body: (v) => ({ grid: [["word", ...v.s.shown], ["count", ...v.counts.map(String)]], gridLabel: "Count of each distinct word" }),
    lines: ["Each of the {{vocabSize}} distinct words gets a slot.", "The slot holds how many times the word occurs."],
  },
  {
    id: "tf",
    label: "TF",
    op: "count / words",
    out: "counts / {{words}}",
    title: "TF",
    body: (v) => ({ grid: [["word", ...v.s.shown], ["TF", ...v.tf]], gridLabel: "Term frequency of each distinct word" }),
    lines: [String.raw`$\mathrm{TF}$ = count / {{words}}`, "A word seen {{mostCount}} times gets {{f.tfMost}}; a word seen once gets {{f.tfLeast}}."],
  },
  {
    id: "check",
    label: "Check",
    op: "add each row",
    out: "{{countSum}} and {{f.tfSum}}",
    title: "Check",
    body: { lines: ["counts add to {{countSum}}", "TF adds to {{f.tfSum}}"] },
    lines: ["The counts add up to {{countSum}}, the number of words.", "The TF values add up to {{f.tfSum}}."],
  },
];

// Packet on each arrow = what travels along it, with live sizes.
const PACKETS = ["{{words}} words", "counts [1 × {{vocabSize}}]", "TF [1 × {{vocabSize}}]"];

// Step -> table. 0 words in order, 1 counts, 2 counts and TF with the division shown, 3 the same plus totals (TF total marked).
function Strip({ step, values }) {
  const { s, words, counts, tf, countSum, tfSum } = values;

  if (step <= 0) {
    return (
      <Matrix
        caption="The words of the document, in order"
        corner="Row"
        columns={s.list.map((_, i) => String(i + 1))}
        rows={[{ label: "Word", cells: s.list }]}
      />
    );
  }

  const withTotal = step >= 3;
  const columns = withTotal ? [...s.shown, "Total"] : s.shown;
  const tfCells = tf.map((x, j) => (step === 2 ? `${counts[j]} / ${words} = ${fmt(x)}` : fmt(x)));
  const rows = [
    { label: "Count", cells: withTotal ? [...counts, countSum] : counts },
    ...(step >= 2 ? [{ label: "TF", cells: withTotal ? [...tfCells, fmt(tfSum)] : tfCells }] : []),
  ];

  return (
    <Matrix
      caption={step === 1 ? "Count of each distinct word" : "Count and term frequency of each distinct word"}
      corner="Row"
      columns={columns}
      rows={rows}
      highlight={withTotal ? { row: 1, col: columns.length - 1 } : undefined}
    />
  );
}

/** See-it figure for 2.3.1: four boxes (words, count, TF, check) over the tables; the document becomes counts, then shares, then the check. */
export default function See231({ step = 0, values, animate = true }) {
  return (
    <>
      <StageFlow stages={STAGES} packets={PACKETS} step={step} values={values} animate={animate} label="Bag of words to term frequency, four stages" />
      <Strip step={step} values={values} />
    </>
  );
}
