// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { scoresToWeights, softmaxJacobian } from "../../core/attention.js";
import { fmt, fmtVec } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";
import { texRow } from "../../ui/katex.js";

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  const J = softmaxJacobian([0.999, 0.001])[0][0];
  choice(body, {
    q: `<strong>1. Concept.</strong> Why does a ${dfn("saturation", "saturated")} softmax stop a model learning?`,
    options: [
      { text: "All the weights become equal, so nothing can be told apart." },
      { text: `One weight is near 1 and the rest near 0, so the slope a<sub>i</sub>(1 − a<sub>i</sub>) is near 0 (for example ${fmt(J, 4)}) and almost no ${dfn("gradient")} flows back.`, ok: true },
      { text: "The scores turn negative, so softmax cannot be computed." },
    ],
    why: "Saturation means one weight wins; the slope of softmax there is almost flat, so updates vanish.",
  });

  const scores = [4, 0];
  const dk = 4;
  const w = () => scoresToWeights(scores, dk).weights;
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> The scores are ${fmtVec(scores, 0)} and d<sub>k</sub> = ${dk}. Compute the attention weights.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "Weights (2 numbers)",
    expected: w,
    steps: [{ text: `Divide by √${dk} = ${fmt(Math.sqrt(dk), 4)}: the scores become ${fmtVec(scoresToWeights(scores, dk).scaled, 4)}.` }, { text: "Softmax the scaled scores.", tex: T`\mathrm{softmax}(${texRow(scoresToWeights(scores, dk).scaled, 4)})=${texRow(w(), 4, "c-attn")}` }],
  });

  choice(body, {
    q: `<strong>3. What breaks if…</strong> a ${dfn("decoder")} is trained without the ${dfn("causal mask")}?`,
    options: [
      { text: "Nothing: the mask only makes training faster." },
      { text: "Each position can read the very word it must predict, so training looks easy, and at generation time the future does not exist, so the model fails.", ok: true },
      { text: "Softmax returns NaN for every row." },
    ],
    why: "Without the mask the model cheats during training by seeing the answer; at generation time that information is missing.",
  });
}
