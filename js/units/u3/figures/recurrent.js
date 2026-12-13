// 3.2.1 and 3.2.2 figures: the RNN cell, the unrolled chain, backpropagation through time. Numbers: js/core through ../calc.js.
import { fmtVec } from "../../../ui/format.js";
import { bpttFacts, rnnFacts } from "../calc.js";
import { f4, plain, thou } from "../kit.js";
import { arc, box, circ, line, scene, sceneFigure, sceneState, seg, txt } from "./scene.js";

const chip = (t, o = {}) => ({ t, ...o });
const words = (ws, o) => ws.map((t) => chip(t, o));

// ---- the chain: cells A(1..n), h flows right, x enters from below, h(k) leaves upward ----
const X0 = 150;
const P = 160;
const W = 100;
const cx = (k) => X0 + (k - 1) * P;

/**
 * Chain items. steps [{ x, a, h }]. o: nums (show values), upTo (cells past it are muted, no values), tags (cell border and sub say the weights are shared),
 * slide (copies 2.. arrive from the left), noOut (no h(k) boxes above), cellSub(k) extra sub line, loss (draw a loss box: { text }).
 */
export function chainItems(steps, o = {}) {
  const n = steps.length;
  const up = o.upTo ?? n;
  const items = [box("h0", 20, 104, 70, 48, `h(0)\n${f4(o.h0 ?? 0)}`, { hue: "hidden" })];
  steps.forEach((st, i) => {
    const k = i + 1;
    const live = k <= up;
    const val = o.nums && live;
    const left = k === 1 ? 90 : cx(k - 1) + W;
    const prevH = k === 1 ? (o.h0 ?? 0) : steps[i - 1].h;
    const sub = o.cellSub?.(k) ?? (o.tags ? "Wₕₕ Wₓₕ b" : null);
    items.push(
      box(`c${k}`, cx(k), 100, W, 60, val ? `a = ${f4(st.a)}\ntanh` : "tanh cell", { hue: o.tags ? "accent" : "hidden", cls: `${o.tags ? "is-on" : ""}${live ? "" : " is-off"}`.trim(), sub, from: o.slide && k > 1 ? [-50, 0] : null }),
      line(`f${k}`, [[left, 130], [cx(k), 130]], { cls: live ? "" : "is-off", lab: { x: (left + cx(k)) / 2, y: 122, text: val && k > 1 ? f4(prevH) : `h(${k - 1})` } }),
      box(`x${k}`, cx(k) + W / 2 - 40, 214, 80, 40, val ? `x(${k})\n${f4(st.x)}` : `x(${k})`, { cls: live ? "" : "is-off" }),
      line(`xi${k}`, [[cx(k) + W / 2, 214], [cx(k) + W / 2, 162]], { cls: live ? "" : "is-off" }),
    );
    if (!o.noOut) {
      items.push(
        box(`hk${k}`, cx(k) + W / 2 - 45, 22, 90, 42, val ? `h(${k})\n${f4(st.h)}` : `h(${k})`, { hue: "hidden", cls: live ? "is-on" : "is-off" }),
        line(`ho${k}`, [[cx(k) + W / 2, 100], [cx(k) + W / 2, 66]], { cls: live ? "" : "is-off" }),
      );
    }
  });
  return items;
}

/** Chain scene. The width fits n cells; o.loss widens it for a loss box. */
export function chainScene(steps, o = {}) {
  const w = cx(steps.length) + W + (o.loss ? 150 : 40);
  const items = chainItems(steps, o);
  if (o.loss) {
    const lx = cx(steps.length) + W + 50;
    items.push(box("loss", lx, 100, 80, 60, o.loss.text, { hue: "grad", cls: o.loss.on ? "is-on" : "is-off" }), line("f-loss", [[cx(steps.length) + W, 130], [lx, 130]], { cls: o.loss.on ? "" : "is-off" }));
  }
  return scene(w, 270, o.name ?? `Unrolled RNN with ${steps.length} copies of one cell.`, items);
}

