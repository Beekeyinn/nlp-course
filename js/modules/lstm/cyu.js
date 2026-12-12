// Check your understanding: one conceptual, one numeric with live checker, one "what breaks if".
import { cellPath, hadamard, vecAdd } from "../../core/lstm.js";
import { fmt } from "../../ui/format.js";
import { h, T, dfn } from "../../ui/dom.js";

export function buildCyu(body, env) {
  const { choice } = env.ctx.sections;
  choice(body, {
    q: `<strong>1. Concept.</strong> What does the ${dfn("forget gate")} do?`,
    options: [
      { text: "It deletes the weights that were learned earlier in the sequence." },
      { text: `It multiplies each entry of the old ${dfn("cell state")} by a number between 0 and 1: near 0 erases that entry, near 1 keeps it.`, ok: true },
      { text: "It decides how much of the new input is written into the cell state." },
    ],
    why: "The forget gate scales the old cell state entry by entry. Deciding how much new content to write is the job of the input gate.",
  });

  const g = { f: 0.9, i: 0.2, cand: 0.5, c: 2, o: 0.5 };
  const cNew = () => vecAdd(hadamard([g.f], [g.c]), hadamard([g.i], [g.cand]))[0];
  const hNew = () => g.o * Math.tanh(cNew());
  const num = h("div", { class: "cyu-num" }, h("p", { html: `<strong>2. Numbers.</strong> A scalar LSTM has f = ${g.f}, i = ${g.i}, C̃ = ${g.cand}, o = ${g.o} and C<sub>t-1</sub> = ${g.c}. Compute C<sub>t</sub> and h<sub>t</sub>.` }));
  body.append(num);
  env.ctx.sections.checker(num, {
    label: "C(t) and h(t) (2 numbers)",
    expected: () => [cNew(), hNew()],
    steps: [
      { text: "<strong>Cell state.</strong> Keep f of the old memory and add i of the candidate.", tex: T`\cell{C_t}=\gatehi{f}*\cell{C_{t-1}}+\gatehi{i}*\tilde{C}=${g.f}\cdot${g.c}+${g.i}\cdot${g.cand}=${fmt(cNew(), 4)}` },
      { text: "<strong>Hidden state.</strong> Squash the cell state with tanh, then scale by the output gate.", tex: T`\hid{h_t}=\gatehi{o}*\tanh(\cell{C_t})=${g.o}\cdot${fmt(Math.tanh(cNew()), 4)}=${fmt(hNew(), 4)}` },
    ],
  });

  choice(body, {
    q: `<strong>3. What breaks if…</strong> the ${dfn("forget gate")} is stuck at 0 on every step?`,
    options: [
      { text: "The cell state grows without bound, because nothing is ever removed." },
      { text: `Nothing from earlier steps survives on the belt: C<sub>t</sub> = i * C̃ only, and the ${dfn("gradient")} along the belt from step 4 back to step 0 is ${fmt(cellPath([0, 0, 0, 0], 0, 4), 1)}. The cell cannot link distant steps.`, ok: true },
      { text: "Nothing: the weights themselves store the memory, so the gates are optional." },
    ],
    why: "With f = 0 the old cell state is multiplied by zero, so the memory and its gradient are erased. Stuck at 1 would be the opposite failure: it never forgets and the cell state keeps accumulating.",
  });
}
