// Prose sections: idea, core theory (formulas, derivations, variant and erratum notes, sources), pitfalls. The shell page nav replaces the old jump bar.
import { cumProd, forgetGate, lstmParams, lstmScalarRun, rnnParams, sigmoid } from "../../core/lstm.js";
import { fmt } from "../../ui/format.js";
import { h, T, dfn } from "../../ui/dom.js";
import { COUNT_IN, EXAM_P, SLIDE27, SLIDE27_STATED_F, STEP_IN } from "./params.js";

export function buildIdea(body, env) {
  const { ctx } = env;
  const { intuition, prose } = ctx.sections;
  intuition(
    body,
    `Picture a conveyor belt through a factory. Items on the belt are memories. Three valves sit beside it: one throws old items off, one loads new ones, one lets items out to the workers. An ${dfn("lstm", "LSTM")} learns how far to open each valve at every word, so an item can ride the belt for many steps without being crushed.`,
  );
  prose(body, "Start with the lab: it holds the exam-sized numbers. Change any value and every number below follows.");
}

export function buildTheory(body, env) {
  const { prose, source, collapsible } = env.ctx.sections;
  const { formula } = env.ctx.katex;

  prose(body, `A plain ${dfn("rnn", "RNN")} reads one item per ${dfn("time step")} and keeps a ${dfn("hidden state")} h. The same ${dfn("weights")} are reused at every step.`);
  formula(body, T`\hid{h_t}=\tanh(W_{hh}\,\hid{h_{t-1}}+W_{xh}\,x_t+b)`, "mix the old memory with the new input, then squash to between −1 and 1.");

  prose(body, `An LSTM adds a second state, the ${dfn("cell state")} C. Three ${dfn("gate", "gates")} look at the ${dfn("concatenation", "stacked")} vector [h<sub>t-1</sub>, x<sub>t</sub>], hidden part first.`);
  formula(
    body,
    T`\begin{aligned}\gatehi{f_t}&=\sigma(W_f\cdot[h_{t-1},x_t]+b_f)\\\gatehi{i_t}&=\sigma(W_i\cdot[h_{t-1},x_t]+b_i)\\\tilde{C}_t&=\tanh(W_C\cdot[h_{t-1},x_t]+b_C)\end{aligned}`,
    "the forget and input gates are numbers between 0 and 1; the candidate is a proposal between −1 and 1.",
  );

  prose(body, `The belt keeps a fraction f of the old memory and adds a fraction i of the candidate. The ${dfn("output gate")} then decides how much to show. Here * is the ${dfn("elementwise product")}.`);
  formula(
    body,
    T`\begin{aligned}\cell{C_t}&=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t\\\gatehi{o_t}&=\sigma(W_o\,[h_{t-1},x_t]+b_o)\\\hid{h_t}&=\gatehi{o_t}*\tanh(\cell{C_t})\end{aligned}`,
    "keep, add, then show: the belt is updated first, and h(t) is a filtered view of it.",
  );

  prose(body, `Along the belt the only factor between C<sub>t-1</sub> and C<sub>t</sub> is f<sub>t</sub>, so the ${dfn("gradient")} is a product of forget gates. A plain RNN multiplies by W<sub>hh</sub> and a tanh slope at every step (${dfn("vanishing gradient")}).`);
  formula(
    body,
    T`\grad{\dfrac{\partial \cell{C_t}}{\partial \cell{C_k}}}\approx\prod_{j=k+1}^{t}\gatehi{f_j}\qquad\text{against}\qquad \grad{\dfrac{\partial \hid{h_t}}{\partial \hid{h_k}}}=\prod_{j=k+1}^{t}W_{hh}\,(1-h_j^{2})`,
    "if every forget gate stays near 1 the product stays near 1; if every RNN factor is below 1 the product dies out.",
  );

  prose(body, `${dfn("bptt", "BPTT")} applies the ${dfn("chain rule")} to the unrolled network. A shared weight collects one term from every step.`);
  formula(body, T`\grad{\dfrac{\partial L}{\partial W_{hh}}}=\sum_{k=1}^{T}\dfrac{\partial L}{\partial h_k}\,(1-h_k^{2})\,h_{k-1}`, "add up the effect of W_hh at each time step: the effect at time 3, plus at time 2, plus at time 1.");

  source(
    body,
    "class_materials/LSTM.pptx slides 9-13 (RNN, unrolling, BPTT), slides 14-31 (cell, gates, update); class_materials/Understanding LSTM Networks.pdf p.6; class_materials/Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx slides 7, 10-13; class_materials/sample questions.jpg Q4. Not covered in slides: the product-of-gates gradient form (standard, direct path only).",
  );

  const dv = collapsible(body, "Show derivation: the gradient along the belt, and BPTT");
  formula(dv, T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t\;\Rightarrow\;\dfrac{\partial \cell{C_t}}{\partial \cell{C_{t-1}}}=\gatehi{f_t}\quad\text{(direct path)}`, "the old cell state enters only through a multiplication by f(t), so the slope along the belt is exactly f(t).");
  formula(dv, T`\dfrac{\partial \cell{C_t}}{\partial \cell{C_k}}=\dfrac{\partial \cell{C_t}}{\partial \cell{C_{t-1}}}\cdot\dfrac{\partial \cell{C_{t-1}}}{\partial \cell{C_{t-2}}}\cdots\dfrac{\partial \cell{C_{k+1}}}{\partial \cell{C_k}}=\gatehi{f_t}\,\gatehi{f_{t-1}}\cdots\gatehi{f_{k+1}}`, "the chain rule multiplies one factor per step between k and t.");
  formula(dv, T`\dfrac{\partial L}{\partial h_{t-1}}=\dfrac{\partial L}{\partial h_t}\,(1-h_t^{2})\,W_{hh}`, "going one step back through the RNN costs a tanh slope and a W_hh; repeat it for every step.");
  dv.append(h("p", { html: "The full derivative of C<sub>t</sub> also has paths through the gates, because f, i, C̃ depend on h<sub>t-1</sub>, which depends on C<sub>t-1</sub>. Those paths are small and are left out of the product form above; this is why it is written with ≈." }));

  const vn = collapsible(body, "Variant notes: other conventions");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> Libraries such as PyTorch split each gate into two matrices, W<sub>ih</sub> x<sub>t</sub> + W<sub>hh</sub> h<sub>t-1</sub>, and give each gate two bias vectors. One stacked W on [h, x] is the same model; the biases just add up." }),
    h("p", { html: "<strong>Variant note B.</strong> Peephole connections let the gates also read C<sub>t-1</sub> (or C<sub>t</sub>). They are not in the lecturer's slides and are ignored in this module." }),
    h("p", { html: "<strong>Variant note C.</strong> PyTorch stores the four gates in the order input, forget, candidate, output. The slides list forget first." }),
    h("p", { html: "<strong>Variant note D.</strong> The GRU merges the cell and hidden states and uses two gates. It is compared with the LSTM in the lab section." }),
  );
  const er = collapsible(body, "Erratum note: LSTM.pptx slide 27");
  const f = forgetGate(SLIDE27.Wf, SLIDE27.bf, SLIDE27.h, SLIDE27.x).f;
  er.append(
    h("p", {
      html: `<strong>Erratum note.</strong> Slide 27 prints W<sub>f</sub> and b<sub>f</sub> but states f<sub>t</sub> = ${fmtList(SLIDE27_STATED_F)}. The printed numbers give f<sub>t</sub> = ${fmtList(f)}. Also, h<sub>t-1</sub> has 2 entries but C<sub>t-1</sub> has 3, so the sizes do not match a single hidden size. Use the computed values; the exam problem below shows the working.`,
    }),
  );
}

const fmtList = (v) => `[${v.map((x) => fmt(x, 4)).join(", ")}]`;

export function buildPitfalls(body) {
  const r = lstmScalarRun(EXAM_P, [STEP_IN.x], STEP_IN.h, STEP_IN.c)[0];
  const swapped = sigmoid(EXAM_P.fh * STEP_IN.x + EXAM_P.fx * STEP_IN.h + EXAM_P.fb);
  const f27 = forgetGate(SLIDE27.Wf, SLIDE27.bf, SLIDE27.h, SLIDE27.x).f;
  const grow = cumProd(Array(10).fill(1.5)).at(-1);
  const items = [
    `<strong>Hidden first.</strong> The lecturer stacks [h<sub>t-1</sub>, x<sub>t</sub>]. With the lab's numbers, swapping the order gives f = ${fmt(swapped, 4)} instead of ${fmt(r.f, 4)}.`,
    `<strong>* is not a matrix product.</strong> C<sub>t</sub> = f * C<sub>t-1</sub> + i * C̃ multiplies entry by entry. Here f * C<sub>t-1</sub> = ${fmt(r.fc, 4)} and i * C̃ = ${fmt(r.ic, 4)}.`,
    `<strong>Do not drop the tanh in the output.</strong> h<sub>t</sub> = o * tanh(C<sub>t</sub>) = ${fmt(r.h, 4)}, not o * C<sub>t</sub> = ${fmt(r.o * r.c, 4)}.`,
    `<strong>The candidate uses tanh, the gates use sigmoid.</strong> A gate must lie between 0 and 1; the candidate may be negative (here ${fmt(r.cand, 4)}).`,
    `<strong>Slide 27 does not follow from its own numbers.</strong> The printed W<sub>f</sub> and b<sub>f</sub> give f = ${fmtList(f27)}, not ${fmtList(SLIDE27_STATED_F)}. See the Erratum note in the theory section.`,
    `<strong>Unrolling adds no parameters.</strong> An RNN layer with input 10 and hidden 64 has ${rnnParams(COUNT_IN.nh, COUNT_IN.nx, 1)} weights and biases whether the sentence has 3 words or 300. An LSTM layer has ${lstmParams(COUNT_IN.nh, COUNT_IN.nx, 1)}: four times the weight blocks of one gate.`,
    `<strong>Gradients can explode too.</strong> A factor of 1.5 per step grows to ${fmt(grow, 1)} after 10 steps. Gradient clipping is the usual remedy; the LSTM's forget gate is at most 1.`,
    "<strong>A gate near 1 is not a guarantee.</strong> The product form follows only the direct path along the belt. The forget gates must be learned near 1 for the memory to last.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
