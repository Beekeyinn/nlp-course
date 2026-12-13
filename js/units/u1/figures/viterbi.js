// 1.3.2 figure states, trellis stepper and data-flow spec on the toy HMM. Numbers come from js/core (hmm.js).
import { DEFAULT_HMM, obsIndex, underflow, viterbi } from "../../../core/preprocessing.js";
import { h } from "../../../ui/dom.js";
import { fmt } from "../../../ui/format.js";
import { dataflowFigure } from "../../../ui/pane.js";
import { stepsFor } from "../../../modules/preprocessing/pos-stepper.js";
import { drawTrellis } from "../../../modules/preprocessing/trellis.js";
import { legendEl, rowsFigure, sci, steppedFigure } from "./rows.js";

export const WORDS = ["they", "can", "fish"];
const int = (x) => fmt(x, 0);

export function viterbiModel(words = WORDS, log = false) {
  const hmm = DEFAULT_HMM;
  const obs = obsIndex(hmm, words);
  return { hmm, words, obs, vit: viterbi(hmm, obs, { log }), log };
}

/** Numbers that pitfalls and beat text quote. */
export function viterbiFacts() {
  const unseen = viterbiModel(["they", "jump", "fish"]);
  const long = underflow(0.1, 400);
  return { unseenProb: unseen.vit.bestProb, longDirect: long.direct, longLog: long.log };
}

// Trellis motion, from view `from` to `to` (null = everything is new). Newly filled columns: cells fade in, their kept-best back-pointers draw.
// Heavy path: drawn from the last word back to the first, one hop after another. Candidate lines fade in. Going back shows the earlier state at once.
const COL_MS = 220;
function animateTrellis(el, from, to, m) {
  const [done, hopped] = [from?.filled ?? 0, from?.hops ?? -1];
  const T = to.filled;
  const nodes = [...el.querySelectorAll(".tr-node")];
  const ranks = (els) => new Map(els.sort((a, b) => b.dataset.t - a.dataset.t).map((x, k) => [x, k])); // last column first
  nodes.filter((g) => +g.dataset.t >= done && +g.dataset.t < T).forEach((g) => m.animate(g, [{ opacity: 0, transform: "scale(0.85)" }], { dur: 320, ease: "--ease-out", delay: (g.dataset.t - done) * COL_MS + m.stagger(+g.dataset.j, 200) }));
  el.querySelectorAll(".tr-edge:not(.is-cand):not(.is-path)").forEach((l, k) => +l.dataset.t >= done && m.draw(l, { dur: 360, delay: (l.dataset.t - done) * COL_MS + m.stagger(k % 4, 160) }));
  if (from?.now !== to.now) el.querySelectorAll(".tr-edge.is-cand").forEach((l, k) => m.animate(l, [{ opacity: 0 }], { dur: 300, delay: m.stagger(k, 400) }));
  if (to.hops > hopped) {
    const edges = [...el.querySelectorAll(".tr-edge.is-path")];
    const pathNodes = [...el.querySelectorAll(".tr-node.is-path")];
    const [er, nr] = [ranks(edges), ranks(pathNodes)];
    edges.forEach((l) => m.draw(l, { dur: 420, delay: er.get(l) * 300 }));
    pathNodes.forEach((g) => m.animate(g, [{ transform: "scale(1.12)" }], { dur: 420, ease: "--ease-out", delay: nr.get(g) * 300 }));
  }
}

const TRELLIS_LEGEND = [{ t: "best path", hue: "path" }, { t: "column being computed, dashed candidates", hue: "now" }];

// view = { filled, now, hops } as drawTrellis; the state carries it so the next state can diff against it
const trellis = (view) => ({
  el: (ctx, info) => {
    const d = h("div", { class: "u1-trellis" });
    drawTrellis(d, viterbiModel(), view);
    info?.later(() => animateTrellis(d, info.prev?.view ?? null, view, ctx.motion));
    return d;
  },
});

const TMAX = 10;
const N = DEFAULT_HMM.states.length;

function costSeries() {
  const Ts = Array.from({ length: TMAX }, (_, i) => i + 1);
  return [
    { name: "N^T paths", points: Ts.map((T) => [T, N ** T]) },
    { name: "T·N² steps", points: Ts.map((T) => [T, T * N * N]), dash: true },
  ];
}

export function viterbiStates() {
  const T = WORDS.length;
  const rows = [10, 100, 300, 400].map((n) => {
    const u = underflow(0.1, n);
    return [int(n), sci(u.direct), fmt(u.log, 1)];
  });
  return [
    { rows: [trellis({ filled: 0, now: -1 })], view: { filled: 0, now: -1 }, note: `${int(N)} tags for each of ${int(T)} words, no values yet.` },
    { legend: TRELLIS_LEGEND, rows: [trellis({ filled: 2, now: 1 })], view: { filled: 2, now: 1 }, note: "Dashed lines are the candidates compared for the second word. Each node keeps only the best one." },
    { legend: TRELLIS_LEGEND, rows: [trellis({ filled: T, now: -1, hops: T - 1 })], view: { filled: T, now: -1, hops: T - 1 }, note: "The heavy line is the best path, read back from the best last node." },
    {
      rows: [{ label: "Work against sentence length", el: plotHost }],
      note: `At T = ${int(TMAX)} and N = ${int(N)}: ${int(N ** TMAX)} paths against ${int(TMAX * N ** 2)} steps.`,
    },
    {
      rows: [{ label: "Multiplying 0.1 again and again", table: { caption: "Probability against log", head: ["n", "0.1 to the power n", "n × ln 0.1"], rows } }],
      note: "Compare the running product with the running sum of logs.",
    },
  ];
}

