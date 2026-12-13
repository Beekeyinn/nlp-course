// Exam-style problems (shape reused by the mock exam). Pure data + answer functions, Node-safe.
// Item: { id, tag, kind, type, title, source, marks, prompt, ask?, given?, parts:[{label, answer(given)}], answer(given), modelAnswer? }.
import { cellPath, cumProd, forgetGate, hadamard, lstmParams, lstmScalarRun, rnnForward, rnnParams, scalarRnn } from "../../core/lstm.js";
import { Q4_PROMPT, VANISH_PROMPT, modelAnswerQ4, modelAnswerVanishing } from "./answer.js";
import { COUNT_IN, EXAM_P, PATH_IN, RNN_IN, RNN_P, SLIDE27, STEP_IN } from "./params.js";

const gates = (g) => lstmScalarRun(g.p, [g.x], g.h, g.c)[0];
const run = (g) => lstmScalarRun(g.p, g.xs, g.h0, g.c0);
const rnn = (g) => rnnForward(scalarRnn(g.p), g.xs.map((x) => [x]), [g.h0]).map((s) => s.h[0]);
const pathFactors = (g) => g.ws.map((w, j) => w * g.slopes[j]);

// Numeric items get answer(given) = every part's numbers in order; theory items carry modelAnswer instead.
const numeric = (p) => ({ type: "numeric", marks: 10, ...p, answer: (g = p.given) => p.parts.flatMap((pt) => [].concat(pt.answer(g))) });

