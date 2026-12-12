// Model answers for the theory questions (Q4 and a vanishing-gradient variant). Node-safe: numbers from js/core, no DOM.
import { T, dfn } from "../../ui/dom.js";
import { cellPath, cumProd, lstmScalarRun } from "../../core/lstm.js";
import { fmt } from "../../ui/format.js";
import { EXAM_P, PATH_IN, STEP_IN } from "./params.js";

export const Q4_PROMPT =
  "Describe the various gates in a Long Short-Term Memory (LSTM) network along with their corresponding mathematical formulations. Additionally, explain how an LSTM is able to capture and maintain long-term dependencies in sequential data.";

export const VANISH_PROMPT = "Explain the vanishing gradient problem in a vanilla RNN and describe how an LSTM avoids it. Support your answer with the relevant formulas and a small numeric example.";

/** Exam Q4: Definition 2, Formula 3, Why 3, Worked numeric 1, Conclusion 1. */
export function modelAnswerQ4() {
  const s = lstmScalarRun(EXAM_P, [STEP_IN.x], STEP_IN.h, STEP_IN.c)[0];
  const n = 10;
  const keep = 0.9;
  const lstmN = cumProd(Array(n).fill(keep)).at(-1);
  const rnnN = cumProd(Array(n).fill(0.5)).at(-1);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `An ${dfn("lstm", "LSTM")} is a ${dfn("rnn", "recurrent network")} with two states: the ${dfn("cell state")} C<sub>t</sub>, a conveyor belt that carries long-term memory, and the ${dfn("hidden state")} h<sub>t</sub>, the short-term output. Three ${dfn("gate", "gates")}, each a ${dfn("sigmoid")} layer with values between 0 and 1, control the belt: the ${dfn("forget gate")}, the ${dfn("input gate")} and the ${dfn("output gate")}.`,
        earn: "1 mark: cell state (long-term) and hidden state (short-term). 1 mark: three sigmoid gates with values between 0 and 1.",
      },
      {
        part: "Formulas",
        marks: 3,
        text: `W are weight matrices, b biases, [h<sub>t-1</sub>, x<sub>t</sub>] the ${dfn("concatenation", "stacked")} input, σ the sigmoid, and * the ${dfn("elementwise product")}.`,
        tex: T`\begin{aligned}\gatehi{f_t}&=\sigma(W_f\cdot[h_{t-1},x_t]+b_f)&&\text{forget gate}\\\gatehi{i_t}&=\sigma(W_i\cdot[h_{t-1},x_t]+b_i)&&\text{input gate}\\\tilde{C}_t&=\tanh(W_C\cdot[h_{t-1},x_t]+b_C)&&\text{candidate}\\\cell{C_t}&=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t&&\text{cell update}\\\gatehi{o_t}&=\sigma(W_o\,[h_{t-1},x_t]+b_o)&&\text{output gate}\\\hid{h_t}&=\gatehi{o_t}*\tanh(\cell{C_t})&&\text{hidden state}\end{aligned}`,
        inWords: "the forget gate decides how much old memory to keep, the input gate how much of the new candidate to write, and the output gate how much of the memory to show as h_t.",
        earn: "1 mark: forget and input gates with the candidate. 1 mark: cell update C_t = f_t * C_(t-1) + i_t * C~_t. 1 mark: output gate and h_t = o_t * tanh(C_t).",
      },
      {
        part: "Why it keeps long-term dependencies",
        marks: 3,
        text: `The cell update is additive: the old memory is multiplied only by f<sub>t</sub> and then a new term is added. It does not pass through a weight matrix and a tanh at every step, so ∂C<sub>t</sub>/∂C<sub>t-1</sub> = f<sub>t</sub> along the belt. When the network learns f<sub>t</sub> near 1, both the memory and its ${dfn("gradient")} travel many steps almost unchanged. A plain RNN multiplies by W·tanh′ at every step, which is usually below 1, so the gradient shrinks (${dfn("vanishing gradient")}). For example, ${n} steps of ${fmt(keep, 1)} leave ${fmt(lstmN, 4)}; ${n} steps of 0.5 leave ${fmt(rnnN, 4)}. The input and output gates choose what to write and what to read, so useful facts stay and noise is ignored.`,
        earn: "1 mark: additive cell update (conveyor belt). 1 mark: gradient along the cell state is f_t, near 1 keeps it alive. 1 mark: contrast with the RNN's repeated multiplication and the role of the gates.",
      },
      {
        part: "Worked numeric",
        marks: 1,
        text: `One step with x<sub>t</sub> = ${fmt(STEP_IN.x, 1)}, h<sub>t-1</sub> = ${fmt(STEP_IN.h, 1)}, C<sub>t-1</sub> = ${fmt(STEP_IN.c, 1)}: f = ${fmt(s.f, 4)}, i = ${fmt(s.i, 4)}, C̃ = ${fmt(s.cand, 4)}, o = ${fmt(s.o, 4)}, so C<sub>t</sub> = ${fmt(s.c, 4)} and h<sub>t</sub> = ${fmt(s.h, 4)}.`,
        earn: "1 mark: C_t and h_t within ±0.001.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "Gates turn the cell state into a protected, additive memory. That is why an LSTM can store a fact for many steps and use it later, where a plain RNN loses it.",
        earn: "1 mark: links the additive gated cell state to long-term dependencies.",
      },
    ],
    mistakes: [
      "Writing σ(W[h, x]) without the biases b.",
      "Multiplying the forget gate by the wrong thing: it gates the old cell state, f<sub>t</sub> * C<sub>t-1</sub>, not h<sub>t-1</sub>.",
      "Writing h<sub>t</sub> = o<sub>t</sub> * C<sub>t</sub>. The cell state goes through tanh first.",
      "Using tanh for the three gates. Gates use sigmoid (0 to 1). Only the candidate and the squash of C<sub>t</sub> use tanh.",
      "Saying 'it has memory' with no mechanism. State the additive update and ∂C<sub>t</sub>/∂C<sub>t-1</sub> = f<sub>t</sub>.",
      "Mixing up the two states: C<sub>t</sub> is the long-term memory, h<sub>t</sub> the short-term output.",
    ],
  };
}