// ---- 3.2.1 ----

/** One RNN cell with real numbers from step 2 of the worked example, and the loop that feeds h(t) back. */
export function rnnCellScene(F) {
  const st = F.rnn.steps[1];
  const p = F.rnn.p;
  const items = [
    box("hprev", 30, 50, 90, 46, `h(t−1)\n${f4(st.hPrev)}`, { hue: "hidden" }),
    box("x", 30, 210, 90, 46, `x(t)\n${f4(st.x)}`),
    box("wh", 180, 50, 130, 46, `Wₕₕ h(t−1)\n${f4(p.whh * st.hPrev)}`, { hue: "accent" }),
    box("wx", 180, 210, 130, 46, `Wₓₕ x(t)\n${f4(p.wxh * st.x)}`, { hue: "accent" }),
    circ("add", 400, 153, 34, `+ b\n${f4(st.a)}`),
    box("tanh", 480, 129, 80, 48, "tanh"),
    box("h", 600, 129, 80, 48, `h(t)\n${f4(st.h)}`, { hue: "hidden", cls: "is-on" }),
    line("e1", [[120, 73], [180, 73]]),
    line("e2", [[120, 233], [180, 233]]),
    line("e3", seg([310, 73], [400, 153], 0, 34)),
    line("e4", seg([310, 233], [400, 153], 0, 34)),
    line("e5", [[434, 153], [480, 153]]),
    line("e6", [[560, 153], [600, 153]]),
    line("loop", [[640, 129], [640, 24], [75, 24], [75, 50]], { hue: "hidden", lab: { x: 360, y: 16, text: "h(t) is the next step's h(t−1)" } }),
  ];
  return scene(700, 280, `One RNN cell at step 2: h(t−1) ${f4(st.hPrev)} and x(t) ${f4(st.x)} give pre-activation ${f4(st.a)} and h(t) ${f4(st.h)}.`, items);
}

const SENT = ["The", "animal", "that", "I", "saw", "yesterday", "was", "very", "hungry"];

function memoryScene() {
  const bx = (row, y, o) => SENT.map((t, i) => box(`${row}${i}`, 12 + i * 78, y, 70, 36, t, o(i)));
  const mid = (i) => 12 + i * 78 + 35;
  const items = [
    txt("l1", 12, 24, "Feedforward: every word is processed alone", { muted: true }),
    ...bx("a", 36, () => ({ cls: "is-off" })),
    txt("l2", 12, 124, "RNN: h(t) carries the past forward", { muted: true }),
    line("thread", [[47, 154], [mid(8), 154]], { arrow: false, hue: "hidden", sw: 4 }),
    ...bx("b", 136, (i) => ({ hue: "hidden", cls: i === 1 || i === 8 ? "is-on" : "" })),
    arc("far", mid(1), mid(8), 136, 40, { hue: "hidden", cls: "is-dash", lab: { x: (mid(1) + mid(8)) / 2, y: 88, text: "animal reaches hungry through the hidden state" } }),
  ];
  return scene(720, 200, "A feedforward network processes each word alone; an RNN carries the hidden state from animal to hungry.", items);
}

