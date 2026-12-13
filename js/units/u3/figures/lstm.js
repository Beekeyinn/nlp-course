// 3.3.2 figures: the LSTM cell, the centrepiece. Valves fill on the red-to-green scale as each sigmoid computes, the belt carries C(t) along the top
// (forget multiply, then input add), h(t) leaves through the output valve. Every number: js/core lstmScalarRun through ../calc.js.
import { lstmScalarRun } from "../../../core/lstm.js";
import { SEQ_IN } from "../../../modules/lstm/params.js";
import { fmt } from "../../../ui/format.js";
import { lstmFacts } from "../calc.js";
import { f4, plain, thou } from "../kit.js";
import { box, circ, gate, line, scale, scene, sceneFigure, sceneState, txt } from "./scene.js";

const BELT = 60; // belt centre line
const SUB = ["₀", "₁", "₂", "₃", "₄"];

/**
 * One scalar LSTM step r (lstmScalarRun entry) as a cell. fl says how far the computation has got and is cumulative:
 * f, i, o (valve computed), keep (f * C), lost (erased part), cand, write (i * cand), c (new belt), tanh, h; hl = the valve to ring.
 */
export function cellScene(r, fl = {}) {
  const on = (k) => (fl.hl === k ? "is-on" : "");
  const items = [
    txt("cap-belt", 14, 24, "Cell state C: the conveyor belt (long-term memory)", { hue: "cell" }),
    box("belt", 10, 40, 730, 40, "", { r: 20, hue: "cell", cls: "u3-belt" }),
    line("belt-out", [[738, BELT], [768, BELT]], { hue: "cell", sw: 6 }),
    box("pipe-i", 462, 82, 16, 246, "", { cls: "u3-pipe" }),
    box("pipe-o", 682, 82, 16, 250, "", { cls: "u3-pipe" }),
    box("c-prev", 22, 46, 150, 28, `C(t−1) = ${f4(r.cPrev)}`, { hue: "cell" }),
    gate("g-f", 235, BELT, fl.f ? r.f : undefined, { axis: "h", cls: on("f") }),
    txt("l-f", 235, 112, fl.f ? `forget f = ${f4(r.f)}` : "forget gate", { anchor: "middle" }),
    txt("l-f2", 235, 128, fl.f ? `σ(${f4(r.pre.f)})` : "σ of [h, x]", { anchor: "middle", muted: true }),
    circ("plus", 470, BELT, 15, "+"),
    gate("g-i", 470, 200, fl.i ? r.i : undefined, { axis: "v", cls: on("i") }),
    txt("l-i", 444, 196, fl.i ? `input i = ${f4(r.i)}` : "input gate", { anchor: "end" }),
    txt("l-i2", 444, 212, fl.i ? `σ(${f4(r.pre.i)})` : "σ of [h, x]", { anchor: "end", muted: true }),
    gate("g-o", 690, 220, fl.o ? r.o : undefined, { axis: "v", cls: on("o") }),
    txt("l-o", 662, 216, fl.o ? `output o = ${f4(r.o)}` : "output gate", { anchor: "end" }),
    txt("l-o2", 662, 232, fl.o ? `σ(${f4(r.pre.o)})` : "σ of [h, x]", { anchor: "end", muted: true }),
    txt("l-in", 10, 252, `inputs [h(t−1), x(t)] = [${f4(r.hPrev)}, ${f4(r.x)}]`, { cls: fl.inputs ? "is-on" : "" }),
    txt("l-in2", 10, 269, "they feed all four layers", { muted: true }),
    scale("scale", 10, 330, 170),
  ];
  if (fl.keep) items.push(box("c-keep", 290, 46, 160, 28, `f * C(t−1) = ${f4(r.fc)}`, { hue: "cell", from: [-70, 0] }));
  if (fl.lost) items.push(box("c-lost", 252, 140, 150, 26, `erased ${f4(r.cPrev - r.fc)}`, { hue: "miss", cls: "is-dash", from: [0, -50] }));
  if (fl.cand) items.push(box("c-cand", 400, 312, 140, 34, `C̃ = ${f4(r.cand)}`, { hue: "cell", cls: on("cand") }), txt("l-cand", 392, 334, `tanh(${f4(r.pre.C)}), the candidate`, { anchor: "end", muted: true }));
  if (fl.write) items.push(box("c-write", 486, 118, 140, 28, `i * C̃ = ${f4(r.ic)}`, { hue: "cell", from: [0, 80] }));
  if (fl.c) items.push(box("c-new", 545, 46, 150, 28, `C(t) = ${f4(r.c)}`, { hue: "cell", cls: "is-on", from: [-90, 0] }));
  if (fl.tanh) items.push(box("c-tanh", 632, 100, 126, 28, `tanh C = ${f4(r.tanhC)}`, { hue: "cell", cls: "is-dash", from: [0, -20] }));
  if (fl.h) items.push(box("c-h", 625, 316, 134, 30, `h(t) = ${f4(r.h)}`, { hue: "hidden", cls: "is-on", from: [0, -60] }), txt("l-h", 760, 372, "Hidden state h: short-term output", { anchor: "end", hue: "hidden" }));
  const got = [fl.f && `forget ${f4(r.f)}`, fl.i && `input ${f4(r.i)}`, fl.cand && `candidate ${f4(r.cand)}`, fl.o && `output ${f4(r.o)}`].filter(Boolean);
  const name = `LSTM cell. ${got.length ? `${got.join(", ")}. ` : "Gates not computed yet. "}${fl.c ? `The belt carries C from ${f4(r.cPrev)} to ${f4(r.c)}. ` : `The belt carries C(t−1) = ${f4(r.cPrev)}. `}${fl.h ? `The hidden state is ${f4(r.h)}.` : ""}`;
  return scene(780, 390, name, items);
}

