import { StageFlow } from "../StageFlow.jsx";
import { cell, oneHotRow } from "../net/layers.jsx";

const GAP = 90; // packet labels here are short

// One lane per model on the same sentence and window: skip-gram (row 0) and CBOW (row 1). `at` = the step that reaches the box.
// body(v) = live numbers inside the box; lines = the box's maths for the dialog. Window is shared; both lanes share table E and the random word.
const rows = (v, slots) => slots.map((k) => [v.s.vocab[k], ...v.toy.E[k].map(cell)]);
const score = (word, tag, s) => `${word} (${tag}): ${cell(s)}`;
const STAGES = [
  {
    id: "window",
    label: "Window",
    at: 0,
    col: 0,
    row: 0,
    op: "2C + 1 words",
    out: "{{windowLen}} words",
    title: "Window",
    body: (v) => ({ lines: [v.s.window, `target ${v.s.target}`] }),
    lines: ["$2C+1$ = 2·{{C}} + 1 = {{windowLen}} words", "Target: {{s.target}}, word {{satPos}} of {{cbow}}", "Window: {{s.window}}", "Context: {{s.satContext}}"],
  },
  // skip-gram lane
  {
    id: "sg-onehot",
    label: "Skip-gram one-hot",
    at: 1,
    col: 1,
    row: 0,
    op: "centre word",
    out: "{{s.target}}: slot {{toy.satSlot}}",
    title: "Skip-gram: one-hot",
    body: (v) => ({ grid: [oneHotRow(v.toy.V, v.toy.satIdx).map(String)], hi: { col: v.toy.satIdx }, gridLabel: `One-hot for ${v.s.target}`, lines: [v.s.target] }),
    lines: ["One pair at a time: ({{s.target}}, {{s.truePos}}).", "The one-hot vector for {{s.target}} has {{toy.V}} numbers, a 1 at slot {{toy.satSlot}}."],
  },
  {
    id: "sg-E",
    label: "Table E",
    at: 2,
    col: 2,
    row: 0,
    op: "pick one row",
    out: "row {{toy.satSlot}} of {{toy.V}}",
    title: "Skip-gram: table E",
    body: (v) => ({ grid: rows(v, v.s.vocab.map((_, k) => k)), hi: { row: v.toy.satIdx }, gridLabel: "Table E, one row per word" }),
    lines: ["E has {{toy.V}} rows and {{toy.d}} columns.", String.raw`$e = E_{\text{{{s.target}}}}$ = [{{e.0}}, {{e.1}}]`],
  },
  {
    id: "sg-centre",
    label: "Centre vector",
    at: 3,
    col: 3,
    row: 0,
    op: "used as it is",
    out: "e, 1 × {{toy.d}}",
    title: "Skip-gram: centre vector",
    body: (v) => ({ grid: [v.e.map(cell)], gridLabel: "Centre vector e" }),
    lines: ["Skip-gram has one centre row, so nothing is combined.", String.raw`$e$ = [{{e.0}}, {{e.1}}]`],
  },
  {
    id: "sg-U",
    label: "Dot with U",
    at: 4,
    col: 4,
    row: 0,
    op: "score = e · u",
    out: "2 scores",
    title: "Skip-gram: dot with rows of U",
    body: (v) => ({
      grid: [
        [v.s.truePos, ...v.uPos.map(cell)],
        [v.s.neg, ...v.uNeg.map(cell)],
      ],
      gridLabel: "Rows of U",
      lines: [score(v.s.truePos, "true", v.scores[0]), score(v.s.neg, "random", v.scores[1])],
    }),
    lines: [
      String.raw`$u^+$ = [{{uPos.0}}, {{uPos.1}}], so $e\cdot u^+$ = {{scores.0}}`,
      String.raw`$u^-$ = [{{uNeg.0}}, {{uNeg.1}}], so $e\cdot u^-$ = {{scores.1}}`,
    ],
  },
  {
    id: "sg-sigmoid",
    label: "Sigmoid",
    at: 5,
    col: 5,
    row: 0,
    op: "σ(score)",
    out: "{{f.probs.0}}, {{f.probs.1}}",
    title: "Skip-gram: sigmoid",
    body: (v) => ({ grid: [[v.s.truePos, cell(v.probs[0])], [v.s.neg, cell(v.probs[1])]], gridLabel: "Probabilities", lines: [`loss ${cell(v.loss)}`] }),
    lines: ["σ({{scores.0}}) = {{f.probs.0}}", "σ({{scores.1}}) = {{f.probs.1}}", String.raw`Loss $J$ = {{f.loss}}`],
  },
  // CBOW lane
  {
    id: "cb-onehot",
    label: "CBOW one-hots",
    at: 1,
    col: 1,
    row: 1,
    op: "context words",
    out: "{{toy.ctxN}} words, {{toy.ctxN}} slots",
    title: "CBOW: one-hots",
    body: (v) => ({ grid: v.toy.ctxSlots.map((k) => oneHotRow(v.toy.V, k).map(String)), gridLabel: "One-hot for each context word", lines: [v.s.ctx.join(", ")] }),
    lines: ["Context: {{s.satContext}}.", "Each context word has its own one-hot vector of {{toy.V}} numbers."],
  },
  {
    id: "cb-E",
    label: "Rows of E",
    at: 2,
    col: 2,
    row: 1,
    op: "pick the rows",
    out: "{{toy.ctxN}} rows",
    title: "CBOW: rows of E",
    body: (v) => ({ grid: rows(v, v.toy.ctxSlots), gridLabel: "Rows of E for the context words" }),
    lines: ["Each one-hot picks its row of E: {{toy.ctxN}} rows of {{toy.d}} numbers."],
  },
  {
    id: "cb-avg",
    label: "Average",
    at: 3,
    col: 3,
    row: 1,
    op: "mean of the rows",
    out: "v, 1 × {{toy.d}}",
    title: "CBOW: average",
    body: (v) => ({ grid: [v.toy.avg.map(cell)], gridLabel: "Context vector, the mean of the rows" }),
    lines: ["The {{toy.ctxN}} rows are added and divided by {{toy.ctxN}}.", String.raw`$v$ = [{{f.toy.avg.0}}, {{f.toy.avg.1}}]`],
  },
  {
    id: "cb-U",
    label: "Dot with U",
    at: 4,
    col: 4,
    row: 1,
    op: "score = v · u",
    out: "2 scores",
    title: "CBOW: dot with rows of U",
    body: (v) => ({
      grid: [
        [v.s.target, ...v.toy.uSat.map(cell)],
        [v.s.neg, ...v.uNeg.map(cell)],
      ],
      gridLabel: "Rows of U",
      lines: [score(v.s.target, "true", v.toy.cbScores[0]), score(v.s.neg, "random", v.toy.cbScores[1])],
    }),
    lines: [
      String.raw`$u^+$ = [{{toy.uSat.0}}, {{toy.uSat.1}}], so $v\cdot u^+$ = {{f.toy.cbScores.0}}`,
      String.raw`$u^-$ = [{{uNeg.0}}, {{uNeg.1}}], so $v\cdot u^-$ = {{f.toy.cbScores.1}}`,
    ],
  },
  {
    id: "cb-sigmoid",
    label: "Sigmoid",
    at: 5,
    col: 5,
    row: 1,
    op: "σ(score)",
    out: "{{f.toy.cbProbs.0}}, {{f.toy.cbProbs.1}}",
    title: "CBOW: sigmoid",
    body: (v) => ({ grid: [[v.s.target, cell(v.toy.cbProbs[0])], [v.s.neg, cell(v.toy.cbProbs[1])]], gridLabel: "Probabilities", lines: [`loss ${cell(v.toy.cbLoss)}`] }),
    lines: ["σ({{f.toy.cbScores.0}}) = {{f.toy.cbProbs.0}}", "σ({{f.toy.cbScores.1}}) = {{f.toy.cbProbs.1}}", String.raw`Loss $J$ = {{f.toy.cbLoss}}`],
  },
];