export function rnnStates() {
  const F = rnnFacts();
  const steps = F.rnn.steps;
  const c = F.count;
  const shape = (label, ins, outs, o) => ({ label, chips: [...words(ins, { cls: "is-on" }), chip("to", { cls: "is-off" }), ...words(outs, { cls: o })] });
  const lim = (t, cls) => chip(t, { cls });
  return [
    sceneState(memoryScene(), { note: "The loop carries information about animal forward to hungry." }),
    sceneState(rnnCellScene(F), { note: "x(t) and h(t−1) each meet their own weight matrix, add with the bias, and tanh squashes the sum to h(t)." }),
    sceneState(chainScene(steps, { slide: true, name: "The RNN loop unrolled into three copies of one cell with inputs x1 to x3 and states h1 to h3." }), { note: "The folded loop and this chain are the same network drawn two ways." }),
    sceneState(chainScene(steps, { tags: true, name: "Three copies of the RNN cell. Every copy carries the same weights Wₕₕ, Wₓₕ and b." }), { legend: [{ t: "same weights in every copy", cls: "is-new" }], note: "All copies share the same weights." }),
    sceneState(chainScene(steps, { nums: true }), { note: `With wₕₕ = ${plain(F.rnn.p.whh)}, wₓₕ = ${plain(F.rnn.p.wxh)}, b = ${plain(F.rnn.p.b)}, h₀ = ${plain(F.rnn.h0)}: h = ${fmtVec(steps.map((s) => s.h))}.` }),
    {
      rows: [
        {
          label: `Parameters for nₓ = ${c.nx}, nₕ = ${c.nh}`,
          bars: [
            { id: "whh", label: `Wₕₕ (${c.nh} × ${c.nh})`, value: c.whh, max: c.slide, text: thou(c.whh) },
            { id: "wxh", label: `Wₓₕ (${c.nh} × ${c.nx})`, value: c.wxh, max: c.slide, text: thou(c.wxh) },
            { id: "b", label: `b (${c.nh})`, value: c.b, max: c.slide, text: thou(c.b) },
            { id: "all", label: "total", value: c.slide, max: c.slide, text: thou(c.slide) },
          ],
        },
      ],
      note: `The count does not depend on the sequence length. PyTorch adds a second bias vector and reports ${thou(c.torch)}.`,
    },
    {
      rows: [
        shape("One to many: a caption from an image", ["image"], ["w1", "w2", "w3"], "is-new"),
        shape("Many to one: the sentiment of a sentence", ["w1", "w2", "w3"], ["label"], "is-win"),
        shape("Many to many, synced: a tag per word", ["w1", "w2", "w3"], ["t1", "t2", "t3"], "is-sub"),
        shape("Many to many, different lengths: translation", ["w1", "w2", "w3"], ["v1", "v2", "v3", "v4", "v5"], "is-merged"),
      ],
      note: "The same cell is applied once per input item.",
    },
    {
      legend: [{ t: "strength", cls: "is-win" }, { t: "limit", cls: "is-miss" }],
      rows: [
        { label: "Strengths", chips: ["temporal dependencies", "variable-length input", "language, speech, translation"].map((t) => lim(t, "is-win")) },
        { label: "Limits", chips: ["vanishing and exploding gradients", "steps cannot run in parallel", "short effective memory", "bias toward recent inputs"].map((t) => lim(t, "is-miss")) },
      ],
      note: "The vanishing gradient is the limit the next pages deal with.",
    },
  ];
}

export const rnnFigure = sceneFigure(() => rnnStates());

/** Stepper steps for 3.2.1: three steps of the scalar RNN, then the memory fading with no new input. */
export function rnnSteps() {
  const F = rnnFacts();
  const { rnn, memory } = F;
  const p = rnn.p;
  const mk = (k) => {
    const st = rnn.steps[k - 1];
    const prev = k === 1 ? rnn.h0 : rnn.steps[k - 2].h;
    return {
      label: `t = ${k}`,
      caption: `a = ${plain(p.whh)}×${f4(prev)} + ${plain(p.wxh)}×${f4(st.x)} + ${plain(p.b)} = ${f4(st.a)}; h${"₁₂₃"[k - 1]} = tanh(${f4(st.a)}) = ${f4(st.h)}.`,
      latex: `h_{${k}}=\\tanh(${plain(p.whh)}\\cdot${f4(prev)}+${plain(p.wxh)}\\cdot${f4(st.x)}+${plain(p.b)})=${f4(st.h)}`,
      values: { [`a(${k})`]: st.a, [`h(${k})`]: st.h },
      highlight: [`h(${k})`],
      scene: chainScene(rnn.steps, { nums: true, upTo: k, name: `RNN after step ${k}: h(${k}) = ${f4(st.h)}.` }),
    };
  };
  const m = memory.steps;
  return [
    mk(1),
    mk(2),
    mk(3),
    {
      label: "Memory with no new input",
      caption: `With wₕₕ = ${plain(memory.p.whh)}, wₓₕ = ${plain(memory.p.wxh)} and the inputs ${fmtVec(memory.xs, 0)}, the state keeps shrinking: ${m.map((s) => f4(s.h)).join(", ")}. The memory of x₁ fades step by step.`,
      values: Object.fromEntries(m.map((s) => [`h(${s.t})`, s.h])),
      highlight: [`h(${m.length})`],
      scene: chainScene(m, { nums: true, name: `RNN fed 1, 0, 0: states ${m.map((s) => f4(s.h)).join(", ")}.` }),
    },
  ];
}