const ALL = { f: true, i: true, o: true, keep: true, lost: true, cand: true, write: true, c: true, tanh: true, h: true };

/** The cell unrolled over run (several steps): C(t) rides the gold belt on top, h(t) the slate line below; each cell shows its three gates. */
export function unrolledScene(run, o = {}) {
  const n = run.length;
  const x = (t) => 40 + (t - 1) * 190;
  const end = x(n) + 170;
  const items = [
    txt("cap-c", 14, 24, "C(t): long-term memory, carried on the belt", { hue: "cell" }),
    line("cbelt", [[14, 56], [end, 56]], { hue: "cell", sw: 10 }),
    txt("cap-h", 14, 318, "h(t): short-term state, rebuilt at every step", { hue: "hidden" }),
    line("hline", [[14, 296], [end, 296]], { hue: "hidden", sw: 4 }),
  ];
  run.forEach((r, i) => {
    const t = i + 1;
    items.push(
      box(`cell${t}`, x(t), 90, 160, 130, "", { cls: o.now === t ? "is-on" : "" }),
      txt(`tt${t}`, x(t) + 80, 110, `t = ${t}`, { anchor: "middle" }),
      gate(`gf${t}`, x(t) + 30, 150, r.f, { axis: "h" }),
      gate(`gi${t}`, x(t) + 80, 150, r.i, { axis: "h" }),
      gate(`go${t}`, x(t) + 130, 150, r.o, { axis: "h" }),
      txt(`vf${t}`, x(t) + 30, 190, `f ${fmt(r.f, 2)}`, { anchor: "middle", muted: true }),
      txt(`vi${t}`, x(t) + 80, 190, `i ${fmt(r.i, 2)}`, { anchor: "middle", muted: true }),
      txt(`vo${t}`, x(t) + 130, 190, `o ${fmt(r.o, 2)}`, { anchor: "middle", muted: true }),
      box(`cc${t}`, x(t) + 15, 40, 130, 28, `C(${t}) = ${f4(r.c)}`, { hue: "cell", cls: "is-on" }),
      box(`hh${t}`, x(t) + 15, 264, 130, 28, `h(${t}) = ${f4(r.h)}`, { hue: "hidden", cls: "is-on" }),
      txt(`xx${t}`, x(t) + 80, 244, `x(${t}) = ${f4(r.x)}`, { anchor: "middle", muted: true }),
    );
  });
  return scene(end + 20, 340, o.name ?? `The cell unrolled over ${n} steps with the same weights. Cell states ${run.map((r) => f4(r.c)).join(", ")}; hidden states ${run.map((r) => f4(r.h)).join(", ")}.`, items);
}

/** Two backward paths from step n to step 0: the belt (factor f) and an RNN (factor g). Arrow thickness = gradient left. */
function pathsScene(P) {
  const n = P.longSteps;
  const x = (k) => 24 + k * 68;
  const rows = [
    [90, P.longF, P.curveL, "Belt of forget gates", "cell"],
    [220, P.rnnF, P.curveR, "Plain RNN", "grad"],
  ];
  const items = [];
  rows.forEach(([y, f, curve, name, hue], r) => {
    items.push(txt(`t${r}`, 14, y - 40, `${name}: factor ${plain(f)} per step`, { hue }));
    for (let k = 0; k <= n; k++) items.push(box(`b${r}-${k}`, x(k), y - 18, 40, 36, `${k}`, { hue, cls: k === 0 ? "is-on" : "" }));
    for (let k = n; k >= 1; k--) {
      const left = curve[n - k + 1]; // gradient after crossing from step k to k-1
      items.push(line(`a${r}-${k}`, [[x(k), y], [x(k - 1) + 40, y]], { hue, sw: 1.5 + 6 * left, lab: k === n ? { x: (x(k) + x(k - 1) + 40) / 2, y: y - 22, text: `× ${plain(f)}` } : undefined }));
    }
    items.push(txt(`e${r}`, x(0), y + 42, `gradient left at step 0: ${f4(curve[n])}`, { anchor: "start" }));
  });
  return scene(x(n) + 70, 300, `Backward from step ${n} to step 0: the belt path with factor ${plain(P.longF)} leaves ${f4(P.longLstm)}; a plain RNN with factor ${plain(P.rnnF)} leaves ${f4(P.longRnn)}.`, items);
}

