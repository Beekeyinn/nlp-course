// Step-through of the lab's current query, six steps, numbers from js/core. Follows lab edits.
import { attention, softmaxParts, transpose } from "../../core/attention.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { maxOf } from "../../core/num.js";
import { h, T } from "../../ui/dom.js";
import { texRow } from "../../ui/katex.js";
import { bm } from "./util.js";

function stepsFor(s) {
  const dk = s.q.length;
  const div = (s.scale ? Math.sqrt(dk) : 1) * s.tau;
  const opt = { scale: s.scale, temperature: s.tau };
  const exact = attention(s.q, s.K, s.V, opt);
  const hand = attention(s.q, s.K, s.V, { ...opt, roundDigits: 4 });
  const parts = softmaxParts(exact.scaled);
  const mix = (w) => w.map((x, j) => T`\htmlClass{c-attn}{${fmt(x, 4)}}\,${bm(s.V[j], "c-v")}`).join("+");
  const gap = maxOf(exact.output.map((x, i) => Math.abs(x - hand.output[i])));
  return [
    {
      label: "1. Set up",
      caption: `One query, ${s.K.length} keys, ${s.V.length} values. Each has ${dk} numbers, so d_k = ${dk}.`,
      latex: T`\q{Q}=${bm(s.q, "c-q")},\quad \k{K}=${bm(s.K, "c-k")},\quad \v{V}=${bm(s.V, "c-v")}`,
      values: { "d_k": String(dk) },
    },
    {
      label: "2. Compare",
      caption: "Dot the query with every key. A big score means the two vectors point the same way.",
      latex: T`\q{Q}\k{K}^{\top}=${bm(s.q, "c-q")}${bm(transpose(s.K), "c-k")}=${texRow(exact.scores, 4)}`,
      values: { scores: exact.scores },
      highlight: "scores",
    },
    {
      label: "3. Scale",
      caption: s.scale
        ? `Divide every score by the square root of d_k, which is ${fmt(div, 4)} here, so scores stay small.`
        : "Scaling is switched off in the lab, so the raw scores go straight to softmax.",
      latex: T`\frac{\text{scores}}{${fmt(div, 4)}}=${texRow(exact.scaled, 4)}`,
      values: { "divisor": div, "after scaling": exact.scaled },
      highlight: "after scaling",
    },
    {
      label: "4. Softmax",
      caption: "Turn each scaled score into a positive share. The shares add up to 1.",
      latex: T`\attn{a_i}=\frac{e^{z_i}}{\sum_j e^{z_j}}=\frac{${texRow(parts.exps, 4)}}{${fmt(parts.sum, 4)}}=${texRow(exact.weights, 4, "c-attn")}`,
      values: { "e^z": parts.exps, "sum": parts.sum, weights: exact.weights },
      highlight: "weights",
    },
    {
      label: "5. Mix the values",
      caption: "Add up the values, each multiplied by its weight. The best-matching key contributes most.",
      latex: T`${mix(exact.weights)}=${texRow(exact.output, 4, "c-v")}`,
      values: { "output (exact)": exact.output },
      highlight: "output (exact)",
    },
    {
      label: "6. Hand rounding",
      caption:
        gap < 5e-5
          ? "Rounding the weights to 4 decimals first gives the same output here. Both are right."
          : `Rounding the weights to 4 decimals first gives ${fmtVec(hand.output, 4)}. The last digit moves. Both are accepted within ±0.001.`,
      latex: T`${mix(hand.weights)}=${texRow(hand.output, 4, "c-v")}`,
      values: { "output (exact)": exact.output, "output (hand method)": hand.output },
      highlight: "output (hand method)",
    },
  ];
}

/** lab = { state }. Steps rebuild when the lab changes. */
export function buildStepper(body, env, lab) {
  const fig = env.visual(body, "stepper-q1", { title: "One query, step by step", caption: "Uses the numbers from the lab above. Change them there." });
  const root = h("div");
  fig.append(root);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(lab.state.get()));
  lab.state.on((s) => stepper.setSteps(stepsFor(s)));
  env.ctx.track(() => stepper.destroy());
}