// ---- 3.2.2 backpropagation through time ----

const SUB = ["₀", "₁", "₂", "₃", "₄"];

/**
 * Forward chain, loss and the backward gradient. B = bpttFacts().main. o: arcs (how many backward arcs are drawn: loss to h(n), then each step back),
 * labels (print the gradient on each arc), delta (cells show their delta once reached), terms (cells show delta times the previous state), noOut.
 */
export function bpttScene(B, o = {}) {
  const n = B.steps.length;
  const items = chainItems(B.steps, { nums: true, h0: B.h0, noOut: o.noOut, cellSub: (k) => (o.terms ? `δh = ${f4(B.terms[k - 1])}` : o.delta && o.arcs >= n - k + 2 ? `δ${SUB[k]} = ${f4(B.da[k])}` : null) });
  const lx = cx(n) + W + 50;
  items.push(box("loss", lx, 100, 80, 60, `L = ${f4(B.loss)}`, { hue: "grad", cls: "is-on" }), line("f-loss", [[cx(n) + W, 130], [lx, 130]], { lab: { x: (cx(n) + W + lx) / 2, y: 122, text: f4(B.steps[n - 1].h) } }));
  const top = Math.abs(B.dh[n]) || 1;
  for (let a = 0; a <= n && a < (o.arcs ?? 0); a++) {
    const [from, to] = a === 0 ? [lx + 20, cx(n) + 80] : [cx(n - a + 1) + 20, a === n ? 55 : cx(n - a) + 80];
    const g = B.dh[n - a];
    items.push(arc(`g${a}`, from, to, 160, -30, { hue: "grad", cls: "is-dash", sw: 1.5 + 4 * Math.min(1, Math.abs(g) / top), lab: o.labels ? { x: (from + to) / 2, y: 204, text: `∂L/∂h${SUB[n - a]} = ${f4(g)}` } : undefined }));
  }
  const w = lx + 80 + 40;
  return scene(w, 270, o.name ?? `Unrolled RNN with a loss L = ${f4(B.loss)} and ${o.arcs ?? 0} backward gradient arrows.`, items);
}

/** Backward factor chain: positions 0..n, one arc per step back labelled with its factor, thickness by the gradient left. factors[k-1] is the factor of step k. */
export function factorScene(factors, { start = 1, name, hLabel = (k) => `h(${k})`, tail = false } = {}) {
  const n = factors.length;
  const g = Array(n + 1);
  g[n] = start;
  for (let k = n; k >= 1; k--) g[k - 1] = g[k] * factors[k - 1];
  const pitch = 130;
  const x = (k) => 20 + k * pitch;
  const items = [];
  for (let k = 0; k <= n; k++) items.push(box(`p${k}`, x(k), 96, 90, 56, hLabel(k), { hue: "hidden", sub: `gradient ${f4(g[k])}`, cls: k === n ? "is-on" : "" }));
  for (let k = n; k >= 1; k--) {
    const [a, b] = [x(k) + 25, x(k - 1) + 65];
    items.push(arc(`a${k}`, a, b, 152, -30, { hue: "grad", cls: "is-dash", sw: 1.5 + 5 * Math.min(1, Math.abs(g[k - 1]) / (Math.abs(start) || 1)), lab: { x: (a + b) / 2, y: 200, text: `× ${f4(factors[k - 1])}` } }));
  }
  if (tail) items.push(txt("tail", 20, 24, `Product of the ${n} factors: ${f4(factors.reduce((p, f) => p * f, 1))}`, { hue: "grad" }));
  return scene(x(n) + 120, 230, name ?? `Gradient passed back ${n} steps: ${f4(g[n])} at the end, ${f4(g[0])} at the start.`, items);
}

