import { useMemo } from "react";
import { StageFlow } from "../StageFlow.jsx";

// Rows of three so a grid inside a box stays short.
const rows3 = (cells) => Array.from({ length: Math.ceil(cells.length / 3) }, (_, i) => cells.slice(3 * i, 3 * i + 3).concat(Array(3).fill("")).slice(0, 3));

// op = what the box does (shown until its step); out = its live result. lines = dialog maths; body = real tokens/counts, built in the component.
const STAGES = [
  {
    id: "split",
    label: "Split",
    op: "cut at the spaces",
    out: "{{ex1.N}} tokens",
    title: "Split",
    lines: ["Tokens: {{s.ex1Tokens}}.", "N = {{ex1.N}} tokens, repeats included."],
  },
  {
    id: "count",
    label: "Count",
    op: "tally each word",
    out: "{{ex1.V}} distinct words",
    title: "Count",
    lines: [
      "I: {{ex1.counts.0}}, like: {{ex1.counts.1}}, NLP: {{ex1.counts.2}}",
      "Python: {{ex1.counts.3}}, is: {{ex1.counts.4}}, fun: {{ex1.counts.5}}",
    ],
  },
  {
    id: "vocab",
    label: "Vocabulary",
    op: "count distinct words",
    out: "V = {{ex1.V}}",
    title: "Vocabulary",
    lines: ["V = {{ex1.V}} distinct words.", "The counts add up to {{ex1.countSum}}, the same as N."],
  },
  {
    id: "pI",
    label: "P(I)",
    op: "count ÷ N",
    out: "{{f.ex1.pI}}",
    title: "Probability of I",
    lines: [String.raw`$P(\text{I})$ = {{ex1.counts.0}} / {{ex1.N}} = {{f.ex1.pI}}`],
  },
  {
    id: "pPython",
    label: "P(Python)",
    op: "count ÷ N",
    out: "{{f.ex1.pPython}}",
    title: "Probability of Python",
    lines: [String.raw`$P(\text{Python})$ = {{ex1.counts.3}} / {{ex1.N}} = {{f.ex1.pPython}}`],
  },
];

// Packet on each arrow = what the next box receives.
const PACKETS = ["{{ex1.N}} tokens", "{{ex1.V}} distinct words", "N = {{ex1.N}}", "same N = {{ex1.N}}"];

/** See-it figure for 2.1.2: split, count, vocabulary, then two word probabilities; each box shows its real tokens or counts once reached. */
export default function See212({ step = 0, values, animate = true }) {
  const stages = useMemo(() => {
    const tokens = values.s.ex1Tokens.split(", ");
    const vocab = [...new Set(tokens)];
    const body = {
      split: { grid: rows3(tokens), gridLabel: "Tokens in order" },
      count: { grid: vocab.map((w, i) => [w, values.ex1.counts[i]]), digits: 0, gridLabel: "Word and count" },
      vocab: { grid: rows3(vocab), gridLabel: "Distinct words" },
      pI: { lines: ["I: {{ex1.counts.0}} / {{ex1.N}}"] },
      pPython: { lines: ["Python: {{ex1.counts.3}} / {{ex1.N}}"] },
    };
    return STAGES.map((st) => ({ ...st, body: body[st.id] }));
  }, [values]);

  return (
    <StageFlow
      label="Counting words and turning counts into probabilities, five stages"
      stages={stages}
      packets={PACKETS}
      step={step}
      values={values}
      animate={animate}
    />
  );
}