export const problems = [
  {
    id: "exam-q4",
    tag: "Exam Q4",
    kind: "theory",
    type: "theory",
    title: "LSTM gates and long-term dependencies",
    source: "class_materials/sample questions.jpg (Q4)",
    marks: 10,
    prompt: Q4_PROMPT,
    parts: [],
    ...modelAnswerQ4(),
  },
  numeric({
    id: "pb-lstm-slide27",
    tag: "Forget gate",
    kind: "slide27",
    title: "Forget gate with the base-10 numbers",
    source: "class_materials/LSTM.pptx slide 27",
    prompt: "Explain what the forget gate does to the cell state. Compute the forget gate $f_t$ and the gated cell state $f_t$ * $C_{t-1}$, given:",
    ask: "$x_t$ = [1.0, 0.5], $h_{t-1}$ = [0.3, 0.7], $C_{t-1}$ = [0.9, 0.4, 0.2], $b_f$ = [0.0, 0.5, −0.3] and $W_f$ as shown (3 by 4, acting on [$h_{t-1}$, $x_t$]).",
    given: structuredClone(SLIDE27),
    golden: { f: "slide27-f", fc: "slide27-fc" },
    parts: [
      { label: "Forget gate $f_t$ (3 numbers)", answer: (g) => forgetGate(g.Wf, g.bf, g.h, g.x).f },
      { label: "Gated cell state $f_t$ * $C_{t-1}$ (3 numbers)", answer: (g) => hadamard(forgetGate(g.Wf, g.bf, g.h, g.x).f, g.c) },
    ],
  }),
  numeric({
    id: "var-lstm-1",
    tag: "Practice 1",
    kind: "lstm-step",
    title: "One LSTM step, scalar",
    source: "notes/problem-bank.md (generated variant)",
    prompt: "Explain the roles of the input gate and the candidate state. A scalar LSTM (hidden size 1) reads one input. Compute the four gate values, then the new cell state $C_t$ and hidden state $h_t$, given:",
    ask: "$x_t$, $h_{t-1}$, $C_{t-1}$ and the weights below. Each gate is σ($w_h$·$h_{t-1}$ + $w_x$·$x_t$ + b); the candidate uses tanh.",
    given: { p: { ...EXAM_P }, ...STEP_IN },
    parts: [
      { label: "Gates $f_t$, $i_t$, C̃_t, $o_t$ (4 numbers)", answer: (g) => [gates(g).f, gates(g).i, gates(g).cand, gates(g).o] },
      { label: "$C_t$ and $h_t$ (2 numbers)", answer: (g) => [gates(g).c, gates(g).h] },
    ],
  }),
  numeric({
    id: "var-lstm-2",
    tag: "Practice 2",
    kind: "lstm-seq",
    title: "LSTM unrolled for two steps",
    source: "notes/problem-bank.md (generated variant)",
    prompt: "Explain why the same weights are used at every time step. Starting from $h_0$ = 0 and $C_0$ = 0, compute $h_1$, $C_1$, $h_2$ and $C_2$ for the inputs $x_1$, $x_2$ and the weights below.",
    ask: "Use the hidden-weight-first form: gate = σ($w_h$·$h_{t-1}$ + $w_x$·$x_t$ + b).",
    given: { p: { ...EXAM_P }, xs: [1, -1], h0: 0, c0: 0 },
    parts: [{ label: "$h_1$, $C_1$, $h_2$, $C_2$ (4 numbers)", answer: (g) => run(g).flatMap((s) => [s.h, s.c]) }],
  }),
  numeric({
    id: "var-rnn-1",
    tag: "Practice 3",
    kind: "rnn",
    title: "Vanilla RNN unrolled for three steps",
    source: "class_materials/LSTM.pptx slide 10 ($h_t$ = tanh($W_{\\text{hh}}$ $h_{t-1}$ + $W_{\\text{xh}}$ $x_t$ + b))",
    prompt: "Explain why information from step 1 fades in a plain RNN. Compute $h_1$, $h_2$ and $h_3$ with $h_0$ = 0, given:",
    ask: "$h_t$ = tanh($w_{\\text{hh}}$·$h_{t-1}$ + $w_{\\text{xh}}$·$x_t$ + b) with the weights and inputs below.",
    given: { p: { ...RNN_P }, xs: [...RNN_IN.xs], h0: RNN_IN.h0 },
    parts: [{ label: "$h_1$, $h_2$, $h_3$ (3 numbers)", answer: (g) => rnn(g) }],
  }),
  numeric({
    id: "pb-lstm-03",
    tag: "Practice 4",
    kind: "count",
    title: "How many parameters? nn.RNN(10, 64) and nn.LSTM(10, 64)",
    source: "class_materials/Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx slide 7 (notes/problem-bank.md PB-lstm-03)",
    prompt: "Explain why the parameter count does not depend on the sequence length. For an RNN layer with input size 10 and hidden size 64, compute:",
    ask: "(a) the RNN's parameters as PyTorch counts them (two biases), (b) the same with one bias, as in the textbook equation, (c) an LSTM layer of the same sizes with one bias per gate.",
    given: { ...COUNT_IN },
    parts: [
      { label: "(a) RNN, two biases", answer: (g) => rnnParams(g.nh, g.nx, 2) },
      { label: "(b) RNN, one bias", answer: (g) => rnnParams(g.nh, g.nx, 1) },
      { label: "(c) LSTM, one bias per gate", answer: (g) => lstmParams(g.nh, g.nx, 1) },
    ],
  }),
  numeric({
    id: "var-lstm-3",
    tag: "Practice 5",
    kind: "path",
    title: "Gradient path: forget gates against RNN factors",
    source: "class_materials/LSTM.pptx slides 9-13 (vanishing gradient); product form is standard, not in slides",
    prompt: "Explain why the gradient along an LSTM's cell state survives longer than along a plain RNN's hidden state. Over four steps compute both products, given:",
    ask: "Forget gates $f_1$..$f_4$ on the cell-state path, and for the RNN the weight w and tanh slope at each step.",
    given: structuredClone(PATH_IN),
    parts: [
      { label: "LSTM: ∂$C_4$/∂$C_0$ = $f_1$ $f_2$ $f_3$ $f_4$", answer: (g) => cellPath(g.fs, 0, g.fs.length) },
      { label: "RNN: ∂$h_4$/∂$h_0$ = Π w·tanh′ (4 factors)", answer: (g) => cumProd(pathFactors(g)).at(-1) },
    ],
  }),
  {
    id: "var-lstm-theory-1",
    tag: "Practice 6",
    kind: "theory",
    type: "theory",
    title: "Vanishing gradient in an RNN, and the LSTM fix",
    source: "notes/problem-bank.md (generated variant)",
    marks: 10,
    prompt: VANISH_PROMPT,
    parts: [],
    ...modelAnswerVanishing(),
  },
];