function blocksScene(L) {
  const c = L.count;
  const shape = `[${c.nh}, ${c.nh + c.nx}]`;
  const gates = [["f", "gate-hi"], ["i", "gate-hi"], ["C", "cell"], ["o", "gate-hi"]];
  const items = [txt("t1", 20, 28, "One RNN block", { muted: true }), box("rnn", 20, 40, 130, 64, `W\n${shape}`, { hue: "hidden" }), txt("t2", 200, 28, "Four LSTM blocks, one per gate and the candidate", { muted: true })];
  gates.forEach(([g, hue], k) => items.push(box(`b${g}`, 200 + k * 140, 40, 130, 64, `W${g}\n${shape}`, { hue })));
  items.push(txt("n1", 20, 150, `${thou(c.rnn)} numbers`, { anchor: "start" }), txt("n2", 200, 150, `${thou(c.lstm)} = 4 × ${thou(c.block)} numbers`, { anchor: "start" }));
  items.push(txt("n3", 200, 176, `With two bias vectors, as PyTorch counts: ${thou(c.lstm2)}`, { anchor: "start", muted: true }));
  return scene(780, 200, `Parameter blocks: one RNN block of shape ${shape} against four LSTM blocks of the same shape. RNN ${thou(c.rnn)}, LSTM ${thou(c.lstm)}.`, items);
}

/** Four-step run on the exam weights (the old lab's input sequence). */
const seq4 = (p) => lstmScalarRun(p, SEQ_IN.xs, SEQ_IN.h0, SEQ_IN.c0);

export function lstmStates() {
  const L = lstmFacts();
  const r = L.one;
  const P = L.path;
  const hasF = { f: true, keep: true, lost: true };
  return [
    sceneState(cellScene(r, {}), { note: "The cell: a belt across the top and three valves on it. No gate has been computed yet." }),
    sceneState(cellScene(r, { ...hasF, hl: "f" }), { note: `The forget valve scales the old memory ${f4(r.cPrev)} by f = ${f4(r.f)}. The part that is not kept falls away.` }),
    sceneState(cellScene(r, { ...hasF, i: true, cand: true, write: true, hl: "i" }), { note: `The tanh layer proposes C̃ = ${f4(r.cand)}; the input valve lets i = ${f4(r.i)} of it through.` }),
    sceneState(cellScene(r, { ...hasF, i: true, cand: true, write: true, c: true }), { note: `The kept part ${f4(r.fc)} and the written part ${f4(r.ic)} meet at the plus: C(t) = ${f4(r.c)}.` }),
    sceneState(cellScene(r, { ...ALL, hl: "o" }), { note: `tanh squashes C(t) to ${f4(r.tanhC)}; the output valve lets o = ${f4(r.o)} of it out as h(t) = ${f4(r.h)}.` }),
    sceneState(unrolledScene(seq4(L.p)), { note: "C(t) passes along the belt from cell to cell; h(t) is rebuilt from it through the output gate at every step." }),
    sceneState(pathsScene(P), { note: `Along the belt the factor is f. With f = ${plain(P.longF)}, ${P.longSteps} steps leave ${f4(P.longLstm)}; a plain RNN at ${plain(P.rnnF)} per step leaves ${f4(P.longRnn)}.` }),
    sceneState(blocksScene(L), { note: `${thou(L.count.lstm)} numbers, four times the RNN's ${thou(L.count.rnn)}.` }),
  ];
}

export const lstmFigure = sceneFigure(() => lstmStates());

// ---- Step part: one step by hand, then two steps with shared weights ----

const wpre = (wh, wx, b, r) => `${plain(wh)}×${plain(r.hPrev)} + ${plain(wx)}×${plain(r.x)}${b ? ` + ${plain(b)}` : ""}`;

