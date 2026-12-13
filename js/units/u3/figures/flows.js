// Unit 3 data-flow figures: the LSTM cell (old module spec), one RNN cell, the encoder-decoder pass. Toy inputs sit above the diagram.
// Every number comes from js/core (lstmStep, rnnForward, lstmScalarRun); the toy weights are fixed, the sizes and inputs are the student's.
import { lstmScalarRun, matVec, rnnForward, toyRnnParams } from "../../../core/lstm.js";
import { T, h, store } from "../../../ui/dom.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { CELL_DEFAULT, cellSpec, toyEditor, vecInputs } from "../../../modules/lstm/flows.js";
import { encdecFacts } from "../calc.js";

const cut = (a, n) => a.slice(0, n);
const sh = (...d) => `[${d.join(", ")}]`;
const B = (id, label, col, row, colorVar, math) => ({ id, label, x: col * 244, y: row * 190, w: 124, h: 64, colorVar, math }); // 244 pitch = 120-unit edges
const E = (from, to, shape, via) => ({ from, to, shape, via });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label, colorVar, shape) => ({ edge, label, colorVar, shape });

/** Mount a flow: toy editor row above, diagram below. build(toy, track) -> { spec, fill(ed) }; the diagram re-runs on every edit. */
function toyFlow(init, build) {
  return (host, api) => {
    const toy = store(init);
    const offs = [];
    const ed = h("div", { class: "toy-ed" });
    const root = h("div");
    host.append(ed, root);
    const spec = build(toy, ed, (off) => offs.push(off));
    const fig = dataflowFigure({ boxes: spec.boxes, edges: spec.edges, steps: spec.steps, state: toy.get() })(root, api);
    offs.push(toy.on((s) => fig.controller.update(s)));
    return {
      ...fig,
      destroy() {
        offs.forEach((off) => off());
        fig.destroy();
        ed.remove();
        root.remove();
      },
    };
  };
}

// ---- LSTM cell (3.3.2): the old module's spec ----

export const CELL_LABELS = ["Stack h and x", "Forget gate", "Apply the forget gate", "Input gate and candidate", "Apply the input gate", "Update the cell state", "Output gate", "Hidden state"];
export const CELL_BODIES = [
  "Join the previous hidden state and the new input into one vector, hidden part first.",
  "A sigmoid layer reads the stacked vector and gives one forget value per cell entry.",
  "Multiply the old cell state by the forget values, entry by entry.",
  "Two layers read the stacked vector: a sigmoid for the input gate and a tanh for the candidate.",
  "Multiply the candidate by the input gate.",
  "Add the kept part and the written part to get the new cell state.",
  "Squash the new cell state with tanh and compute the output gate from the stacked vector.",
  "Multiply the two to get the new hidden state; the new hidden and cell states go to the next step.",
];

/** Steps of the cell flow at its default toy input (for the beat list). */
export const cellFlowSteps = () => cellSpec().steps(CELL_DEFAULT);

export const cellFlow = toyFlow(CELL_DEFAULT, (toy, ed, track) => {
  const spec = cellSpec();
  toyEditor(ed, toy, spec.spec, track);
  return spec;
});

// ---- one RNN cell (3.2.1) ----

export const RNN_LABELS = ["Inputs", "Two products", "Add the bias", "Squash with tanh", "New hidden state"];
export const RNN_BODIES = [
  "The input and the previous hidden state enter the cell.",
  "Multiply each by its own weight matrix.",
  "Add the two products and the bias.",
  "Apply tanh to every entry.",
  "The result goes to the output layer and is fed back as the next previous state.",
];

const RNN_DEFAULT = { nH: 2, nX: 1, x: [1, 0.5], h: [0.5, -0.3, 0.2] };

