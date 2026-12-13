// 8.2.2 attention visualisation: colour, confusion and attention numbers and the prose that quotes them. Pure (no DOM); math from core/heatmaps.js, core/attention.js.
import { attention, roundTo } from "../../../core/attention.js";
import { confusionMatrix, rowNormalise, valueToT } from "../../../core/heatmaps.js";
import { fmt } from "../../../ui/format.js";
import { int, plain } from "../../u1/kit.js";
import { mixRows } from "../calc.js";
import { subject } from "../text/u8-2-2.js";

export const D = subject.data;
const f4 = (x) => fmt(x, 4);
const vec = (v) => `[${v.map((x) => plain(x)).join(", ")}]`;
const mat = (M, d = 4) => `[${M.map((r) => `[${r.map((x) => plain(x, d)).join(", ")}]`).join(", ")}]`;

// the word-by-document toy table of beat 1 (authored; the range 0..12 and the value 3 are the text file's)
export const COUNTS = { rows: ["cat", "dog", "mat"], cols: ["d1", "d2", "d3"], M: [[3, 0, 1], [0, 5, 2], [12, 4, 1]] };

export function heatFacts() {
  const cs = D.colourScale;
  const seq = valueToT(cs.value, cs.range);
  const div = valueToT(cs.diverging.value, cs.diverging.range, { diverging: true });
  const { classes, truth, pred } = D.confusion;
  const [tt, pp] = [truth.split(" "), pred.split(" ")];
  const C = confusionMatrix(tt, pp, classes);
  const R = rowNormalise(C);
  const sa = D.selfAttention;
  const att = attention(sa.Q, sa.K, sa.V);
  const rounded = mixRows(att.weights[0].map((w) => roundTo(w, 4)), sa.V);
  const ne = D.notExplanation;
  const names = Object.keys(ne.V);
  const rows = names.map((k) => ne.V[k]);
  return {
    cs,
    seq,
    div,
    conf: { classes, tt, pp, C, R, rowSums: C.map((r) => r.reduce((a, b) => a + b, 0)) },
    sa,
    att,
    rounded,
    ne: { names, rows, w1: ne.weightsOne, w2: ne.weightsTwo, w3: ne.weightsThree, out1: mixRows(ne.weightsOne, rows), out2: mixRows(ne.weightsTwo, rows), out3: mixRows(ne.weightsThree, rows) },
  };
}

/** Theory points with live numbers: item index -> () => string[]. */
export function heatTheoryText(f) {
  const { cs, seq, conf, att, ne } = f;
  const [lo, hi] = cs.range;
  const [a, b, d] = ne.rows;
  return {
    1: () => [
      "Each value is first rescaled to a strength t between 0 and 1.",
      "Then t blends a low colour and a high colour.",
      `On a range ${int(lo)} to ${int(hi)}, the value ${int(cs.value)} gives t = ${int(cs.value - lo)}/${int(hi - lo)} = ${plain(seq.t)}, a quarter of the way from low to high colour.`,
    ],
    4: () => [
      `Ten emails: true labels ${conf.tt.join(" ")}, predictions ${conf.pp.join(" ")}.`,
      `Counts, rows true and columns predicted: ${mat(conf.C, 0)}.`,
      `Dividing each row by its total puts recall on the diagonal: ${mat(conf.R)}.`,
      "Compare row shares when class sizes differ.",
    ],
    5: () => [
      "An attention map has one row per query word and one column per key word.",
      "Each cell is a softmax weight, so every row adds up to 1.",
      `With two tokens and Q = K = identity, row one is ${vec(att.weights[0])}: the first token looks mostly at itself.`,
      "A causal model shows zeros above the diagonal.",
    ],
    7: () => [
      `Take value rows A = ${vec(a)}, B = ${vec(b)} and D = ${vec(d)}.`,
      `Weights ${plain(ne.w1[0])} on A and ${plain(ne.w1[1])} on B give the output ${vec(ne.out1)}; weight ${plain(ne.w2[2])} on D gives the same ${vec(ne.out2)}.`,
      "Different maps, identical output.",
      "So a bright cell shows where weight went, not why the model decided.",
    ],
  };
}

/** Pitfall text with live numbers: item index -> { pitfall index in that item -> () => string }. */
export function heatPitfallText(f) {
  const { conf, att } = f;
  return {
    4: { 0: () => `Normalise each row before comparing: ${mat(conf.C, 0)} becomes ${mat(conf.R)}.` },
    5: { 0: () => `Some write-ups print these weights as 0.670 and 0.330 and the output as [1.340, 1.320]. Exact arithmetic gives ${f4(att.weights[0][0])}, ${f4(att.weights[0][1])} and [${f4(att.output[0][0])}, ${f4(att.output[0][1])}].` },
  };
}

