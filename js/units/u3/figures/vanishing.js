// 3.3.1 figures: why the gradient of a recurrent network vanishes. Curves and products from js/core (cumProd, tanhPrime) through ../calc.js.
import { sigmoid, tanhPrime } from "../../../core/lstm.js";
import { fmt } from "../../../ui/format.js";
import { vanishFacts } from "../calc.js";
import { f4, plain } from "../kit.js";
import { arc, box, plotRow, scene, sceneFigure, sceneState, txt } from "./scene.js";
import { factorScene } from "./recurrent.js";

const chip = (t, o = {}) => ({ t, ...o });
const CLIP = 5; // toy clipping threshold drawn in beat 4 (an input of the picture, not a result)
const XS = Array.from({ length: 33 }, (_, i) => -4 + i * 0.25);
const GAP = { short: 5 - 1, long: 9 - 4 }; // words from clue to blank in the two drawn sentences
const SUB = ["₀", "₁", "₂", "₃", "₄", "₅"];

const pts = (ys) => ys.map((y, k) => [k, y]);

function dependencyScene() {
  const a = ["The", "clouds", "are", "in", "the", "___"];
  const b = ["I", "grew", "up", "in", "France", "and", "I", "speak", "fluent", "___"];
  const x = (i) => 14 + i * 78;
  const mid = (i) => x(i) + 35;
  const items = [
    ...a.map((t, i) => box(`a${i}`, x(i), 70, 70, 36, t, { cls: i === 5 ? "is-on" : "" })),
    arc("short", mid(1), mid(5), 70, 34, { hue: "win", lab: { x: (mid(1) + mid(5)) / 2, y: 28, text: `clue ${GAP.short} words back` } }),
    ...b.map((t, i) => box(`b${i}`, x(i), 190, 70, 36, t, { cls: i === 9 ? "is-on" : "" })),
    arc("long", mid(4), mid(9), 190, 44, { hue: "miss", cls: "is-dash", lab: { x: (mid(4) + mid(9)) / 2, y: 140, text: `clue ${GAP.long} words back` } }),
  ];
  return scene(800, 250, "Two sentences. In the short one the clue clouds is close to the blank. In the long one the clue France is far from the blank.", items);
}

/** Boxes of hidden values; slopes and factors appear as the sub line. */
function hsScene(V, { slopes, factors } = {}) {
  const items = V.hs.map((hv, i) => box(`h${i}`, 30 + i * 140, 90, 110, 70, `h(${i + 1})\n${f4(hv)}`, { hue: "hidden", sub: factors ? `factor ${f4(factors[i])}` : slopes ? `slope ${f4(slopes[i])}` : null, cls: factors || slopes ? "is-on" : "" }));
  items.push(txt("w", 30, 50, `wₕₕ = ${plain(V.whh)} at every step`, { muted: true }));
  return scene(30 + V.hs.length * 140 + 10, 200, `Four hidden values ${V.hs.map((v) => f4(v)).join(", ")} with recurrent weight ${plain(V.whh)}.`, items);
}

function influenceBars(V) {
  const ws = ["The", "cat", "that", "I", "saw", "was", "very", "hungry"];
  const n = ws.length;
  return ws.map((w, i) => {
    const v = V.r ** (n - 1 - i);
    return { id: `i${i}`, label: w, value: v, max: 1, text: f4(v), fmt: f4 };
  });
}

