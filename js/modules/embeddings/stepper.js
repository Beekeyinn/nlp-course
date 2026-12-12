// Step-through: one skip-gram update by hand with 2 numbers per vector and 2 negatives. Numbers from js/core.
import { sgnsUpdate, softplus } from "../../core/embeddings.js";
import { T, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { controls, matrixEditor, numInput } from "../../ui/forms.js";
import { texRow } from "../../ui/katex.js";
import { renderValues } from "../../ui/stepper.js";

const row = (v) => texRow(v, 4, "c-emb");

function stepsFor(s) {
  const negs = [s.un1, s.un2];
  const r = sgnsUpdate(s.e, s.up, negs, s.lr);
  const after = sgnsUpdate(r.e, r.uPos, r.uNegs, 0); // lr 0: just the loss of the updated vectors
  const terms = r.scores.map((x, t) => softplus(t === 0 ? -x : x));
  return [
    {
      label: "1. Set up",
      caption: "One centre word with vector e. One true context word u⁺ (label 1) and two sampled negatives (label 0). Each vector has d = 2 numbers.",
      latex: T`\emb{e}=${row(s.e)},\;\emb{u^{+}}=${row(s.up)},\;\emb{u^{-}_1}=${row(s.un1)},\;\emb{u^{-}_2}=${row(s.un2)}`,
      values: { e: s.e, "u⁺": s.up, "u⁻₁": s.un1, "u⁻₂": s.un2, "learning rate": s.lr },
    },
    {
      label: "2. Scores",
      caption: "Dot the centre vector with every context vector. A big positive score means the model thinks the pair belongs together.",
      latex: T`s_t=\emb{e}\cdot\emb{u_t}=${row(r.scores)}`,
      values: { scores: r.scores },
      highlight: "scores",
    },
    {
      label: "3. Sigmoid",
      caption: "The sigmoid turns each score into a probability between 0 and 1.",
      latex: T`p_t=\sigma(s_t)=\dfrac{1}{1+e^{-s_t}}=${row(r.probs)}`,
      values: { probabilities: r.probs },
      highlight: "probabilities",
    },
    {
      label: "4. Loss",
      caption: "The true word should get p near 1, each negative p near 0. The loss adds up how far each is from that.",
      latex: T`J=-\ln p_0-\ln(1-p_1)-\ln(1-p_2)=${terms.map((t) => fmt(t, 4)).join("+")}=${fmt(r.loss, 4)}`,
      values: { "loss terms": terms, J: r.loss },
      highlight: "J",
    },
    {
      label: "5. Errors",
      caption: "For each context vector the error is p minus its label. It is the slope of the loss with respect to the score.",
      latex: T`g_t=p_t-y_t=${row(r.probs.map((p, t) => p - r.labels[t]))}`,
      values: { "g = p − y": r.probs.map((p, t) => p - r.labels[t]) },
    },
    {
      label: "6. Gradient for e",
      caption: "The centre vector moves by a mix of the context vectors, each weighted by its error.",
      latex: T`\dfrac{\partial J}{\partial \emb{e}}=\sum_t g_t\,\emb{u_t}=${row(r.gE)}`,
      values: { "∂J/∂e": r.gE },
      highlight: "∂J/∂e",
    },
    {
      label: "7. Update",
      caption: "Move against the gradient. e moves toward the true word and away from the negatives; each u moves along e by its own error.",
      latex: T`\emb{e'}=\emb{e}-\eta\,\dfrac{\partial J}{\partial \emb{e}}=${row(r.e)},\;\; \emb{u_t'}=\emb{u_t}-\eta\,g_t\,\emb{e}`,
      values: { "e′": r.e, "u⁺′": r.uPos, "u⁻₁′": r.uNegs[0], "u⁻₂′": r.uNegs[1] },
      highlight: "e′",
    },
    {
      label: "8. Check",
      caption: "Score the same pair again with the new vectors. The loss should be smaller.",
      latex: T`J'=${fmt(after.loss, 4)}\;<\;J=${fmt(r.loss, 4)}`,
      values: { "J before": r.loss, "J after": after.loss, "dropped?": after.loss < r.loss ? "yes" : "no (learning rate too large?)" },
      highlight: "J after",
    },
  ];
}

export function buildStepper(body, env) {
  const st = store({ e: [1, 0.5], up: [0.5, 1], un1: [-1, 0.5], un2: [0.5, -1], lr: 0.5 });
  const fig = env.visual(body, "stepper-sgns", {
    title: "One update, step by step",
    caption: "Hand-sized numbers. Change any vector or the learning rate and every step follows.",
  });
  // e is the embedding (c-emb); u vectors are context vectors (c-ctx). Entries are bounded so a typo cannot blow up exp().
  const ed = (label, key, cls = "c-emb") => matrixEditor(label, st.get()[key], { cls, name: label, min: -50, max: 50, onChange: (v) => st.set({ [key]: v }) });
  const lr = h("label", { class: "fld" }, h("span", { class: "fld-l" }, "Learning rate η"), numInput(st.get().lr, "Learning rate", (v) => st.set({ lr: v }), { step: 0.1, min: 0, max: 5 }));
  const root = h("div");
  const dl = h("dl", { class: "st-values st-wide" });
  fig.append(controls(ed("e (centre)", "e"), ed("u⁺ (true context)", "up", "c-ctx"), ed("u⁻₁ (negative 1)", "un1", "c-ctx"), ed("u⁻₂ (negative 2)", "un2", "c-ctx"), lr), dl, root);
  const stepper = env.ctx.stepper.createStepper(root, stepsFor(st.get()));
  st.on((s) => {
    stepper.setSteps(stepsFor(s));
    summary(s);
  });
  function summary(s) {
    const r = sgnsUpdate(s.e, s.up, [s.un1, s.un2], s.lr);
    renderValues(dl, { "loss J before": r.loss, "e after the update": r.e, "u⁺ after": r.uPos, "u⁻₁ after": r.uNegs[0], "u⁻₂ after": r.uNegs[1] }, ["loss J before"]);
  }
  summary(st.get());
  env.track(() => stepper.destroy());
}