/** Exam overrides: [item][part] = { answer, check? }. */
export function heatExam(f) {
  const { conf, sa, att, rounded, ne } = f;
  const [a, b, d] = ne.rows;
  const dk = sa.dk;
  const ex = att.scaled[0].map((x) => Math.exp(x));
  const sum = ex.reduce((s, x) => s + x, 0);
  return [
    [
      {},
      {},
      {
        answer: `Counts, rows true ${conf.classes.join(", ")} and columns predicted ${conf.classes.join(", ")}: ${mat(conf.C, 0)}. Row sums are ${conf.rowSums.map(int).join(" and ")}, so the row-normalised matrix is ${mat(conf.R)}. The darkest cell is true ${conf.classes[1]} predicted ${conf.classes[1]} at ${f4(conf.R[1][1])}.`,
        check: { label: "Row-normalised matrix, row by row (4 numbers)", expected: conf.R.flat() },
      },
    ],
    [
      {
        answer: `Scores $QK^\\top$ = ${mat(att.scores, 0)}. Divide by sqrt(${int(dk)}) = ${f4(Math.sqrt(dk))}: row 1 is ${vec(att.scaled[0].map((x) => roundTo(x, 4)))}. Softmax: $e^{${f4(att.scaled[0][0])}}$ = ${f4(ex[0])}, $e^{${plain(att.scaled[0][1])}}$ = ${plain(ex[1])}, sum ${f4(sum)}, so the weights are ${vec(att.weights[0].map((x) => roundTo(x, 4)))}.`,
        check: { label: "Attention weights of token 1 (2 numbers)", expected: att.weights[0] },
      },
      {
        answer: `Output = ${f4(att.weights[0][0])} × ${vec(sa.V[0])} + ${f4(att.weights[0][1])} × ${vec(sa.V[1])} = ${vec(rounded.map((x) => roundTo(x, 4)))} with weights rounded to 4 decimals; exact arithmetic gives ${vec(att.output[0].map((x) => roundTo(x, 4)))}.`,
        check: { label: "Output of token 1 (2 numbers)", expected: att.output[0] },
      },
      {
        answer: `Each row sums to 1 because of softmax, so a row is a set of shares. The brightest cell in row 1 is column 1 (${f4(att.weights[0][0])}): token 1 attends mostly to itself. The map shows where weight went, not why the model decided.`,
      },
    ],
    [
      {
        answer: `First: ${plain(ne.w1[0])} × ${vec(a)} + ${plain(ne.w1[1])} × ${vec(b)} = ${vec(ne.out1)}. Second: ${plain(ne.w2[2])} × ${vec(d)} = ${vec(ne.out2)}. The outputs are identical.`,
        check: { label: "Output for each set of weights (4 numbers)", expected: [...ne.out1, ...ne.out2] },
      },
      {},
    ],
  ];
}

/**
 * Trainer for this subject. Reading attention heatmaps in general is trained in 4.2.5; this one asks whether a map explains a prediction.
 * Returns { prompt, parts: [{ part, marks, text, tex?, inWords?, earn }], mistakes }.
 */
export function heatTrainer(f) {
  const { att, ne } = f;
  const [a, b, d] = ne.rows;
  return {
    prompt: "Explain what an attention heatmap shows and whether it can be used to explain a transformer's prediction. Support your answer with a small numeric example. (10 marks)",
    parts: [
      { part: "Definition", marks: 2, text: "An attention heatmap draws the attention weight matrix as coloured cells: one row per query word, one column per key word, and each cell the share of that query's attention that went to that key. Each row adds up to 1. Used as an explanation tool, it shows where the model looked.", earn: "1 mark for rows as queries, columns as keys and cells as weights. 1 mark for use as a visual explanation tool or the row sum of 1." },
      {
        part: "Formula",
        marks: 2,
        text: "Weights come from the scaled scores through a softmax. Colour comes from the weight rescaled to a strength t between 0 and 1.",
        tex: String.raw`A=\operatorname{softmax}\!\left(\dfrac{QK^{\top}}{\sqrt{d_k}}\right),\quad \sum_j A_{ij}=1,\quad t=\dfrac{v-v_{\min}}{v_{\max}-v_{\min}}`,
        inWords: "each query's scores become shares that sum to 1, and each share sets how dark its cell is.",
        earn: "1 mark for the softmax of scaled scores with the row sum. 1 mark for the value-to-colour rescaling.",
      },
      {
        part: "Why it helps, and why it is not enough",
        marks: 3,
        text: "A map lets you see at a glance which words a query leans on, spot patterns such as a bright diagonal or a stripe on one token, and compare heads. But a bright cell shows where weight went, not why the model decided: different weights can give the same output (Jain and Wallace, 2019), later layers and many heads mix the information, and a map says nothing about what happens if the word is removed. Confirm a claim with a deletion test (comprehensiveness and sufficiency), gradients or Shapley values.",
        earn: "1 mark for what a map helps you see. 1 mark for the limit, that different weights can give one output. 1 mark for a test that checks it.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `Value rows A = ${vec(a)}, B = ${vec(b)}, D = ${vec(d)}. Weights ${vec(ne.w1)} give ${plain(ne.w1[0])} × ${vec(a)} + ${plain(ne.w1[1])} × ${vec(b)} = ${vec(ne.out1)}. Weights ${vec(ne.w2)} give ${vec(ne.out2)}. Two different maps, the same output, so the map alone cannot say which word caused it. (Token 1 of the two-token example attends ${f4(att.weights[0][0])} to itself.)`,
        earn: "1 mark for the first output. 1 mark for the second output and the conclusion.",
      },
      { part: "Conclusion", marks: 1, text: "An attention heatmap is a useful clue about where the model looked and a poor proof of why it decided. Use it to form a hypothesis, then test it.", earn: "1 mark for a conclusion that calls it a clue to be tested." },
    ],
    mistakes: [
      "Calling an attention map the explanation without any caveat.",
      "Leaving out the colour legend or saying what the axes are (rows = queries, columns = keys).",
      "Forgetting that each row sums to 1, so a bright cell is a share, not a size.",
      "Claiming a bright cell proves the word caused the output, with no test.",
      "Describing only the picture and giving no numeric example.",
      "Mixing up this question with reading attention heatmaps in general; see 4.2.5 for that.",
    ],
  };
}
