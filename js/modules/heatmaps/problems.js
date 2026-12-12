// Mock exam reuses these. Item: { id, tag, kind, type, title, source, marks, prompt, ask, given, parts:[{label, answer(given)}], answer(), modelAnswer?, mistakes? }.
// answer() = all parts at default given. Theory item: modelAnswer plus numeric worked part.
import { attention } from "../../core/attention.js";
import { cooccurrence, cosineMatrix, readRow, tokenize } from "../../core/heatmaps.js";
import { Q6_GIVEN, confusionAnswer, q6Answer } from "./q6.js";

const SPAM = { classes: ["S", "N"], truth: "S S S S N N N N N N", pred: "S S N S N N S N N N" };
const SENT = "the cat sat on the mat";
const rowOf = (g, word) => {
  const { order, M } = cooccurrence(tokenize(g.text));
  const i = order.indexOf(word);
  return i < 0 ? [] : M[i];
};

const raw = [
  {
    id: "exam-q6",
    tag: "Exam Q6",
    kind: "theory",
    type: "theory",
    title: "Heatmap concept and applications",
    source: "class_materials/sample questions.jpg (Q6); not covered in slides (standard forms)",
    marks: 10,
    prompt: "Describe the concept of a heatmap and its applications in representing data intensity or relationships.",
    ask: "Worked part: ten emails were classified as spam (S) or not spam (N). Compute the 2 by 2 confusion matrix and divide each row by its total.",
    given: Q6_GIVEN,
    parts: [{ label: "Row-normalised confusion matrix (4 numbers, row by row)", answer: (g) => confusionAnswer(g).R.flat() }],
    ...q6Answer(),
  },
  {
    id: "pb-heatmaps-01",
    tag: "Practice 1",
    kind: "read",
    type: "numeric",
    title: "Reading an attention heatmap",
    source: "class_materials/Trasnformer_visual_intution.png panel D (PB-heatmaps-01)",
    marks: 10,
    prompt: "Describe how an attention heatmap is read and why each row adds up to 1.",
    ask: "The decoder word for Nepal attends to the source words I, love, Nepal, . and <PAD>. The heatmap row shows 0.05, 0.07, 0.84 and 0.04 for the first four. Give the column number of the brightest cell, its value, and the weight of the <PAD> cell.",
    given: { row: [0.05, 0.07, 0.84, 0.04] },
    parts: [{ label: "Column number, largest weight, <PAD> weight (3 numbers)", answer: (g) => { const r = readRow(g.row); return [r.argmax + 1, r.max, r.remainder]; } }],
  },
  {
    id: "pb-heatmaps-02",
    tag: "Practice 2",
    kind: "cooc",
    type: "numeric",
    title: "Co-occurrence counts as a heatmap",
    source: "class_materials/2_exercises.pdf p.2 (PB-heatmaps-02, recomputed; see Erratum note)",
    marks: 10,
    ask: "Describe how a co-occurrence heatmap shows which words appear together. Build the window-1 co-occurrence matrix for the sentence below (words in order of first appearance) and give the rows for the first word and for the word on.",
    given: { text: SENT, rows: ["the", "on"] },
    parts: [
      { label: "Row of the first word the (5 numbers)", answer: (g) => rowOf(g, "the") },
      { label: "Row of the word on (5 numbers)", answer: (g) => rowOf(g, "on") },
    ],
  },
  {
    id: "var-heatmaps-1",
    tag: "Practice 3",
    kind: "cosine",
    type: "numeric",
    title: "Cosine-similarity heatmap",
    source: "notes/problem-bank.md VAR-heatmaps-1 (generated variant)",
    marks: 10,
    ask: "Describe a heatmap and what each cell and colour represents. Compute the 3 by 3 cosine-similarity matrix that a heatmap would display (row by row), given the vectors below.",
    given: { V: [[1, 0], [1, 1], [0, 2]] },
    parts: [{ label: "Cosine matrix (9 numbers, row by row)", answer: (g) => cosineMatrix(g.V).flat() }],
  },
  {
    id: "var-heatmaps-2",
    tag: "Practice 4",
    kind: "cooc",
    type: "numeric",
    title: "Co-occurrence of to be or not to be",
    source: "notes/problem-bank.md VAR-heatmaps-2 (generated variant)",
    marks: 10,
    ask: "Describe how a co-occurrence heatmap shows which words appear together. Build the window-1 symmetric co-occurrence matrix (order: to, be, or, not) for the sentence below.",
    given: { text: "to be or not to be", rows: null },
    parts: [{ label: "Matrix (16 numbers, row by row)", answer: (g) => cooccurrence(tokenize(g.text)).M.flat() }],
  },
  {
    id: "var-heatmaps-3",
    tag: "Practice 5",
    kind: "attn",
    type: "numeric",
    title: "Attention weights as a heatmap",
    source: "notes/problem-bank.md VAR-heatmaps-3 (generated variant)",
    marks: 10,
    ask: "Explain how an attention heatmap is read (rows = queries, columns = keys). Compute the attention-weight matrix (row by row), given Q = K below and d_k = 2.",
    given: { Q: [[1, 0], [0, 1], [1, 1]] },
    parts: [{ label: "Weight matrix (9 numbers, row by row)", answer: (g) => attention(g.Q, g.Q, g.Q).weights.flat() }],
  },
  {
    id: "var-heatmaps-4",
    tag: "Practice 6",
    kind: "confusion",
    type: "numeric",
    title: "Confusion matrix and row-normalisation",
    source: "generated variant; confusion matrices are not covered in slides",
    marks: 10,
    ask: "Describe how a confusion-matrix heatmap shows where a classifier errs. Ten emails: true labels and predictions are below (S = spam, N = not spam). Compute the confusion matrix (rows true S, N; columns predicted S, N), then divide each row by its total.",
    given: SPAM,
    parts: [
      { label: "Counts (4 numbers, row by row)", answer: (g) => confusionAnswer(g).C.flat() },
      { label: "Row-normalised (4 numbers, row by row)", answer: (g) => confusionAnswer(g).R.flat() },
    ],
  },
];

export const problems = raw.map((p) => ({ ...p, answer: () => p.parts.flatMap((part) => part.answer(structuredClone(p.given))) }));
