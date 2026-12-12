// Glossary and Python bridges for the LSTM module. Bridge expect() reads js/core with the same numbers as the snippets.
import { cellPath, cumProd, forgetGate, hadamard, lstmScalarRun, notebookLstm, notebookRnnCell, rnnForward, scalarRnn } from "../../core/lstm.js";
import { EXAM_P, PATH_IN, RNN_IN, RNN_P, SEQ_IN, SLIDE27, STEP_IN } from "./params.js";

export const glossary = {
  rnn: "Recurrent neural network: a network that reads a sequence one step at a time and passes a memory vector from step to step.",
  "recurrent neural network": "A network that reads a sequence one step at a time and passes a memory vector from step to step.",
  lstm: "Long short-term memory: a recurrent network whose cell has gates that decide what to forget, store and show.",
  sequence: "Items in order, such as the words of a sentence.",
  "time step": "One position in the sequence. Step t reads the t-th item.",
  unrolling: "Drawing the loop of a recurrent network as one copy of the cell per time step, all sharing the same weights.",
  "hidden state": "The vector h_t a recurrent network passes to the next step and uses for its output. In an LSTM it is the short-term state.",
  "cell state": "The vector C_t that runs along the top of an LSTM cell like a conveyor belt. It is the long-term memory.",
  gate: "A layer that outputs numbers between 0 and 1. Multiplying by it lets a fraction through: 0 blocks, 1 passes everything.",
  "forget gate": "The gate f_t that decides how much of the old cell state to keep.",
  "input gate": "The gate i_t that decides how much of the new candidate to write into the cell state.",
  "output gate": "The gate o_t that decides how much of the cell state to show as the hidden state.",
  "candidate state": "The proposed new content C̃_t, squashed by tanh to between −1 and 1.",
  sigmoid: "The squashing function 1 / (1 + e^−x). It maps any number to between 0 and 1, so it works as a gate.",
  tanh: "The squashing function tanh(x). It maps any number to between −1 and 1.",
  "elementwise product": "Multiplying two vectors entry by entry. The lecture writes it with * and it is also called the Hadamard product.",
  concatenation: "Placing vectors side by side to make a longer vector.",
  bias: "A number added before the activation. It shifts the gate toward open or closed.",
  weights: "The learned numbers of a layer. The same weights are used at every time step.",
  "long-term dependency": "A prediction that needs information from many steps earlier, such as the country named at the start of a long sentence.",
  gradient: "How much the loss changes when a number changes. Learning follows it.",
  "vanishing gradient": "A gradient so close to zero that the weights barely change, so learning stalls.",
  "exploding gradient": "A gradient that grows without limit as it flows back, so updates become huge and training breaks.",
  bptt: "Backpropagation through time: backpropagation on the unrolled network, adding up the effect of each time step.",
  "chain rule": "The rule for the derivative of a function of a function: multiply the derivatives along the path.",
  loss: "A number that says how wrong the output is. Training makes it smaller.",
  "learning rate": "How big a step each update takes along the negative gradient.",
  gru: "Gated recurrent unit: a lighter gated cell with an update gate and a reset gate and no separate cell state.",
  "update gate": "The GRU gate z_t that decides how much of the new candidate replaces the old hidden state.",
  "reset gate": "The GRU gate r_t that decides how much of the old hidden state is used to build the candidate.",
  peephole: "A variant in which the gates also look at the cell state. It is not in the lecturer's slides.",
  "parameter count": "How many learned numbers a layer holds: all weights plus all biases.",
  derivative: "The slope of a function: how fast the output changes when the input changes.",
};

const sigmoidPy = `def sigmoid(z):
    return 1 / (1 + np.exp(-z))
`;

// Scalar LSTM weights, hidden weight first. Same numbers as EXAM_P.
const SCALAR_PY = `W = {"f": np.array([0.5, 1.0]), "i": np.array([1.0, 0.5]), "C": np.array([1.0, 1.0]), "o": np.array([0.5, 0.5])}  # [w_h, w_x] per gate
b = {"f": 0.0, "i": 0.0, "C": 0.0, "o": 0.0}

def lstm_step(x, h_prev, c_prev):
    z = np.array([h_prev, x])  # [h_{t-1}, x_t], hidden first
    f = sigmoid(W["f"] @ z + b["f"])
    i = sigmoid(W["i"] @ z + b["i"])
    cand = np.tanh(W["C"] @ z + b["C"])
    o = sigmoid(W["o"] @ z + b["o"])
    c = f * c_prev + i * cand
    h = o * np.tanh(c)
    return f, i, cand, o, c, h
`;

