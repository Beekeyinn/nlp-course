import { useMemo } from "react";
import { Matrix } from "../Matrix.jsx";
import { Unrolled, sub } from "./unrolled.jsx";

const W = 170; // box width: widest body line "cost so far = 2.3026"
const T = [0, 1, 2]; // the three decoder steps of the worked sentence
const TABLE_STEP = 5; // the last See-it step shows the teacher-forcing table instead of the chain

// Rows: 0 the unrolled steps (probability and cost of the correct word), 1 the running sum, then the sentence and the mean.
// `at` = step that first reaches the box (its numbers appear then). Dialog lines hold the maths of the box.
const step = (t, bigWord) => {
  const n = t + 1;
  return {
    id: `s${n}`,
    label: `Step ${n}`,
    sub: n === bigWord ? "largest cost" : "correct word",
    col: t,
    row: 0,
    at: t,
    width: W,
    body: { lines: [`p${sub(n)} = {{f.probs.${t}}}`, `−ln p${sub(n)} = {{f.losses.${t}}}`] },
    title: `Step ${n}`,
    lines: [String.raw`$p_${n}$ = {{f.probs.${t}}}`, String.raw`$-\ln p_${n}$ = {{f.losses.${t}}}`],
  };
};

const running = (t) => ({
  id: `r${t + 1}`,
  label: `Running sum ${t + 1}`,
  sub: t === 0 ? "first cost" : "adds this cost",
  col: t,
  row: 1,
  at: t,
  width: W,
  body: { lines: [`cost so far = {{f.runSum.${t}}}`] },
});

const stages = (bigWord) => [
  ...T.map((t) => step(t, bigWord)),
  ...T.map(running),
  {
    id: "total",
    label: "Sentence",
    sub: "all steps together",
    col: 3,
    row: 1,
    at: 3,
    width: W,
    body: { lines: ["P = {{f.product}}", "−ln P = {{f.nllProduct}}"] },
    title: "Sentence probability",
    lines: [
      String.raw`$P$ = {{f.probs.0}} × {{f.probs.1}} × {{f.probs.2}} = {{f.product}}`,
      String.raw`$L$ = {{f.lossSum}}, which equals $-\ln P$ = {{f.nllProduct}}`,
      "Adding the printed costs gives {{f.lossRoundedSum}}: each is rounded to four decimals.",
    ],
  },
  {
    id: "mean",
    label: "Mean per word",
    sub: "divide by the length",
    col: 4,
    row: 1,
    at: 4,
    width: W,
    body: { lines: ["L / {{n}} = {{f.lossMean}}"] },
    title: "Mean",
    lines: [String.raw`$\bar L$ = {{f.lossSum}} / {{n}} = {{f.lossMean}}`],
  },
];

const e = (id, source, target, at, idle, live, extra) => ({ id, source, target, at, idle, live, ...extra });
const EDGES = [
  e("c12", "s1", "s2", 1, "previous words", "previous words"),
  e("c23", "s2", "s3", 2, "previous words", "previous words"),
  ...T.map((t) => e(`cr${t + 1}`, `s${t + 1}`, `r${t + 1}`, t, "cost", `cost {{f.losses.${t}}}`, { fromSide: "bottom", toSide: "top" })),
  e("rr12", "r1", "r2", 1, "sum", "sum {{f.runSum.0}}"),
  e("rr23", "r2", "r3", 2, "sum", "sum {{f.runSum.1}}"),
  e("rt", "r3", "total", 3, "L", "L = {{f.lossSum}}"),
  e("tm", "total", "mean", 4, "L", "L = {{f.lossSum}}"),
];

const LIT = [
  ["s1", "cr1", "r1"],
  ["c12", "s2", "cr2", "rr12", "r2"],
  ["c23", "s3", "cr3", "rr23", "r3"],
  ["rt", "total"],
  ["tm", "mean"],
];

const item = (name, value) => ({ name, value });
const run = (t) => (v) => ({
  input: [item(`p${sub(t + 1)}`, v.f.probs[t])],
  output: [item(`−ln p${sub(t + 1)}`, v.f.losses[t]), item("cost so far", v.f.runSum[t])],
});
const STRIP = [
  run(0),
  run(1),
  run(2),
  (v) => ({ input: v.f.probs.map((p, t) => item(`p${sub(t + 1)}`, p)), output: [item("P", v.f.product), item("−ln P", v.f.nllProduct)] }),
  (v) => ({ input: [item("L", v.f.lossSum), item("words", String(v.n))], output: [item("mean", v.f.lossMean)] }),
];

/** See-it figure for 3.4.1: the cost of each word inside its decoder step, the running sum, the sentence, the mean, then the teacher-forcing table. */
export default function See341({ step: at = 0, values, animate = true }) {
  const list = useMemo(() => stages(values.bigWord), [values.bigWord]);
  if (at >= TABLE_STEP) {
    return (
      <Matrix
        caption="Decoder input and target at each step"
        corner="Row"
        columns={values.inputs.map((_, i) => `Step ${i + 1}`)}
        rows={[
          { label: "Reads", cells: values.inputs },
          { label: "Predicts", cells: values.targets },
        ]}
      />
    );
  }
  return (
    <Unrolled
      stages={list}
      edges={EDGES}
      lit={LIT}
      strip={STRIP}
      step={at}
      values={values}
      animate={animate}
      gap={130}
      rowGap={44}
      label="Cross-entropy of a sentence: the cost of each word in its step, the running sum, the sentence and the mean"
    />
  );
}
