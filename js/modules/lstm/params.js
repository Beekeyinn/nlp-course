// Fixed toy numbers shared by the lab, stepper, problems and bridges. Node-safe, no DOM.

/** Hand-sized scalar LSTM (exam scale). Keys: see SCALAR_LSTM_KEYS in js/core/lstm.js. */
export const EXAM_P = { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 };

/** One step of the lab and of problem "one LSTM step". */
export const STEP_IN = { x: 1, h: 0.5, c: 1 };

/** Unrolled input sequence x_1..x_4 with h_0 = C_0 = 0. */
export const SEQ_IN = { xs: [1, -1, 0.5, 1], h0: 0, c0: 0 };

/** Scalar vanilla RNN, 3 steps (the slide's h1, h2, h3). */
export const RNN_P = { whh: 0.5, wxh: 1, b: 0 };
export const RNN_IN = { xs: [1, 0.5, -1], h0: 0, y: 0.5 };

/** LSTM.pptx slide 27, original numbers. h_{t-1} has 2 entries and C_{t-1} 3: the slide's own inconsistency (Erratum note). */
export const SLIDE27 = {
  x: [1.0, 0.5],
  h: [0.3, 0.7],
  c: [0.9, 0.4, 0.2],
  Wf: [
    [0.2, -0.3, 0.4, 0.1],
    [-0.5, 0.6, -0.2, 0.8],
    [0.1, -0.4, 0.3, -0.6],
  ],
  bf: [0.0, 0.5, -0.3],
};

/** The forget gate the slide ASSUMES (it does not follow from its own W_f and b_f). */
export const SLIDE27_STATED_F = [0.1, 0.8, 0.0];

/** Gradient-path practice numbers: forget gates f_2..f_5 and RNN per-step weights and tanh slopes. */
export const PATH_IN = { fs: [0.9, 0.8, 0.9, 0.7], ws: [1.2, 1.2, 1.2, 1.2], slopes: [0.6, 0.5, 0.8, 0.4] };

/** PB-lstm-03: nn.RNN(input_size=10, hidden_size=64). */
export const COUNT_IN = { nx: 10, nh: 64 };

export const GRU_P = { zh: 0.5, zx: 1, rh: 1, rx: 0.5, ch: 1, cx: 1 };
