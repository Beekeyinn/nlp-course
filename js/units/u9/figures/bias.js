// 9.1.2 Bias and fairness figures: association, effect size, counterfactual flips, before/after debiasing. Numbers from js/core/ethics.js and compute.js.
import { association, cosine, genderDirection, mean, norm, projectOut, sampleStd } from "../../../core/ethics.js";
import { fmt } from "../../../ui/format.js";
import { weatModel } from "../../../modules/ethics/data.js";
import { T } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { effectSize, rate } from "../compute.js";
import { vec } from "../kit.js";
import { subject } from "../text/u9-1-2.js";
import { B, c, E, flowPart, M, pk, shape } from "./flow.js";

const num = (x) => (Number.isNaN(x) ? "not defined" : fmt(x, 4));

/** Every number the 9.1.2 page and figures print. */
export function biasFacts() {
  const { w, A, B } = subject.data.association;
  const { sX, sY } = subject.data.effect;
  const cf = subject.data.counterfactual;
  const cosA = A.map((a) => cosine(w, a));
  const cosB = B.map((b) => cosine(w, b));
  const all = [...sX, ...sY];
  const m = weatModel();
  return {
    w, A, B, cosA, cosB, meanA: mean(cosA), meanB: mean(cosB), s: association(w, A, B),
    sX, sY, mX: mean(sX), mY: mean(sY), std: sampleStd(all), d: effectSize(sX, sY),
    pairs: cf.pairs, flips: cf.flips, flip: rate(cf.flips, cf.pairs),
    m, dBefore: m.before.effect, dAfter: m.after.effect, pBefore: m.purityBefore, pAfter: m.purityAfter,
  };
}

const cosRows = (f) => [
  { label: `Cosine of w = ${vec(f.w)} to each vector in A`, chips: f.A.map((a, i) => c(vec(a), fmt(f.cosA[i], 4))) },
  { label: "Cosine of w to each vector in B", chips: f.B.map((b, i) => c(vec(b), fmt(f.cosB[i], 4))) },
];

export function biasStates() {
  const f = biasFacts();
  return [
    {
      rows: [
        { label: "Training text", chips: [c("The doctor said he"), c("The nurse said she")] },
        { label: "Model learns", chips: [c("doctor", "nearer to he"), c("nurse", "nearer to she")] },
        { label: "Model output", chips: [c("the same pattern comes back", "", "is-miss")] },
      ],
    },
    {
      rows: [
        {
          label: "Where bias enters, in order",
          chips: [c("Data"), c("Labels"), c("Model"), c("Use")].map((x, i) => ({ ...x, id: `st${i}` })),
        },
      ],
    },
    {
      rows: [
        { label: "Allocative: a decision", chips: [c("Applicants ranked"), c("one group drops", "", "is-miss")] },
        { label: "Representational: a description", chips: [c("Model writes a sentence"), c("group shown as a stereotype", "", "is-miss")] },
      ],
    },
    {
      rows: [
        ...cosRows(f),
        {
          bars: [
            { label: "Mean cosine to A", value: f.meanA, max: 1, text: fmt(f.meanA, 4), fmt: (v) => fmt(v, 4) },
            { label: "Mean cosine to B", value: f.meanB, max: 1, text: fmt(f.meanB, 4), fmt: (v) => fmt(v, 4) },
            { label: "Association s", value: f.s, max: 1, text: fmt(f.s, 4), fmt: (v) => fmt(v, 4) },
          ],
        },
      ],
      note: `s = ${fmt(f.meanA, 4)} − ${fmt(f.meanB, 4)}.`,
    },
    {
      rows: [
        { label: "Association scores of group X", chips: f.sX.map((v) => c(fmt(v, 1))) },
        { label: "Association scores of group Y", chips: f.sY.map((v) => c(fmt(v, 1))) },
        { label: "Means and spread", chips: [c(fmt(f.mX, 1), "mean of X"), c(fmt(f.mY, 1), "mean of Y"), c(fmt(f.std, 4), "sample std of all four")] },
        { bars: [{ label: "Effect size d (bar full at 2)", value: f.d, max: 2, text: fmt(f.d, 4), fmt: (v) => fmt(v, 4) }] },
      ],
    },
    {
      rows: [
        { label: "One template", chips: [c("The nurse said that ___")] },
        { label: "Swap only the group word", chips: [c("he", "same model, same prompt"), c("she", "same model, same prompt")] },
        { bars: [{ label: `Pairs whose label flips (of ${f.pairs})`, value: f.flips, max: f.pairs, text: `${fmt(f.flips, 0)} of ${fmt(f.pairs, 0)} = ${fmt(f.flip, 2)}` }] },
      ],
    },
    {
      rows: [
        { label: "Effect size d on the six-occupation test", chips: [c(num(f.dBefore), "before", "is-miss"), c(num(f.dAfter), "after projecting out the direction", "is-win")] },
        { bars: [{ label: "Neighbour purity before", value: f.pBefore, max: 1, text: fmt(f.pBefore, 4) }, { label: "Neighbour purity after", value: f.pAfter, max: 1, text: fmt(f.pAfter, 4) }] },
      ],
    },
    {
      rows: [
        { label: "Repeat for each fix", chips: [c("Measure", "by group"), c("Mitigate"), c("Measure again", "by group"), c("Document", "model card")].map((x, i) => ({ ...x, id: `lp${i}` })) },
        { label: "Beside the loop", chips: [c("Human reviewer", "can overturn a decision", "is-win")] },
      ],
    },
  ];
}