const SCALAR_TORCH = `W = {"f": torch.tensor([0.5, 1.0]), "i": torch.tensor([1.0, 0.5]), "C": torch.tensor([1.0, 1.0]), "o": torch.tensor([0.5, 0.5])}
b = {"f": 0.0, "i": 0.0, "C": 0.0, "o": 0.0}

def lstm_step(x, h_prev, c_prev):
    z = torch.tensor([h_prev, x])
    f = torch.sigmoid(W["f"] @ z + b["f"])
    i = torch.sigmoid(W["i"] @ z + b["i"])
    cand = torch.tanh(W["C"] @ z + b["C"])
    o = torch.sigmoid(W["o"] @ z + b["o"])
    c = f * c_prev + i * cand
    h = o * torch.tanh(c)
    return f.item(), i.item(), cand.item(), o.item(), c.item(), h.item()
`;

const one = (r) => ({ f: r.f, i: r.i, cand: r.cand, o: r.o, c: r.c, h: r.h });
const SEQ = lstmScalarRun(EXAM_P, SEQ_IN.xs, SEQ_IN.h0, SEQ_IN.c0);
const PATH = { gap: PATH_IN.fs.length, f: cellPath(PATH_IN.fs, 0, PATH_IN.fs.length) };

// Notebook exercises (RNN_SUPP_03_Advance_Code.pdf): same draw order as the course code.
const NOTEBOOK_DRAWS = `W = {}
for g in ["f", "i", "o", "C"]:  # the exercise draws Wf, bf, Wi, bi, Wo, bo, Wc, bc in this order
    W[g] = np.random.randn(5, 8)
    W["b" + g] = np.random.randn(5, 1)
`;