export function vanishStates() {
  const V = vanishFacts();
  const K = 20;
  const ks = Array.from({ length: K + 1 }, (_, k) => V.r ** k);
  const ex = Array.from({ length: V.explode.n + 1 }, (_, k) => V.explode.f ** k);
  const sigS = XS.map((x) => [x, sigmoid(x) * (1 - sigmoid(x))]);
  const tanhS = XS.map((x) => [x, tanhPrime(Math.tanh(x))]);
  const g = V.gates;
  return [
    sceneState(dependencyScene(), { legend: [{ t: "clue close to the blank", cls: "is-win" }, { t: "clue far from the blank", cls: "is-miss" }], note: `Words from clue to blank: ${GAP.short} in the first sentence, ${GAP.long} in the second.` }),
    sceneState(factorScene(Array(5).fill(V.r), { start: 1, tail: true, name: `A gradient passed back 5 steps with a factor of ${plain(V.r)} per step falls to ${f4(V.pow[5])}.` }), { note: `Every factor is ${plain(V.r)}; after 5 steps the gradient is ${f4(V.pow[5])}.` }),
    {
      rows: [
        plotRow(
          [
            { name: `${plain(V.r)}^k`, points: pts(ks), colorVar: "--c-grad" },
            { name: `${plain(V.threshold)} line`, points: [[0, V.threshold], [K, V.threshold]], colorVar: "--ink-muted", dash: true },
          ],
          { xLabel: "steps back k", yLabel: "gradient left", title: `${plain(V.r)} per step`, yDomain: [0, 1], marks: [{ x: V.firstBelow, y: V.r ** V.firstBelow, label: `step ${V.firstBelow}: ${f4(V.r ** V.firstBelow)}`, colorVar: "--c-grad" }] },
          "Gradient left after k steps",
        ),
      ],
      note: `After 5 steps ${f4(V.pow[5])}, after 10 steps ${f4(V.pow[10])}, after 20 steps ${f4(V.pow[20])}. It first falls below ${plain(V.threshold)} after ${V.firstBelow} steps.`,
    },
    {
      rows: [
        plotRow(
          [
            { name: `${plain(V.explode.f)}^k`, points: pts(ex), colorVar: "--c-grad" },
            { name: `clipped at ${CLIP}`, points: pts(ex.map((v) => Math.min(v, CLIP))), colorVar: "--p-teal", dash: true },
          ],
          { xLabel: "steps back k", yLabel: "gradient size", title: `${plain(V.explode.f)} per step`, yDomain: [0, Math.ceil(V.explode.value / 10) * 10] },
          "Gradient size after k steps",
        ),
      ],
      note: `With a factor of ${plain(V.explode.f)}, ${V.explode.n} steps give ${f4(V.explode.value)}. The dashed curve is clipped at ${CLIP}.`,
    },
    {
      rows: [
        plotRow(
          [
            { name: "tanh slope", points: tanhS, colorVar: "--p-amber" },
            { name: "sigmoid slope", points: sigS, colorVar: "--p-azure" },
          ],
          {
            xLabel: "x",
            yLabel: "slope",
            title: "Slope of tanh and sigmoid",
            yDomain: [0, 1.1],
            marks: [
              { x: 0, y: 1, label: "tanh peak 1", colorVar: "--p-amber" },
              { x: 0, y: 0.25, label: "sigmoid peak 0.25", colorVar: "--p-azure" },
            ],
          },
          "Slope against the input",
        ),
      ],
      note: "Peak slope: tanh 1, sigmoid 0.25.",
    },
    {
      rows: [{ label: "Influence of each word on the final output, factor " + plain(V.r) + " per step", bars: influenceBars(V) }],
      note: `Newest word ${f4(1)}, oldest word ${f4(V.r ** 7)}.`,
    },
    {
      legend: [{ t: "covered next", cls: "is-win" }],
      rows: [
        {
          label: "Five remedies",
          chips: [
            chip("gradient clipping", { cls: "is-on" }),
            chip("careful initialisation", { cls: "is-on" }),
            chip("skip connections", { cls: "is-on" }),
            chip("gated cells", { sub: "LSTM, GRU", cls: "is-win" }),
            chip("attention", { sub: "Unit 4", cls: "is-on" }),
          ],
        },
      ],
      note: "Next: gated cells.",
    },
    {
      rows: [
        plotRow(
          [
            { name: `RNN ${plain(g.rnn)}`, points: pts(V.curve(g.rnn, g.longSteps)), colorVar: "--c-grad" },
            { name: `gate ${plain(g.f1)}`, points: pts(V.curve(g.f1, g.longSteps)), colorVar: "--c-gate-hi", dash: true },
            { name: `gate ${plain(g.f2)}`, points: pts(V.curve(g.f2, g.longSteps)), colorVar: "--c-cell" },
          ],
          {
            xLabel: "steps back k",
            yLabel: "gradient left",
            title: `Gradient left: RNN against gates ${plain(g.f1)} and ${plain(g.f2)}`,
            yDomain: [0, 1],
            marks: [
              { x: g.steps, y: g.rnnShort, label: f4(g.rnnShort), colorVar: "--c-grad" },
              { x: g.steps, y: g.f1Short, label: f4(g.f1Short), colorVar: "--c-gate-hi" },
              { x: g.longSteps, y: g.f2Long, label: f4(g.f2Long), colorVar: "--c-cell" },
            ],
          },
          "Gradient left after k steps",
        ),
      ],
      note: `With f = ${plain(g.f1)}, ${g.steps} steps leave ${f4(g.f1Short)}. With f = ${plain(g.f2)}, ${g.longSteps} steps leave ${f4(g.f2Long)}. The RNN factor ${plain(g.rnn)} leaves ${f4(g.rnnShort)} after ${g.steps}.`,
    },
  ];
}