function oneStepScene(B) {
  const n = B.steps.length;
  const st = B.steps[n - 1];
  const p = B.p;
  const items = [
    box("dh", 20, 70, 120, 56, `∂L/∂h${SUB[n]}\n${f4(B.dh[n])}`, { hue: "grad" }),
    box("slope", 190, 70, 130, 56, `× (1 − h²)\n${f4(st.slope)}`, { hue: "accent" }),
    box("delta", 370, 70, 110, 56, `δ${SUB[n]}\n${f4(B.da[n])}`, { hue: "grad", cls: "is-on" }),
    box("whh", 530, 70, 120, 56, `× Wₕₕ\n${plain(p.whh)}`, { hue: "accent" }),
    box("dprev", 700, 70, 130, 56, `∂L/∂h${SUB[n - 1]}\n${f4(B.dh[n - 1])}`, { hue: "grad" }),
    line("a1", [[140, 98], [190, 98]]),
    line("a2", [[320, 98], [370, 98]]),
    line("a3", [[480, 98], [530, 98]]),
    line("a4", [[650, 98], [700, 98]]),
    box("hprev", 340, 190, 170, 50, `h${SUB[n - 1]} = ${f4(st.hPrev)}`, { hue: "hidden" }),
    box("term", 560, 190, 270, 50, `δ${SUB[n]} h${SUB[n - 1]} = ${f4(B.terms[n - 1])}, added to ∂L/∂Wₕₕ`, { hue: "grad" }),
    line("a5", [[425, 126], [425, 190]], { cls: "is-dash" }),
    line("a6", [[510, 215], [560, 215]]),
    txt("cap", 20, 40, "Going back one step: the gradient is scaled twice", { muted: true }),
  ];
  return scene(860, 270, `One step back from h${SUB[n]}: gradient ${f4(B.dh[n])} times slope ${f4(st.slope)} gives delta ${f4(B.da[n])}; times wₕₕ ${plain(p.whh)} gives ${f4(B.dh[n - 1])}.`, items);
}

function truncatedScene(T) {
  const n = T.steps;
  const w = 44;
  const pitch = 54;
  const gapX = 18;
  const items = [txt("l1", 12, 24, "Full BPTT: one backward path through every step", { muted: true })];
  for (let i = 0; i < n; i++) items.push(box(`f${i}`, 12 + i * pitch, 40, w, 34, `${i + 1}`, { hue: "hidden" }));
  items.push(arc("full", 12 + (n - 1) * pitch + w / 2, 12 + w / 2, 74, -34, { hue: "grad", cls: "is-dash" }), txt("l2", 12, 150, `Truncated BPTT: ${T.segments} segments of ${T.segment}`, { muted: true }));
  for (let i = 0; i < n; i++) {
    const g = Math.floor(i / T.segment);
    items.push(box(`t${i}`, 12 + i * pitch + g * gapX, 166, w, 34, `${i + 1}`, { hue: "hidden" }));
  }
  for (let g = 0; g < T.segments; g++) {
    const a = 12 + g * (T.segment * pitch + gapX);
    const z = a + (T.segment - 1) * pitch + w / 2;
    items.push(arc(`seg${g}`, z, a + w / 2, 200, -34, { hue: "grad", cls: "is-dash" }));
  }
  return scene(12 + n * pitch + (T.segments - 1) * gapX + 12, 270, `${n} steps: full BPTT sends the gradient back through all of them; truncated BPTT cuts it into ${T.segments} segments of ${T.segment}.`, items);
}

