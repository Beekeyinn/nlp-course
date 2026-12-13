// 3.3.3 figures: the GRU against the LSTM, and one GRU step drawn as two valves on a blend. Numbers: js/core gruStep through ../calc.js.
import { gruFacts } from "../calc.js";
import { f4, plain, thou } from "../kit.js";
import { box, gate, line, scale, scene, sceneFigure, sceneState, txt } from "./scene.js";

/** One GRU step. fl is cumulative: z (update valves), r (reset valve), rh (r * h box), cand (candidate), h (new state). */
export function gruScene(F, fl = {}) {
  const items = [
    box("hprev", 20, 50, 110, 46, `h(t−1)\n${f4(F.hPrev)}`, { hue: "hidden" }),
    box("x", 20, 250, 110, 46, `x(t)\n${f4(F.x)}`),
    line("a-reset", [[130, 73], [320, 73]]),
    gate("g-r", 225, 73, fl.r ? F.r : undefined, { axis: "h" }),
    txt("l-r", 225, 112, fl.r ? `reset r = ${f4(F.r)}` : "reset gate", { anchor: "middle" }),
    box("rh", 320, 50, 140, 46, fl.rh ? `r × h(t−1)\n${f4(F.rh)}` : "r × h(t−1)", { hue: "hidden", cls: fl.rh ? "is-on" : "" }),
    line("a-rh", [[390, 96], [390, 250]]),
    line("a-x", [[130, 273], [320, 273]]),
    box("cand", 320, 250, 140, 46, fl.cand ? `h̃ = tanh(…)\n${f4(F.cand)}` : "candidate h̃\ntanh layer", { hue: "hidden", cls: fl.cand ? "is-on" : "" }),
    line("a-keep", [[75, 50], [75, 26], [700, 26], [700, 128]], { hue: "hidden" }),
    gate("g-keep", 540, 26, fl.z ? 1 - F.z : undefined, { axis: "h" }),
    txt("l-keep", 540, 64, fl.z ? `keeps 1 − z = ${f4(1 - F.z)}` : "keeps 1 − z", { anchor: "middle" }),
    line("a-write", [[460, 273], [700, 273], [700, 178]], { hue: "hidden" }),
    gate("g-write", 580, 273, fl.z ? F.z : undefined, { axis: "h" }),
    txt("l-write", 580, 240, fl.z ? `lets in z = ${f4(F.z)}` : "lets in z", { anchor: "middle" }),
    txt("l-z", 410, 190, fl.z ? `update gate z = σ(…) = ${f4(F.z)}` : "update gate z = σ([h, x])"),
    box("out", 640, 130, 120, 46, fl.h ? `h(t)\n${f4(F.h)}` : "h(t)\nadd the two", { hue: "hidden", cls: fl.h ? "is-on" : "" }),
    scale("scale", 20, 336, 170),
  ];
  const got = [fl.z && `update ${f4(F.z)}`, fl.r && `reset ${f4(F.r)}`, fl.cand && `candidate ${f4(F.cand)}`, fl.h && `new state ${f4(F.h)}`].filter(Boolean);
  return scene(780, 380, `GRU step with h(t−1) ${f4(F.hPrev)} and x(t) ${f4(F.x)}. ${got.length ? got.join(", ") : "Gates not computed yet"}.`, items);
}

/** LSTM beside GRU: the GRU has one state and two gates, so the cell state and the output gate are crossed out. */
function compareScene(F) {
  const lstm = [txt("t1", 20, 28, "LSTM: two states, three gates", { hue: "cell" }), box("c", 20, 44, 150, 44, "cell state C", { hue: "cell" }), box("h", 20, 104, 150, 44, "hidden state h", { hue: "hidden" })];
  const gates = [["f", "forget"], ["i", "input"], ["o", "output"]];
  gates.forEach(([g, n], k) => lstm.push(gate(`l-${g}`, 220 + k * 80, 66, undefined, { axis: "h" }), txt(`ln-${g}`, 220 + k * 80, 100, n, { anchor: "middle", muted: true })));
  const gru = [txt("t2", 400, 28, "GRU: one state, two gates", { hue: "hidden" }), box("gh", 400, 44, 150, 44, "state h", { hue: "hidden" }), box("gx", 400, 104, 150, 44, "no cell state", { cls: "is-off is-dash" })];
  [["z", "update"], ["r", "reset"]].forEach(([g, n], k) => gru.push(gate(`g-${g}`, 600 + k * 80, 66, undefined, { axis: "h" }), txt(`gn-${g}`, 600 + k * 80, 100, n, { anchor: "middle", muted: true })));
  gru.push(box("go", 580, 104, 120, 44, "no output gate", { cls: "is-off is-dash" }));
  const c = F.count;
  return scene(780, 190, `LSTM with a cell state, a hidden state and three gates beside a GRU with one state and two gates. Weight blocks: LSTM ${c.lstm / c.block}, GRU ${c.gru / c.block}.`, [...lstm, ...gru, txt("n", 20, 176, `Weight blocks per layer: LSTM 4, GRU 3, plain RNN 1`, { muted: true })]);
}