export const vanishFigure = sceneFigure(() => vanishStates());

/** Stepper steps for 3.3.1: slopes, factors and their product for the exam RNN, then an LSTM belt against an RNN path. */
export function vanishSteps() {
  const V = vanishFacts();
  const E = V.exam;
  const P = V.path;
  const hs = (extra) => hsScene(E, extra);
  const mk = (label, caption, values, highlight, sc, latex) => ({ label, caption, values, highlight, scene: sc, latex });
  const n = E.hs.length;
  return [
    mk("The hidden values", `wₕₕ = ${plain(E.whh)} and the hidden values are ${E.hs.map(f4).join(", ")}.`, { h: E.hs }, ["h"], hs()),
    mk("Tanh slope at each step", `1 − h² = ${E.slopes.map(f4).join(", ")}.`, { slopes: E.slopes }, ["slopes"], hs({ slopes: E.slopes }), `1-h^2=${E.slopes.map(f4).join(",\\;")}`),
    mk("Factor per step", `wₕₕ × slope = ${E.factors.map(f4).join(", ")}. Every factor is below 1.`, { factors: E.factors }, ["factors"], hs({ factors: E.factors }), `w_{hh}(1-h^2)=${E.factors.map(f4).join(",\\;")}`),
    mk("Multiply along the path", `∂h₄/∂h₀ = ${E.factors.map(f4).join(" × ")} = ${f4(E.running[n])}. About ${fmt(100 * (1 - E.running[n]), 0)} percent of the gradient is gone after ${n} steps.`, { "∂h₄/∂h₀": E.running[n] }, ["∂h₄/∂h₀"], factorScene(E.factors, { start: 1, tail: true, hLabel: (k) => `h${SUB[k]}` }), `\\grad{\\dfrac{\\partial h_4}{\\partial h_0}}=${E.factors.map(f4).join("\\cdot")}=${f4(E.running[n])}`),
    mk("A belt of forget gates", `Forget gates ${P.fs.map((f) => fmt(f, 1)).join(", ")} multiply to ${f4(P.lstm)}: the LSTM's cell-state path.`, { "LSTM path": P.lstm }, ["LSTM path"], factorScene(P.fs, { start: 1, tail: true, hLabel: (k) => `C${SUB[k]}`, name: `LSTM belt: forget gates ${P.fs.join(", ")} multiply to ${f4(P.lstm)}.` }), `\\prod f_j=${P.fs.map((f) => fmt(f, 1)).join("\\cdot")}=${f4(P.lstm)}`),
    mk("The same length in an RNN", `With w = ${plain(P.ws[0])} and slopes ${P.slopes.map((v) => fmt(v, 1)).join(", ")} the factors are ${P.rnnF.map((f) => fmt(f, 2)).join(", ")} and they multiply to ${f4(P.rnn)}, against ${f4(P.lstm)} for the belt.`, { "RNN path": P.rnn, "LSTM path": P.lstm }, ["RNN path"], factorScene(P.rnnF, { start: 1, tail: true, hLabel: (k) => `h${SUB[k]}`, name: `RNN path: factors ${P.rnnF.map((f) => f4(f)).join(", ")} multiply to ${f4(P.rnn)}.` }), `\\prod w\\,s_j=${P.rnnF.map((f) => fmt(f, 2)).join("\\cdot")}=${f4(P.rnn)}`),
  ];
}