// Packet on each arrow = what the next box receives, with live sizes. `at` = step the arrow lights (the step that reaches its target).
const EDGES = [
  { id: "w-sg", source: "window", target: "sg-onehot", at: 1, packet: "1 word" },
  { id: "sg-1", source: "sg-onehot", target: "sg-E", at: 2, packet: "slot {{toy.satSlot}}" },
  { id: "sg-2", source: "sg-E", target: "sg-centre", at: 3, packet: "1 × {{toy.d}}" },
  { id: "sg-3", source: "sg-centre", target: "sg-U", at: 4, packet: "e: 1 × {{toy.d}}" },
  { id: "sg-4", source: "sg-U", target: "sg-sigmoid", at: 5, packet: "2 scores" },
  { id: "w-cb", source: "window", target: "cb-onehot", at: 1, packet: "{{toy.ctxN}} words" },
  { id: "cb-1", source: "cb-onehot", target: "cb-E", at: 2, packet: "{{toy.ctxN}} slots" },
  { id: "cb-2", source: "cb-E", target: "cb-avg", at: 3, packet: "{{toy.ctxN}} × {{toy.d}}" },
  { id: "cb-3", source: "cb-avg", target: "cb-U", at: 4, packet: "v: 1 × {{toy.d}}" },
  { id: "cb-4", source: "cb-U", target: "cb-sigmoid", at: 5, packet: "2 scores" },
];

// What is lit at each step: the boxes that step reaches and the arrows into them.
const ACTIVE = Array.from({ length: 6 }, (_, s) => [...STAGES.filter((x) => x.at === s).map((x) => x.id), ...EDGES.filter((e) => e.at === s).map((e) => e.id)]);

/** See-it figure for 2.4.2: skip-gram and CBOW on the same sentence and window, one lane each, from one-hot to probabilities. */
export default function See242({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), ACTIVE.length - 1);
  return (
    <StageFlow
      stages={STAGES}
      edges={EDGES}
      active={ACTIVE}
      step={at}
      values={values}
      gap={GAP}
      animate={animate}
      label="Word2Vec on one sentence: skip-gram and CBOW, one-hot to probabilities"
    />
  );
}