export function bpttStates() {
  const Fb = bpttFacts();
  const B = Fb.main;
  const n = B.steps.length;
  const t = B.terms;
  const sum = B.gW;
  const maxTerm = Math.max(...t.map(Math.abs), 1e-9);
  const termBars = (labels) => labels.map(([id, label], i) => ({ id, label, value: Math.abs(t[n - 1 - i]), max: maxTerm, text: f4(t[n - 1 - i]), fmt: (v) => (t[n - 1 - i] < 0 ? "-" : "") + f4(v) }));
  const wGroup = chainItems(B.steps, { tags: true, noOut: true, h0: B.h0 });
  const wItems = [...wGroup, box("W", 330, 14, 100, 40, "Wₕₕ", { hue: "accent", cls: "is-on" })];
  for (let k = 1; k <= n; k++) wItems.push(line(`wl${k}`, seg([380, 54], [cx(k) + W / 2, 100], 0, 0), { hue: "accent", lab: { x: (380 + cx(k) + W / 2) / 2 + (k === 1 ? -14 : k === n ? 14 : 0), y: 78 + (k === 2 ? -8 : 0), text: `t = ${k}` } }));
  const lx = cx(n) + W + 50;
  wItems.push(box("loss", lx, 100, 80, 60, `L = ${f4(B.loss)}`, { hue: "grad" }), line("f-loss", [[cx(n) + W, 130], [lx, 130]]));
  return [
    sceneState(bpttScene(B, { arcs: n + 1, noOut: false }), { note: "Run the forward pass to the loss, then send gradients back along the same arrows." }),
    sceneState(scene(lx + 120, 270, "One weight Wₕₕ is used in every copy and reaches the loss through every hidden state.", wItems), { legend: [{ t: "the shared weight", cls: "is-new" }], note: "The gradient of W adds up the effect from each time step." }),
    {
      rows: [
        { label: "Effect of Wₕₕ through each time step", bars: termBars([["t3", "time 3, direct"], ["t2", "time 2, through h₃"], ["t1", "time 1, through h₂ and h₃"]]) },
        { chips: [chip(f4(sum), { sub: "their sum, ∂L/∂Wₕₕ", cls: "is-win" })] },
      ],
      note: "Each older term has one more factor in its chain. The three terms add to the full gradient.",
    },
    sceneState(oneStepScene(B), { note: "Going back one step costs the tanh slope and then Wₕₕ. The weight gradient collects δ times the state it acted on." }),
    sceneState(bpttScene(B, { arcs: n + 1, labels: true, delta: true }), { note: `The gradient shrinks from ${f4(B.dh[n])} to ${f4(B.dh[0])} as it travels back.` }),
    {
      rows: [
        { label: "Terms δk × h(k−1)", bars: termBars([["u3", "k = 3"], ["u2", "k = 2"], ["u1", "k = 1"]]) },
        { label: "Update with η = " + plain(B.eta), chips: [chip(`Wₕₕ ${plain(B.p.whh)}`, { sub: "before", cls: "is-on" }), chip(`${f4(B.next.whh)}`, { sub: "after W ← W − η ∂L/∂W", cls: "is-win" })] },
        { label: "Loss", bars: [{ id: "l0", label: "before", value: B.loss, max: B.loss, text: f4(B.loss), fmt: f4 }, { id: "l1", label: "after one update", value: B.lossAfter, max: B.loss, text: f4(B.lossAfter), fmt: f4 }] },
      ],
      note: `The sum is ∂L/∂Wₕₕ = ${f4(sum)}. A negative gradient raises the weight, and the loss goes down.`,
    },
    sceneState(truncatedScene(Fb.truncated), { note: "The hidden state still carries across segments. Only the backward flow of gradient stops at a boundary." }),
    sceneState(factorScene(B.factors, { start: B.dh[n], tail: true, hLabel: (k) => `h${SUB[k]}` }), { note: `Each step back multiplies by wₕₕ(1 − h²): ${B.factors.map(f4).join(", ")}.` }),
  ];
}