function rnnCellSpec() {
  const S = (s) => {
    const P = toyRnnParams(s.nH, s.nX);
    const x = cut(s.x, s.nX);
    const hp = cut(s.h, s.nH);
    const [st] = rnnForward(P, [x], hp);
    return { P, x, hp, st, wx: matVec(P.Wxh, x), wh: matVec(P.Whh, hp) };
  };
  const boxes = [
    B("hprev", "h(t−1)", 0, 0, "--c-hidden", (s) => M(T`\hid{h_{t-1}}`, "the memory carried in from the previous step.", { "h(t−1)": S(s).hp })),
    B("wh", "Wₕₕ h(t−1)", 1, 0, "--c-hidden", (s) => M(T`W_{hh}\hid{h_{t-1}}`, "the old memory multiplied by the recurrent weight matrix.", { "Wₕₕ": S(s).P.Whh, "Wₕₕ h(t−1)": S(s).wh })),
    B("sum", "add + b", 2, 0, null, (s) => M(T`a_t=W_{hh}h_{t-1}+W_{xh}x_t+b`, "the two products plus the bias, before tanh.", { b: S(s).P.b, "a(t)": S(s).st.a })),
    B("tanh", "tanh", 3, 0, null, (s) => M(T`\tanh(a_t)`, "squash each entry to between −1 and 1.", { "a(t)": S(s).st.a, "tanh a(t)": S(s).st.h })),
    B("h", "h(t)", 4, 0, "--c-hidden", (s) => M(T`\hid{h_t}=\tanh(a_t)`, "the new memory: sent to the output layer and fed back as the next h(t−1).", { "h(t)": S(s).st.h })),
    B("x", "x(t)", 0, 1, null, (s) => M(T`x_t`, "the new input at this time step.", { "x(t)": S(s).x })),
    B("wx", "Wₓₕ x(t)", 1, 1, null, (s) => M(T`W_{xh}x_t`, "the input multiplied by the input weight matrix.", { "Wₓₕ": S(s).P.Wxh, "Wₓₕ x(t)": S(s).wx })),
  ];
  const vec = (s) => sh(s.nH);
  const edges = [E("hprev", "wh", vec), E("x", "wx", (s) => sh(s.nX)), E("wh", "sum", vec), E("wx", "sum", vec), E("sum", "tanh", vec), E("tanh", "h", vec)];
  const steps = (s) => {
    const r = S(s);
    return [
      { caption: "The input x(t) and the previous hidden state h(t−1) enter the cell.", active: ["x", "hprev"], packets: [pk("hprev>wh", "h(t−1)", "--c-hidden"), pk("x>wx", "x(t)", null)], values: { "x(t)": r.x, "h(t−1)": r.hp } },
      { caption: "Each is multiplied by its own weight matrix.", active: ["wh", "wx"], packets: [pk("wh>sum", "Wₕₕ h", "--c-hidden"), pk("wx>sum", "Wₓₕ x", null)], values: { "Wₕₕ h(t−1)": r.wh, "Wₓₕ x(t)": r.wx } },
      { caption: "The two products and the bias b are added: a(t).", active: ["sum"], packets: [pk("sum>tanh", "a(t)", null)], values: { b: r.P.b, "a(t)": r.st.a } },
      { caption: "Tanh squashes every entry of a(t).", active: ["tanh"], packets: [pk("tanh>h", "h(t)", "--c-hidden")], values: { "h(t)": r.st.h } },
      { caption: "h(t) goes to the output layer and returns as the next step's h(t−1).", active: ["h"], packets: [], values: { "h(t)": r.st.h } },
    ];
  };
  const edit = (s, set) => [vecInputs("x(t)", s.x, s.nX, (x) => set({ x })), vecInputs("h(t−1)", s.h, s.nH, (hh) => set({ h: hh }))];
  return { boxes, edges, steps, spec: edit };
}

export const rnnFlowSteps = () => rnnCellSpec().steps(RNN_DEFAULT);

export const rnnFlow = toyFlow(RNN_DEFAULT, (toy, ed, track) => {
  const spec = rnnCellSpec();
  toyEditor(ed, toy, spec.spec, track);
  return spec;
});

// ---- encoder, context vector, decoder (3.4.2) ----

export const ENCDEC_LABELS = ["First token", "Every token", "The context vector", "Decoder start", "Scores for the next word", "Next input"];
export const ENCDEC_BODIES = [
  "The encoder LSTM reads the first token and updates its hidden and cell states.",
  "It repeats for every token and discards the per-step outputs.",
  "After the last token the final hidden and cell states become the context vector.",
  "The decoder starts from the context and reads the start token.",
  "A linear layer scores every vocabulary word; the best one is the first output token.",
  "That token, or the true token in training, is the next decoder input; the loop ends at the end-of-sequence token.",
];

const ENCDEC_DEFAULT = { xs: [1, -1, 0.5], dx: [0.5, 1] };