export function gruStates() {
  const F = gruFacts();
  const c = F.count;
  const mx = c.lstm;
  const chip = (t, o) => ({ t, ...o });
  return [
    sceneState(compareScene(F), { note: "Side by side: the GRU has one state and two gates, the LSTM two states and three gates." }),
    sceneState(gruScene(F, { z: true }), { note: `The update gate z = ${f4(F.z)} splits the blend: ${f4(1 - F.z)} of the old state is kept, ${f4(F.z)} of the new candidate is let in.` }),
    sceneState(gruScene(F, { z: true, r: true, rh: true, cand: true }), { note: `The reset gate r = ${f4(F.r)} shrinks the old state to ${f4(F.rh)} before the candidate ${f4(F.cand)} is built.` }),
    sceneState(gruScene(F, { z: true, r: true, rh: true, cand: true, h: true }), { note: `The two parts add: h(t) = ${f4((1 - F.z) * F.hPrev)} + ${f4(F.z * F.cand)} = ${f4(F.h)}. The two fractions add to 1.` }),
    {
      rows: [
        {
          label: "Numbers of one step, in order",
          chips: [chip(f4(F.z), { sub: "update z", cls: "is-new" }), chip(f4(F.r), { sub: "reset r", cls: "is-new" }), chip(f4(F.rh), { sub: "r × h(t−1)", cls: "is-on" }), chip(f4(F.cand), { sub: "candidate", cls: "is-on" }), chip(f4(F.h), { sub: "h(t)", cls: "is-win" })],
        },
      ],
      note: `With x = ${plain(F.x)}, h(t−1) = ${plain(F.hPrev)} and the weights from the exam.`,
    },
    {
      rows: [
        {
          label: `Parameters for nₓ = ${c.nx}, nₕ = ${c.nh}`,
          bars: [
            { id: "rnn", label: "plain RNN, 1 block", value: c.rnn, max: mx, text: thou(c.rnn) },
            { id: "gru", label: "GRU, 3 blocks", value: c.gru, max: mx, text: thou(c.gru) },
            { id: "lstm", label: "LSTM, 4 blocks", value: c.lstm, max: mx, text: thou(c.lstm) },
          ],
        },
      ],
      note: `Each block is nₕ (nₕ + nₓ) + nₕ = ${thou(c.block)} numbers. The GRU has ${thou(c.lstm - c.gru)} fewer than the LSTM.`,
    },
  ];
}

export const gruFigure = sceneFigure(() => gruStates());

/** Stepper steps for 3.3.3: one GRU step by hand. */
export function gruSteps() {
  const F = gruFacts();
  const p = F.p;
  const mk = (label, caption, latex, values, highlight, fl) => ({ label, caption, latex, values, highlight, scene: gruScene(F, fl) });
  return [
    mk("The inputs", `x(t) = ${plain(F.x)} and h(t−1) = ${plain(F.hPrev)}. The weights are (wₕ, wₓ): update (${plain(p.zh)}, ${plain(p.zx)}), reset (${plain(p.rh)}, ${plain(p.rx)}), candidate (${plain(p.ch)}, ${plain(p.cx)}).`, null, { x: F.x, "h(t−1)": F.hPrev }, ["x"], {}),
    mk("Update and reset gates", `z = σ(${plain(p.zh)}×${plain(F.hPrev)} + ${plain(p.zx)}×${plain(F.x)}) = ${f4(F.z)}; r = σ(${plain(p.rh)}×${plain(F.hPrev)} + ${plain(p.rx)}×${plain(F.x)}) = ${f4(F.r)}.`, `\\gatehi{z_t}=${f4(F.z)},\\qquad \\gatehi{r_t}=${f4(F.r)}`, { z: F.z, r: F.r }, ["z", "r"], { z: true, r: true }),
    mk("Reset state", `r × h(t−1) = ${f4(F.r)} × ${plain(F.hPrev)} = ${f4(F.rh)}.`, `\\gatehi{r_t}*h_{t-1}=${f4(F.rh)}`, { "r × h(t−1)": F.rh }, ["r × h(t−1)"], { z: true, r: true, rh: true }),
    mk("Candidate", `h̃ = tanh(${plain(p.ch)}×${f4(F.rh)} + ${plain(p.cx)}×${plain(F.x)}) = tanh(${f4(p.ch * F.rh + p.cx * F.x)}) = ${f4(F.cand)}.`, `\\tilde h_t=\\tanh(${f4(p.ch * F.rh + p.cx * F.x)})=${f4(F.cand)}`, { "h̃": F.cand }, ["h̃"], { z: true, r: true, rh: true, cand: true }),
    mk("New state", `h(t) = (1 − ${f4(F.z)}) × ${plain(F.hPrev)} + ${f4(F.z)} × ${f4(F.cand)} = ${f4((1 - F.z) * F.hPrev)} + ${f4(F.z * F.cand)} = ${f4(F.h)}.`, `\\hid{h_t}=(1-\\gatehi{z_t})*h_{t-1}+\\gatehi{z_t}*\\tilde h_t=${f4(F.h)}`, { "h(t)": F.h }, ["h(t)"], { z: true, r: true, rh: true, cand: true, h: true }),
  ];
}