export const bpttFigure = sceneFigure(() => bpttStates());

/** Stepper steps for 3.2.2: the forward pass, each step back, the weight gradient and the update. */
export function bpttSteps() {
  const B = bpttFacts().main;
  const n = B.steps.length;
  const mk = (label, caption, o, values, highlight, latex) => ({ label, caption, latex, values, highlight, scene: bpttScene(B, o) });
  const back = (a) => {
    const k = n - a + 1; // step whose delta is reached with a arcs drawn
    const sl = B.steps[k - 1].slope;
    return mk(
      `Step ${k} back`,
      `δ${SUB[k]} = ∂L/∂h${SUB[k]} × (1 − h${SUB[k]}²) = ${f4(B.dh[k])} × ${f4(sl)} = ${f4(B.da[k])}. Then ∂L/∂h${SUB[k - 1]} = wₕₕ δ${SUB[k]} = ${f4(B.dh[k - 1])}.`,
      { arcs: a + 1, labels: true, delta: true },
      { [`δ${SUB[k]}`]: B.da[k], [`∂L/∂h${SUB[k - 1]}`]: B.dh[k - 1] },
      [`δ${SUB[k]}`],
      `\\delta_{${k}}=${f4(B.dh[k])}\\cdot${f4(sl)}=${f4(B.da[k])},\\qquad \\dfrac{\\partial L}{\\partial h_{${k - 1}}}=w_{hh}\\delta_{${k}}=${f4(B.dh[k - 1])}`,
    );
  };
  return [
    mk("Forward pass and loss", `With x = ${fmtVec(B.xs, 1)}, target y = ${plain(B.y)} and h₀ = ${plain(B.h0)}: h = ${fmtVec(B.steps.map((s) => s.h))}, so L = ½(h₃ − y)² = ${f4(B.loss)}.`, { arcs: 0 }, { h: B.steps.map((s) => s.h), L: B.loss }, ["L"], `L=\\tfrac12(h_3-y)^2=${f4(B.loss)}`),
    mk("The loss gradient", `∂L/∂h₃ = h₃ − y = ${f4(B.steps[n - 1].h)} − ${plain(B.y)} = ${f4(B.dh[n])}.`, { arcs: 1, labels: true }, { "∂L/∂h₃": B.dh[n] }, ["∂L/∂h₃"], `\\dfrac{\\partial L}{\\partial h_3}=h_3-y=${f4(B.dh[n])}`),
    back(1),
    back(2),
    back(3),
    mk("Weight gradient", `Each step adds δk × h(k−1): ${B.terms.map(f4).join(", ")}. The sum is ∂L/∂Wₕₕ = ${f4(B.gW)}.`, { arcs: n + 1, labels: true, delta: true, terms: true }, { terms: B.terms, "∂L/∂W_hh": B.gW }, ["∂L/∂W_hh"], `\\dfrac{\\partial L}{\\partial W_{hh}}=\\sum_k\\delta_k h_{k-1}=${f4(B.gW)}`),
    mk("Update", `Wₕₕ ← ${plain(B.p.whh)} − ${plain(B.eta)} × (${f4(B.gW)}) = ${f4(B.next.whh)}. The loss falls from ${f4(B.loss)} to ${f4(B.lossAfter)} after the update.`, { arcs: n + 1, labels: true, delta: true }, { "Wₕₕ new": B.next.whh, "loss after": B.lossAfter }, ["Wₕₕ new"], `W_{hh}\\leftarrow W_{hh}-\\eta\\,\\dfrac{\\partial L}{\\partial W_{hh}}=${f4(B.next.whh)}`),
  ];
}

