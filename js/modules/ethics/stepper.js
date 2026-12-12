// Step-through of the bias lab's current vectors: cosines, scores, effect size, projection. Numbers from js/core.
import { association, cosine, dot, norm, projectOut } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";
import { h } from "../../ui/dom.js";
import { texRow } from "../../ui/katex.js";
import { ATTR_A, ATTR_B, OCC, weatModel } from "./data.js";
import { T } from "../../ui/dom.js";

const num = (x) => (Number.isNaN(x) ? "not defined" : x);
const cap = (x) => (Number.isNaN(x) ? "is not defined, because every score is equal" : `is ${fmt(x, 4)}`);

function stepsFor(lean) {
  const m = weatModel(lean);
  const w = m.occ[0]; // engineer: first row
  const name = OCC[0].word;
  const cosA = m.A.map((a) => cosine(w, a));
  const cosB = m.B.map((b) => cosine(w, b));
  const proj = dot(w, m.g);
  const w2 = projectOut(w, m.g);
  return [
    {
      label: "1. Set up",
      caption: `Take the vector for "${name}" and the two attribute sets: A = ${ATTR_A.map((a) => a.word).join(", ")} and B = ${ATTR_B.map((b) => b.word).join(", ")}.`,
      latex: T`\emb{w}=\text{${name}}=${texRow(w, 2, "c-emb")}`,
      values: { "length of w": norm(w) },
    },
    {
      label: "2. Cosines",
      caption: "Measure how closely w points along each attribute word. 1 means the same direction, 0 right angles.",
      latex: T`\cos(\emb{w},a)\ \text{for}\ a\in A:\ ${texRow(cosA, 4)}\qquad \cos(\emb{w},b)\ \text{for}\ b\in B:\ ${texRow(cosB, 4)}`,
      values: { "cosines with A": cosA, "cosines with B": cosB },
    },
    {
      label: "3. Association score",
      caption: `Average the cosines in each set and subtract. A positive score means "${name}" sits closer to A. Do this for all six occupations.`,
      latex: T`s(w,A,B)=\overline{\cos(w,A)}-\overline{\cos(w,B)}=${fmt(association(w, m.A, m.B), 4)}`,
      values: { "s for each occupation": m.sBefore },
    },
    {
      label: "4. Effect size",
      caption: "Compare the two occupation groups, then divide by the spread of all six scores so the answer has no units.",
      latex: T`d=\dfrac{\overline{s}_X-\overline{s}_Y}{\operatorname{std}(s)}=\dfrac{${fmt(m.before.meanX, 4)}-(${fmt(m.before.meanY, 4)})}{${fmt(m.before.std, 4)}}`,
      values: { "mean s, group X": m.before.meanX, "mean s, group Y": m.before.meanY, "spread (sample std)": m.before.std, "effect size d": num(m.before.effect) },
      highlight: "effect size d",
    },
    {
      label: "5. Find the gender direction",
      caption: "Subtract the average female vector from the average male vector and shrink the result to length 1. That arrow is the gender direction.",
      latex: T`\hat g=\dfrac{\overline{A}-\overline{B}}{\lVert\overline{A}-\overline{B}\rVert}=${texRow(m.g, 4)}`,
      values: { "gender direction": m.g },
    },
    {
      label: "6. Project it out",
      caption: `Remove the part of "${name}" that points along that direction: subtract its shadow on the direction.`,
      latex: T`\emb{w}'=\emb{w}-(\emb{w}\cdot\hat g)\,\hat g=${texRow(w, 2)}-${fmt(proj, 4)}\,${texRow(m.g, 2)}=${texRow(w2, 4, "c-emb")}`,
      values: { "w · ĝ (the shadow)": proj, "w after projecting": w2 },
    },
    {
      label: "7. Score again",
      caption: `After projecting, the test statistic S falls from ${fmt(m.before.stat, 4)} to ${fmt(m.after.stat, 4)} and the effect size ${cap(m.after.effect)}. But the neighbour purity is ${fmt(m.purityAfter, 4)} (before: ${fmt(m.purityBefore, 4)}): each occupation still sits among its old group.`,
      latex: T`d'=${Number.isNaN(m.after.effect) ? "\\text{not defined}" : fmt(m.after.effect, 4)}`,
      values: { "S before": m.before.stat, "S after": m.after.stat, "effect size d after": num(m.after.effect), "purity before": m.purityBefore, "purity after": m.purityAfter, "cluster gap after": m.gapAfter },
      highlight: "purity after",
    },
  ];
}

/** lab = { state } from buildWeat. Steps rebuild when the lab changes. */
export function buildStepper(body, env, lab) {
  const fig = env.visual(body, "stepper-weat", { title: "One word, step by step", caption: "Uses the numbers from the bias lab above. Change them there." });
  const root = h("div");
  fig.append(root);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(lab.state.get().lean));
  const off = lab.state.on((s) => stepper.setSteps(stepsFor(s.lean), { keepIndex: true }));
  env.track(() => {
    off();
    stepper.destroy();
  });
}