function plotHost(ctx) {
  const d = h("div");
  ctx.plots.linePlot(d, costSeries(), { xLabel: "words T", yLabel: "count", title: "Brute force against Viterbi", xDomain: [1, TMAX] });
  return d;
}

export const viterbiFigure = rowsFigure(() => viterbiStates());

/** Stepper figure on the trellis: steps come from the old module's stepsFor on the default sentence. */
export const viterbiStepper = steppedFigure(
  () => stepsFor(viterbiModel()),
  (vis, st, i, ctx, { animate, prev }) => {
    drawTrellis(vis, viterbiModel(), st.view);
    vis.append(legendEl(TRELLIS_LEGEND));
    if (animate) animateTrellis(vis, prev?.view ?? null, st.view, ctx.motion);
  },
);
export const viterbiSteps = () => stepsFor(viterbiModel());

// ---- data flow: the same computation as boxes and packets ----
const B = (id, label, col, row, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, math });
const E = (from, to, shape) => ({ from, to, shape });
const M = (tex, inWords, values) => ({ tex, inWords, values });
const pk = (edge, label) => ({ edge, label, colorVar: null });
const tagsOf = (m, idx) => idx.map((j) => m.hmm.states[j]).join(", ");

export function viterbiFlowDef() {
  const m = viterbiModel();
  const [T, N] = [m.words.length, m.hmm.states.length];
  const recValues = Object.fromEntries(m.vit.delta.slice(1).flatMap((col, k) => [[`δ${k + 2}`, col], [`ψ${k + 2} (tag before)`, tagsOf(m, m.vit.psi[k + 1])]]));
  const boxes = [
    B("obs", "Words", 0, 0.5, () => M(String.raw`w_{1:T}`, "the sentence to tag.", { words: m.words.join(" ") })),
    B("init", "Start δ₁", 1, 0, () => M(String.raw`\delta_1(j)=\pi_j\,b_j(w_1)`, "chance of starting in tag j and producing the first word.", { δ1: m.vit.delta[0] })),
    B("rec", "Recurse δ and ψ", 2, 1, () => M(String.raw`\delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t)`, "keep only the best path into each tag, and remember which earlier tag it came from.", recValues)),
    B("last", "Best last tag", 3, 0, () => M(String.raw`\hat t_T=\arg\max_j\delta_T(j)`, "the largest value in the last column ends the best path.", { "last column": m.vit.delta[T - 1], "best last tag": m.hmm.states[m.vit.last] })),
    B("back", "Follow ψ back", 4, 1, () => M(String.raw`\hat t_{t-1}=\psi_t(\hat t_t)`, "each back-pointer names the tag before it.", { "tags, last word first": [...m.vit.tags].reverse().join(", ") })),
    B("out", "Tags", 5, 0.5, () => M(String.raw`\hat t_{1:T}`, "the tag sequence the tagger returns.", { tags: m.vit.tags.join(" "), "best probability": m.vit.bestProb })),
  ];
  const edges = [
    E("obs", "init", () => `${int(T)} words`),
    E("init", "rec", () => `${int(N)} values`),
    E("rec", "last", () => `${int(N)} values`),
    E("last", "back", () => "1 tag"),
    E("back", "out", () => `${int(T)} tags`),
  ];
  const steps = [
    { caption: `The sentence has ${int(T)} words: ${m.words.join(" ")}.`, active: ["obs"], packets: [pk("obs>init", "w₁")], values: { words: m.words.join(" ") } },
    { caption: `Start: each of the ${int(N)} tags gets π times the emission of ${m.words[0]}.`, active: ["init"], packets: [pk("init>rec", "δ₁")], values: { δ1: m.vit.delta[0] } },
    { caption: `For each later word keep only the best path into each tag: ${int(N)} values and ${int(N)} back-pointers per word.`, active: ["rec"], packets: [pk("rec>last", "δ")], values: recValues },
    { caption: `The largest value in the last column is ${fmt(m.vit.bestProb, 4)}, in tag ${m.hmm.states[m.vit.last]}.`, active: ["last"], packets: [pk("last>back", "best tag")], values: { "best last tag": m.hmm.states[m.vit.last] } },
    { caption: "Follow the back-pointers from the last word to the first.", active: ["back"], packets: [pk("back>out", "tags")], values: { "tags, last word first": [...m.vit.tags].reverse().join(", ") } },
    { caption: `The tagger returns ${m.vit.tags.join(" ")}.`, active: ["out"], packets: [], values: { tags: m.vit.tags.join(" ") } },
  ];
  return { boxes, edges, steps, state: {} };
}

export const VITERBI_FLOW_LABELS = ["Words in", "Start", "Recurse", "Best last tag", "Follow the back-pointers", "Tags out"];
export const VITERBI_FLOW_BODIES = [
  "Read the words of the sentence in order.",
  "Score each tag for the first word: start probability times emission.",
  "For each later word and tag, keep the best score from the previous column and its back-pointer.",
  "Take the tag with the largest score in the last column.",
  "Follow the back-pointers from the last word to the first.",
  "Output the tag chain, now in reading order.",
];

export const viterbiFlow = dataflowFigure(viterbiFlowDef());