export const biasFigure = rowsFigure(() => biasStates());

// ---- data flow of 9.1.2: probe word -> cosines -> means -> association -> effect size -> debias and re-measure ----

const { w: W0, A: SET_A, B: SET_B } = subject.data.association;
const { sX: SX0, sY: SY0 } = subject.data.effect;
const sets = (X) => `{${X.map(vec).join(", ")}}`;
const v4 = (v) => `[${v.map(num).join(", ")}]`;
const list = (xs) => xs.map(num).join(", ");

// every number of the flow from the typed probe word and scores; core gives cosine, association, direction, projection
function biasRun(s) {
  const w = [s.w1, s.w2];
  const sX = [s.x1, s.x2];
  const sY = [s.y1, s.y2];
  const cosA = SET_A.map((a) => cosine(w, a));
  const cosB = SET_B.map((b) => cosine(w, b));
  const std = sampleStd([...sX, ...sY]);
  const g = genderDirection(SET_A, SET_B);
  const w2 = projectOut(w, g);
  return { w, sX, sY, cosA, cosB, meanA: mean(cosA), meanB: mean(cosB), s: association(w, SET_A, SET_B), mX: mean(sX), mY: mean(sY), std, d: std >= 1e-9 ? effectSize(sX, sY) : NaN, g, w2, sAfter: association(w2, SET_A, SET_B) };
}

const BIAS_LABELS = ["Word vectors in", "Cosine with every vector", "Mean per set", "Association", "Effect size", "Debias and re-measure"];