export const bridges = [
  {
    id: "lstm-one-step",
    title: "One LSTM step with the lab's numbers (x = 1, h = 0.5, C = 1)",
    numpy: `import json
import numpy as np

${sigmoidPy}
${SCALAR_PY}
f, i, cand, o, c, h = lstm_step(1.0, 0.5, 1.0)  # x_t, h_{t-1}, C_{t-1}
print(json.dumps({"f": f, "i": i, "cand": cand, "o": o, "c": c, "h": h}))
`,
    torch: `import json
import torch

${SCALAR_TORCH}
f, i, cand, o, c, h = lstm_step(1.0, 0.5, 1.0)
print(json.dumps({"f": f, "i": i, "cand": cand, "o": o, "c": c, "h": h}))
`,
    expect: () => one(lstmScalarRun(EXAM_P, [STEP_IN.x], STEP_IN.h, STEP_IN.c)[0]),
  },
  {
    id: "lstm-unrolled",
    title: "Unrolled over t = 1..4 (x = 1, -1, 0.5, 1; h0 = C0 = 0)",
    numpy: `import json
import numpy as np

${sigmoidPy}
${SCALAR_PY}
h, c = 0.0, 0.0
hs, cs, fs = [], [], []
for x in [1.0, -1.0, 0.5, 1.0]:
    f, i, cand, o, c, h = lstm_step(x, h, c)  # the same W at every step
    fs.append(f)
    hs.append(h)
    cs.append(c)
print(json.dumps({"f": fs, "c": cs, "h": hs}))
`,
    torch: `import json
import torch

${SCALAR_TORCH}
h, c = 0.0, 0.0
hs, cs, fs = [], [], []
for x in [1.0, -1.0, 0.5, 1.0]:
    f, i, cand, o, c, h = lstm_step(x, h, c)
    fs.append(f)
    hs.append(h)
    cs.append(c)
print(json.dumps({"f": fs, "c": cs, "h": hs}))
`,
    expect: () => ({ f: SEQ.map((s) => s.f), c: SEQ.map((s) => s.c), h: SEQ.map((s) => s.h) }),
  },
  {
    id: "rnn-unrolled",
    title: "Vanilla RNN over three steps (the slide's h1, h2, h3)",
    numpy: `import json
import numpy as np

w_hh, w_xh, b = 0.5, 1.0, 0.0
h = 0.0
hs = []
for x in [1.0, 0.5, -1.0]:
    h = np.tanh(w_hh * h + w_xh * x + b)  # h_t = tanh(W_hh h_{t-1} + W_xh x_t + b)
    hs.append(float(h))
print(json.dumps({"h": hs}))
`,
    torch: `import json
import torch

w_hh, w_xh, b = 0.5, 1.0, 0.0
h = torch.tensor(0.0)
hs = []
for x in [1.0, 0.5, -1.0]:
    h = torch.tanh(w_hh * h + w_xh * x + b)
    hs.append(h.item())
print(json.dumps({"h": hs}))
`,
    expect: () => ({ h: rnnForward(scalarRnn(RNN_P), RNN_IN.xs.map((x) => [x]), [RNN_IN.h0]).map((s) => s.h[0]) }),
  },
  {
    id: "gradient-path",
    title: "Gradient path: product of forget gates vs product of w times tanh slope",
    numpy: `import json
import numpy as np

fs = [0.9, 0.8, 0.9, 0.7]  # forget gates f_1..f_4
ws = [1.2, 1.2, 1.2, 1.2]  # RNN recurrent weight at each step
slopes = [0.6, 0.5, 0.8, 0.4]  # tanh'(a_j) at each step
lstm = float(np.prod(fs))  # dC_4/dC_0, direct path
rnn = float(np.prod(np.array(ws) * np.array(slopes)))  # dh_4/dh_0
print(json.dumps({"lstm": lstm, "rnn": rnn, "lstm_cum": np.cumprod(fs).tolist()}))
`,
    torch: `import json
import torch

fs = torch.tensor([0.9, 0.8, 0.9, 0.7])
ws = torch.tensor([1.2, 1.2, 1.2, 1.2])
slopes = torch.tensor([0.6, 0.5, 0.8, 0.4])
print(json.dumps({"lstm": fs.prod().item(), "rnn": (ws * slopes).prod().item(), "lstm_cum": fs.cumprod(0).tolist()}))
`,
    expect: () => ({
      lstm: PATH.f,
      rnn: cumProd(PATH_IN.ws.map((w, j) => w * PATH_IN.slopes[j])).at(-1),
      lstm_cum: cumProd(PATH_IN.fs).slice(1),
    }),
  },
  {
    id: "slide27-forget-gate",
    title: "LSTM.pptx slide 27: forget gate from the printed W_f and b_f",
    numpy: `import json
import numpy as np

${sigmoidPy}
x = np.array([1.0, 0.5])
h = np.array([0.3, 0.7])
c = np.array([0.9, 0.4, 0.2])
Wf = np.array([[0.2, -0.3, 0.4, 0.1], [-0.5, 0.6, -0.2, 0.8], [0.1, -0.4, 0.3, -0.6]])
bf = np.array([0.0, 0.5, -0.3])
z = np.concatenate([h, x])  # [0.3, 0.7, 1.0, 0.5], hidden first
f = sigmoid(Wf @ z + bf)
print(json.dumps({"z": z.tolist(), "f": f.tolist(), "f_times_c": (f * c).tolist()}))
`,
    torch: `import json
import torch

x = torch.tensor([1.0, 0.5])
h = torch.tensor([0.3, 0.7])
c = torch.tensor([0.9, 0.4, 0.2])
Wf = torch.tensor([[0.2, -0.3, 0.4, 0.1], [-0.5, 0.6, -0.2, 0.8], [0.1, -0.4, 0.3, -0.6]])
bf = torch.tensor([0.0, 0.5, -0.3])
z = torch.cat([h, x])
f = torch.sigmoid(Wf @ z + bf)
print(json.dumps({"z": z.tolist(), "f": f.tolist(), "f_times_c": (f * c).tolist()}))
`,
    expect: () => {
      const g = forgetGate(SLIDE27.Wf, SLIDE27.bf, SLIDE27.h, SLIDE27.x);
      return { z: g.z, f: g.f, f_times_c: hadamard(g.f, SLIDE27.c) };
    },
  },
  {
    id: "notebook-rnn-cell",
    title: "Course notebook rnn_cell_forward (np.random.seed(1)): a_next[4]",
    numpy: `import json
import numpy as np

np.random.seed(1)
xt = np.random.randn(3, 10)
a_prev = np.random.randn(5, 10)
Waa = np.random.randn(5, 5)
Wax = np.random.randn(5, 3)
Wya = np.random.randn(2, 5)  # drawn only to keep the random stream in step
ba = np.random.randn(5, 1)
a_next = np.tanh(Waa @ a_prev + Wax @ xt + ba)
print(json.dumps({"a_next_row4": a_next[4].tolist()}))
`,
    torch: `import json
import numpy as np
import torch

np.random.seed(1)  # torch's generator differs, so draw with numpy and convert
xt = torch.tensor(np.random.randn(3, 10))
a_prev = torch.tensor(np.random.randn(5, 10))
Waa = torch.tensor(np.random.randn(5, 5))
Wax = torch.tensor(np.random.randn(5, 3))
np.random.randn(2, 5)
ba = torch.tensor(np.random.randn(5, 1))
a_next = torch.tanh(Waa @ a_prev + Wax @ xt + ba)
print(json.dumps({"a_next_row4": a_next[4].tolist()}))
`,
    expect: () => ({ a_next_row4: notebookRnnCell().aNext[4] }),
  },
  {
    id: "notebook-lstm-cell",
    title: "Course notebook lstm_cell_forward (np.random.seed(1)): a_next[4], c_next[2]",
    numpy: `import json
import numpy as np

${sigmoidPy}
np.random.seed(1)
xt = np.random.randn(3, 10)
a_prev = np.random.randn(5, 10)
c_prev = np.random.randn(5, 10)
${NOTEBOOK_DRAWS}
concat = np.concatenate([a_prev, xt], axis=0)  # [a_prev; xt]: hidden first, as in the slides
ft = sigmoid(W["f"] @ concat + W["bf"])
it = sigmoid(W["i"] @ concat + W["bi"])
ot = sigmoid(W["o"] @ concat + W["bo"])
cct = np.tanh(W["C"] @ concat + W["bC"])
c_next = ft * c_prev + it * cct
a_next = ot * np.tanh(c_next)
print(json.dumps({"a_next_row4": a_next[4].tolist(), "c_next_row2": c_next[2].tolist()}))
`,
    torch: `import json
import numpy as np
import torch

np.random.seed(1)  # draw with numpy so the numbers match the notebook, then use torch ops
xt = torch.tensor(np.random.randn(3, 10))
a_prev = torch.tensor(np.random.randn(5, 10))
c_prev = torch.tensor(np.random.randn(5, 10))
W = {}
for g in ["f", "i", "o", "C"]:
    W[g] = torch.tensor(np.random.randn(5, 8))
    W["b" + g] = torch.tensor(np.random.randn(5, 1))
concat = torch.cat([a_prev, xt], dim=0)
ft = torch.sigmoid(W["f"] @ concat + W["bf"])
it = torch.sigmoid(W["i"] @ concat + W["bi"])
ot = torch.sigmoid(W["o"] @ concat + W["bo"])
cct = torch.tanh(W["C"] @ concat + W["bC"])
c_next = ft * c_prev + it * cct
a_next = ot * torch.tanh(c_next)
print(json.dumps({"a_next_row4": a_next[4].tolist(), "c_next_row2": c_next[2].tolist()}))
`,
    expect: () => {
      const r = notebookLstm(0);
      return { a_next_row4: r.a[4], c_next_row2: r.c[2] };
    },
  },
  {
    id: "notebook-lstm-forward",
    title: "Course notebook lstm_forward, 7 steps (np.random.seed(1)): a[4][3][6], c[1][2][1]",
    numpy: `import json
import numpy as np

${sigmoidPy}
np.random.seed(1)
x = np.random.randn(3, 10, 7)
a0 = np.random.randn(5, 10)
${NOTEBOOK_DRAWS}
a_prev, c_prev = a0, np.zeros((5, 10))
a_all, c_all = [], []
for t in range(7):
    concat = np.concatenate([a_prev, x[:, :, t]], axis=0)
    ft = sigmoid(W["f"] @ concat + W["bf"])
    it = sigmoid(W["i"] @ concat + W["bi"])
    ot = sigmoid(W["o"] @ concat + W["bo"])
    cct = np.tanh(W["C"] @ concat + W["bC"])
    c_prev = ft * c_prev + it * cct
    a_prev = ot * np.tanh(c_prev)
    a_all.append(a_prev)
    c_all.append(c_prev)
a, c = np.stack(a_all, axis=2), np.stack(c_all, axis=2)  # shape (5, 10, 7)
print(json.dumps({"a_4_3_6": float(a[4, 3, 6]), "c_1_2_1": float(c[1, 2, 1])}))
`,
    torch: `import json
import numpy as np
import torch

np.random.seed(1)
x = torch.tensor(np.random.randn(3, 10, 7))
a = torch.tensor(np.random.randn(5, 10))
W = {}
for g in ["f", "i", "o", "C"]:
    W[g] = torch.tensor(np.random.randn(5, 8))
    W["b" + g] = torch.tensor(np.random.randn(5, 1))
c = torch.zeros(5, 10, dtype=torch.float64)
a_all, c_all = [], []
for t in range(7):
    z = torch.cat([a, x[:, :, t]], dim=0)
    f = torch.sigmoid(W["f"] @ z + W["bf"])
    i = torch.sigmoid(W["i"] @ z + W["bi"])
    o = torch.sigmoid(W["o"] @ z + W["bo"])
    cand = torch.tanh(W["C"] @ z + W["bC"])
    c = f * c + i * cand
    a = o * torch.tanh(c)
    a_all.append(a)
    c_all.append(c)
a_all, c_all = torch.stack(a_all, dim=2), torch.stack(c_all, dim=2)
print(json.dumps({"a_4_3_6": a_all[4, 3, 6].item(), "c_1_2_1": c_all[1, 2, 1].item()}))
`,
    expect: () => {
      const r = notebookLstm(7);
      return { a_4_3_6: r.a[4][3][6], c_1_2_1: r.c[1][2][1] };
    },
  },
];