/** Variant: vanishing gradient. Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1. */
export function modelAnswerVanishing() {
  const { fs, ws, slopes } = PATH_IN;
  const factors = ws.map((w, j) => w * slopes[j]);
  const lstmP = cellPath(fs, 0, fs.length);
  const rnnP = cumProd(factors).at(-1);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `In a vanilla ${dfn("rnn", "RNN")} the hidden state is h<sub>t</sub> = tanh(W<sub>hh</sub>h<sub>t-1</sub> + W<sub>xh</sub>x<sub>t</sub> + b), with the same weights at every step. ${dfn("bptt", "Backpropagation through time")} sends the ${dfn("gradient")} back through every step. The ${dfn("vanishing gradient")} problem is that this gradient shrinks toward 0 as it travels back, so early steps cannot be learned.`,
        earn: "1 mark: the RNN recurrence with shared weights. 1 mark: gradient shrinking toward 0 with distance.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "",
        tex: T`\grad{\frac{\partial L}{\partial h_k}}=\frac{\partial L}{\partial h_T}\prod_{j=k+1}^{T}\frac{\partial h_j}{\partial h_{j-1}},\qquad \frac{\partial h_j}{\partial h_{j-1}}=W_{hh}\,(1-h_j^{2})\qquad\text{versus}\qquad \frac{\partial \cell{C_t}}{\partial \cell{C_k}}=\prod_{j=k+1}^{t}\gatehi{f_j}`,
        inWords: "the RNN gradient is a product of T−k factors W(1−h²); the LSTM cell-state gradient is a product of forget gates.",
        earn: "1 mark: the RNN product of Jacobians. 1 mark: the LSTM product of forget gates.",
      },
      {
        part: "Why",
        marks: 3,
        text: `Each RNN factor is a weight times the tanh slope 1 − h², and the slope is at most 1. If the factors are below 1 the product falls exponentially with the gap (vanishing); above 1 it grows (${dfn("exploding gradient", "exploding")}). The LSTM replaces the repeated W-and-tanh with the additive cell update, so its factor is the forget gate, which the network can keep near 1.`,
        earn: "1 mark: tanh slope at most 1 and repeated multiplication. 1 mark: exponential shrink or growth with the gap. 1 mark: LSTM additive path with factor f_t.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `Over ${fs.length} steps the forget gates ${fs.map((f) => fmt(f, 1)).join(", ")} multiply to ${fmt(lstmP, 4)}. The RNN factors w·tanh′ = ${factors.map((f) => fmt(f, 2)).join(", ")} multiply to ${fmt(rnnP, 4)}.`,
        earn: "1 mark: the LSTM product. 1 mark: the RNN product (each within ±0.001).",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "A product of many factors below 1 vanishes. The LSTM keeps its factors near 1 through the forget gate, so its gradient survives much longer.",
        earn: "1 mark: contrasts the two products in one sentence.",
      },
    ],
    mistakes: [
      "Saying the gradient vanishes 'because of the sigmoid' only. In the RNN it is the repeated W and tanh′ factors.",
      "Forgetting that the same weights are used at every step, so the same factor repeats.",
      "Claiming an LSTM can never lose gradient. It only keeps the cell-state path near f<sub>t</sub>, which can still be below 1.",
      "Mixing up vanishing (factors below 1) and exploding (factors above 1).",
    ],
  };
}