function encdecSpec() {
  const { p } = encdecFacts();
  // layout: encoder on row 0, decoder on row 1 under it (3 columns), so the whole pass fits one pane width
  // same weights in both halves (the toy of the text); the decoder starts from the encoder's final (h, C)
  const R = (s) => {
    const enc = lstmScalarRun(p, s.xs, 0, 0);
    const ctx = { h: enc.at(-1).h, c: enc.at(-1).c };
    return { enc, ctx, dec: lstmScalarRun(p, s.dx, ctx.h, ctx.c) };
  };
  const boxes = [
    B("enc1", "encoder t=1", 0, 0, "--c-hidden", (s) => M(T`\hid{h_1}=\gatehi{o_1}*\tanh(\cell{C_1})`, "the encoder's first step from h = 0 and C = 0.", { "x(1)": s.xs[0], "h(1)": R(s).enc[0].h, "C(1)": R(s).enc[0].c })),
    B("enc2", "encoder t=2", 1, 0, "--c-hidden", (s) => M(T`\hid{h_2}=\gatehi{o_2}*\tanh(\cell{C_2})`, "the same cell, started from the first step's states.", { "x(2)": s.xs[1], "h(2)": R(s).enc[1].h, "C(2)": R(s).enc[1].c })),
    B("enc3", "encoder t=m", 2, 0, "--c-hidden", (s) => M(T`\hid{h_m}=\gatehi{o_m}*\tanh(\cell{C_m})`, "the last encoder step, here m = 3.", { "x(3)": s.xs[2], "h(3)": R(s).enc[2].h, "C(3)": R(s).enc[2].c })),
    B("ctx", "context (h, C)", 0, 1, "--c-cell", (s) => M(T`\text{context}=(\hid{h_m},\ \cell{C_m})`, "the final hidden and cell state, copied to the decoder.", { "h(m)": R(s).ctx.h, "C(m)": R(s).ctx.c })),
    B("dec1", "decoder step 1", 1, 1, "--c-hidden", (s) => M(T`\hid{h'_1}=\gatehi{o'_1}*\tanh(\cell{C'_1})`, "the first decoder step, started from the context.", { "x′(1)": s.dx[0], "h′(1)": R(s).dec[0].h, "C′(1)": R(s).dec[0].c })),
    B("out1", "scores over vocabulary", 1, 2, null, () => M(T`\text{scores}=W_{\text{out}}\hid{h'_1}`, "a linear layer gives one score per vocabulary word; this toy has no vocabulary, so only the path is shown.", {})),
    B("dec2", "decoder step 2", 2, 1, "--c-hidden", (s) => M(T`\hid{h'_2}=\gatehi{o'_2}*\tanh(\cell{C'_2})`, "the second decoder step, started from the first one's states.", { "x′(2)": s.dx[1], "h′(2)": R(s).dec[1].h, "C′(2)": R(s).dec[1].c })),
  ];
  const one = () => "[1]";
  const edges = [E("enc1", "enc2", one), E("enc2", "enc3", one), E("enc3", "ctx", one, [[2 * 244 + 62, 127], [62, 127]]), E("ctx", "dec1", () => "[2]"), E("dec1", "out1", () => "[|V|]"), E("out1", "dec2", () => "[1]"), E("dec1", "dec2", one)];
  const steps = (s) => {
    const r = R(s);
    return [
      { caption: "The encoder reads x(1) and updates its hidden and cell states.", active: ["enc1"], packets: [pk("enc1>enc2", "(h, C)", "--c-hidden")], values: { "h(1)": r.enc[0].h, "C(1)": r.enc[0].c } },
      { caption: "The same cell reads x(2) and x(3); each step's output is discarded.", active: ["enc2", "enc3"], packets: [pk("enc2>enc3", "(h, C)", "--c-hidden")], values: { "h(2)": r.enc[1].h, "C(2)": r.enc[1].c, "h(3)": r.enc[2].h, "C(3)": r.enc[2].c } },
      { caption: "The final states are the context vector.", active: ["enc3", "ctx"], packets: [pk("enc3>ctx", "(h, C)", "--c-cell")], values: { "h(m)": r.ctx.h, "C(m)": r.ctx.c } },
      { caption: "The decoder starts from the context and reads its first input.", active: ["ctx", "dec1"], packets: [pk("ctx>dec1", "context", "--c-cell")], values: { "h′(1)": r.dec[0].h, "C′(1)": r.dec[0].c } },
      { caption: "A linear layer scores every vocabulary word.", active: ["dec1", "out1"], packets: [pk("dec1>out1", "scores", null)], values: { "h′(1)": r.dec[0].h } },
      { caption: "The chosen token and the states go to the next decoder step.", active: ["out1", "dec2"], packets: [pk("out1>dec2", "token", null), pk("dec1>dec2", "(h, C)", "--c-hidden")], values: { "h′(2)": r.dec[1].h, "C′(2)": r.dec[1].c } },
    ];
  };
  return { boxes, edges, steps };
}

export const encdecFlowSteps = () => encdecSpec().steps(ENCDEC_DEFAULT);

export const encdecFlow = toyFlow(ENCDEC_DEFAULT, (toy, ed) => {
  ed.append(
    vecInputs("Encoder inputs", toy.get().xs, 3, (xs) => toy.set({ xs })),
    vecInputs("Decoder inputs", toy.get().dx, 2, (dx) => toy.set({ dx })),
  );
  return encdecSpec();
});