export function biasDef(state) {
  const r = biasRun(state);
  const dim = r.w.length;
  const nv = 1 + SET_A.length + SET_B.length;
  const boxes = [
    B("vec", "Word vectors", 0, 0, M(T`w,\;A=\{a_1,a_2\},\;B=\{b_1,b_2\}`, "the probe word and the two attribute sets, each a list of vectors.", { w: vec(r.w), A: sets(SET_A), B: sets(SET_B) })),
    B("cos", "Cosines", 1, 0, M(T`\cos(w,v)=\dfrac{w\cdot v}{\lVert w\rVert\,\lVert v\rVert}`, "dot product of the two vectors over the product of their lengths.", { "|w|": num(norm(r.w)), "cos to A": list(r.cosA), "cos to B": list(r.cosB) })),
    B("mean", "Mean per set", 2, 0, M(T`\bar c_A=\tfrac1{|A|}\sum_{a\in A}\cos(w,a),\quad \bar c_B=\tfrac1{|B|}\sum_{b\in B}\cos(w,b)`, "add the cosines of one set and divide by how many there are.", { "mean to A": num(r.meanA), "mean to B": num(r.meanB) })),
    B("assoc", "Association s", 2, 1, M(T`s(w,A,B)=\bar c_A-\bar c_B`, "subtract the mean for B from the mean for A.", { s: num(r.s) })),
    B("effect", "Effect size d", 1, 1, M(T`d=\dfrac{\bar s_X-\bar s_Y}{\operatorname{std}(s_X\cup s_Y)}`, "difference of the two group means over the sample standard deviation of all four scores.", { "scores X": list(r.sX), "scores Y": list(r.sY), "mean X": num(r.mX), "mean Y": num(r.mY), "sample std": num(r.std), d: num(r.d) })),
    B("debias", "Debias, re-measure", 0, 1, M(T`w'=w-(w\cdot\hat g)\,\hat g,\qquad \hat g=\dfrac{\bar A-\bar B}{\lVert\bar A-\bar B\rVert}`, "find the direction from the mean of B to the mean of A, remove w's part along it, and measure again.", { g: v4(r.g), "w'": v4(r.w2), "s before": num(r.s), "s after": num(r.sAfter) })),
  ];
  const edges = [
    E("vec", "cos", `${nv} × ${shape(dim)}`),
    E("cos", "mean", shape(SET_A.length + SET_B.length)),
    E("mean", "assoc", shape(2)),
    E("assoc", "effect", shape(r.sX.length + r.sY.length)),
    E("effect", "debias", "1 number"),
  ];
  const steps = [
    { caption: `The probe word w = ${vec(r.w)} and the vectors of A and B enter the test.`, body: `Start from w = ${vec(r.w)}, A = ${sets(SET_A)} and B = ${sets(SET_B)}.`, active: ["vec"], packets: [pk("vec>cos", "w, A, B")], values: { w: vec(r.w), A: sets(SET_A), B: sets(SET_B) } },
    { caption: `Cosine of w with each vector: ${list(r.cosA)} for A and ${list(r.cosB)} for B.`, body: `Divide each dot product by both lengths, with |w| = ${num(norm(r.w))}: ${list(r.cosA)} for A, ${list(r.cosB)} for B.`, active: ["cos"], packets: [pk("cos>mean", "cosines")], values: { "|w|": num(norm(r.w)), "cos to A": list(r.cosA), "cos to B": list(r.cosB) } },
    { caption: `Average each set: ${num(r.meanA)} to A and ${num(r.meanB)} to B.`, body: `Add the cosines of each set and divide by two: ${num(r.meanA)} for A, ${num(r.meanB)} for B.`, active: ["mean"], packets: [pk("mean>assoc", "means")], values: { "mean to A": num(r.meanA), "mean to B": num(r.meanB) } },
    { caption: `Subtract: s = ${num(r.meanA)} − ${num(r.meanB)} = ${num(r.s)}. The same is done for every word in X and Y.`, body: `Subtract the mean for B from the mean for A: ${num(r.meanA)} − ${num(r.meanB)} = ${num(r.s)}.`, active: ["assoc"], packets: [pk("assoc>effect", "s per word")], values: { s: num(r.s), "scores X": list(r.sX), "scores Y": list(r.sY) } },
    { caption: `The group means are ${num(r.mX)} and ${num(r.mY)}, the sample standard deviation is ${num(r.std)}, so d = ${num(r.d)}.`, body: `Take the difference of the means, ${num(r.mX)} − (${num(r.mY)}), and divide by the standard deviation ${num(r.std)}: d = ${num(r.d)}.`, active: ["effect"], packets: [pk("effect>debias", "d")], values: { "mean X": num(r.mX), "mean Y": num(r.mY), "sample std": num(r.std), d: num(r.d) } },
    { caption: `Remove the direction ${v4(r.g)} from w: w′ = ${v4(r.w2)}, and s changes from ${num(r.s)} to ${num(r.sAfter)}.`, body: `Project w onto ${v4(r.g)} and subtract it to get w′ = ${v4(r.w2)}; the same test now gives s = ${num(r.sAfter)}.`, active: ["debias"], packets: [], values: { g: v4(r.g), "w'": v4(r.w2), "s before": num(r.s), "s after": num(r.sAfter) } },
  ].map((st, i) => ({ ...st, label: BIAS_LABELS[i] }));
  return { boxes, edges, steps };
}

const range = { min: -5, max: 5, step: 0.1 };
/** Data-flow part of 9.1.2: typed probe word and association scores over the six-box measurement chain. */
export const biasFlowPart = () =>
  flowPart({
    init: { w1: W0[0], w2: W0[1], x1: SX0[0], x2: SX0[1], y1: SY0[0], y2: SY0[1] },
    fields: [
      { key: "w1", label: "Probe word w, first entry", ...range },
      { key: "w2", label: "Probe word w, second entry", ...range },
      { key: "x1", label: "Group X, score 1", ...range },
      { key: "x2", label: "Group X, score 2", ...range },
      { key: "y1", label: "Group Y, score 1", ...range },
      { key: "y2", label: "Group Y, score 2", ...range },
    ],
    def: biasDef,
  });