export function lstmSteps() {
  const L = lstmFacts();
  const p = L.p;
  const r = L.one;
  const [a, b] = L.two;
  const mk = (label, caption, sc, values, highlight, latex) => ({ label, caption, latex, values, highlight, scene: sc });
  const gateTex = (r2) => `\\begin{aligned}\\gatehi{f}&=\\sigma(${f4(r2.pre.f)})=${f4(r2.f)}\\\\\\gatehi{i}&=\\sigma(${f4(r2.pre.i)})=${f4(r2.i)}\\\\\\tilde{C}&=\\tanh(${f4(r2.pre.C)})=${f4(r2.cand)}\\\\\\gatehi{o}&=\\sigma(${f4(r2.pre.o)})=${f4(r2.o)}\\end{aligned}`;
  const cellTex = (r2) => `\\cell{C_t}=\\gatehi{f}*\\cell{C_{t-1}}+\\gatehi{i}*\\tilde{C}=${f4(r2.f)}\\cdot${f4(r2.cPrev)}+${f4(r2.i)}\\cdot${f4(r2.cand)}=${f4(r2.c)}`;
  const gates = (r2) => `f = σ(${wpre(p.fh, p.fx, p.fb, r2)}) = σ(${f4(r2.pre.f)}) = ${f4(r2.f)}; i = σ(${f4(r2.pre.i)}) = ${f4(r2.i)}; C̃ = tanh(${f4(r2.pre.C)}) = ${f4(r2.cand)}; o = σ(${f4(r2.pre.o)}) = ${f4(r2.o)}.`;
  const upd = (r2) => `f * C(t−1) = ${f4(r2.f)} × ${f4(r2.cPrev)} = ${f4(r2.fc)}; i * C̃ = ${f4(r2.i)} × ${f4(r2.cand)} = ${f4(r2.ic)}; C(t) = ${f4(r2.fc)} + ${f4(r2.ic)} = ${f4(r2.c)}.`;
  const GATES = { f: true, i: true, o: true, cand: true };
  const NEXT = { ...GATES, keep: true, lost: true, write: true, c: true };
  return [
    mk("Stack the inputs", `[h(t−1), x(t)] = [${f4(r.hPrev)}, ${f4(r.x)}], hidden part first. C(t−1) = ${f4(r.cPrev)}.`, cellScene(r, { inputs: true }), { "[h, x]": r.z, "C(t−1)": r.cPrev }, ["[h, x]"], `[h_{t-1},x_t]=[${f4(r.hPrev)},\\,${f4(r.x)}]`),
    mk("Forget, input, candidate, output", gates(r), cellScene(r, GATES), { "f": r.f, "i": r.i, "C̃": r.cand, "o": r.o }, ["f", "i", "C̃", "o"], gateTex(r)),
    mk("Cell update", upd(r), cellScene(r, NEXT), { "f * C(t−1)": r.fc, "i * C̃": r.ic, "C(t)": r.c }, ["C(t)"], cellTex(r)),
    mk("Hidden state", `tanh(${f4(r.c)}) = ${f4(r.tanhC)}; h(t) = ${f4(r.o)} × ${f4(r.tanhC)} = ${f4(r.h)}.`, cellScene(r, { ...NEXT, ...GATES, tanh: true, h: true, hl: "o" }), { "tanh C(t)": r.tanhC, "h(t)": r.h }, ["h(t)"], `\\hid{h_t}=\\gatehi{o}*\\tanh(\\cell{C_t})=${f4(r.o)}\\cdot${f4(r.tanhC)}=${f4(r.h)}`),
    mk("t = 1 from h₀ = 0, C₀ = 0", `${gates(a)} C₁ = ${f4(a.fc)} + ${f4(a.ic)} = ${f4(a.c)}; h₁ = ${f4(a.o)} × tanh(${f4(a.c)}) = ${f4(a.h)}.`, cellScene(a, ALL), { f: a.f, i: a.i, "C̃": a.cand, o: a.o, "C(1)": a.c, "h(1)": a.h }, ["C(1)", "h(1)"], cellTex(a)),
    mk("t = 2 with x₂ = " + plain(b.x), `[h₁, x₂] = [${f4(b.hPrev)}, ${plain(b.x)}]; ${gates(b)} C₂ = ${f4(b.fc)} + (${f4(b.ic)}) = ${f4(b.c)}; h₂ = ${f4(b.o)} × tanh(${f4(b.c)}) = ${f4(b.h)}.`, cellScene(b, ALL), { f: b.f, i: b.i, "C̃": b.cand, o: b.o, "C(2)": b.c, "h(2)": b.h }, ["C(2)", "h(2)"], cellTex(b)),
    mk("Same weights", `Both steps used the same twelve numbers. A negative input closed the forget gate from ${f4(a.f)} to ${f4(b.f)} and the candidate turned negative (${f4(b.cand)}).`, unrolledScene(L.two, { now: 2, name: `Two steps with the same weights: forget gate ${f4(a.f)} then ${f4(b.f)}, cell states ${f4(a.c)} then ${f4(b.c)}.` }), { "f(1)": a.f, "f(2)": b.f, "C̃(2)": b.cand }, ["f(2)", "C̃(2)"]),
  ];
}

export { SUB };
