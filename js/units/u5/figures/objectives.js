// 5.1.2 figure: masked vs autoregressive modelling. Arrows show who may read the target; bars, grids and losses come from js/core/lm.js and attention.js.
import { visiblePairs } from "../../../core/attention.js";
import { LM_CORPUS, contextRow, maskDemo, trainBigram } from "../../../core/lm.js";
import { nll } from "../../../core/foundation.js";
import { fmt } from "../../../ui/format.js";
import { s } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n, pc } from "../kit.js";
import { subject } from "../text/u5-1-2.js";
import { HUE_LEGEND, arrow, drawArrows, frame, gridPair, svgRoot } from "./common.js";

const D = subject.data;
const LEGEND = [HUE_LEGEND.mlm, HUE_LEGEND.ar];
/** BERT's mix for the chosen tokens (Devlin et al. 2019): replaced by [MASK], by a random word, left alone. */
export const RECIPE = [["replaced by [MASK]", 80], ["replaced by a random word", 10], ["left unchanged", 10]];
export const MASK_SHARE = 0.15;

export function objectiveFacts() {
  const model = trainBigram(LM_CORPUS);
  const toks = D.tokens;
  const d = maskDemo(model, toks, D.maskedIndex, D.smoothing);
  const size = toks.length;
  const t = D.maskedIndex;
  const read = (kind) => contextRow(size, t, kind).filter(Boolean).length;
  return { d, toks, size, t, readMlm: read("mlm"), readAr: read("ar"), masked: Math.max(1, Math.round(MASK_SHARE * size)), nextWord: Object.entries(D.nextWord.probs) };
}

/** Bars of next-word probabilities; chosen word marked in its label. pairs: [[word, p]]. */
export const nextTokenBars = (pairs, chosen, label) => ({
  label,
  bars: pairs.map(([w, p]) => ({ id: w, label: w === chosen ? `${w} (chosen)` : w, value: p, max: 1, text: fmt(p, 2), fmt: (x) => fmt(x, 2) })),
});

// SVG: the hidden word and what it may read. Arcs run from each readable word into the target; blocked words are dashed.
function contextSvg(ctx, info, f) {
  const [W, bw] = [640, 84];
  const gap = (W - 40 - f.size * bw) / (f.size - 1);
  const cx = (i) => 20 + i * (bw + gap) + bw / 2;
  const svg = svgRoot(W, 290, `Who may read the hidden word "${f.toks[f.t]}": the masked model reads ${n(f.readMlm)} words from both sides, the autoregressive model ${n(f.readAr)} from the left.`);
  const arrows = [];
  [
    { kind: "mlm", y: 84, title: `Masked LM (BERT): reads ${n(f.readMlm)} words, both sides`, tgt: "[MASK]" },
    { kind: "ar", y: 214, title: `Autoregressive (GPT): reads ${n(f.readAr)} word, left only`, tgt: "?" },
  ].forEach((p) => {
    const row = contextRow(f.size, f.t, p.kind);
    f.toks.forEach((w, i) => {
      const cls = i === f.t ? "is-target" : row[i] ? "is-read" : "is-blocked";
      const g = s("g", { class: `u5-g u5-tok ${cls}`, "data-hue": p.kind }, s("rect", { x: cx(i) - bw / 2, y: p.y, width: bw, height: 34, rx: 6 }), s("text", { x: cx(i), y: p.y + 22, "text-anchor": "middle" }, i === f.t ? p.tgt : w));
      g.append(s("title", {}, i === f.t ? "hidden word" : row[i] ? `readable: ${w}` : `not readable: ${w}`));
      svg.append(g);
      if (row[i] && i !== f.t) {
        const a = arrow(cx(i), p.y - 2, cx(f.t) + (i - f.t) * 7, p.y - 2, { hue: p.kind, curve: 36 + 10 * Math.abs(i - f.t) });
        arrows.push(a);
        svg.append(a.g);
      }
    });
    svg.append(s("text", { x: 20, y: p.y + 58, class: "u5-t" }, p.title));
  });
  if (info.animate) info.later(() => drawArrows(ctx, arrows, { cap: 700 }));
  return frame("Who may read the hidden word", svg);
}

const strip = (cls, sub, f) => f.toks.map((w, i) => ({ t: i === f.t ? "[MASK]" : w, sub: sub(i), cls: cls(i), hue: i === f.t ? "mlm" : undefined }));

/** Top candidates for the blank, with the true word added when it is not in the top three. */
const top3 = (dist, truth) => {
  const rows = dist.slice(0, 3);
  return rows.some((x) => x.word === truth) ? rows : [...rows, dist.find((x) => x.word === truth)];
};

/** states for beats 0..6. */
export function objectiveStates() {
  const f = objectiveFacts();
  const { d } = f;
  const dist = (label, list) => ({ label, bars: list.map((x) => ({ id: x.word, label: x.word === d.truth ? `${x.word} (true word)` : x.word, value: x.p, max: 1, text: fmt(x.p, 4), fmt: (v) => fmt(v, 4) })) });
  const tasks = (list, hue) => list.map((t) => ({ t, hue, cls: "is-on" }));
  return [
    { legend: LEGEND, rows: [{ el: (ctx, info) => contextSvg(ctx, info, f) }], note: `The hidden word "${d.truth}": the masked model reads ${n(f.readMlm)} words, the autoregressive model reads ${n(f.readAr)}.` },
    {
      legend: LEGEND,
      rows: [
        { label: `Masked LM: about ${pc(MASK_SHARE)} of the words are hidden (${n(f.masked)} of ${n(f.size)} here)`, chips: strip((i) => (i === f.t ? "is-new" : "is-off"), (i) => (i === f.t ? `loss ${fmt(d.lossMLM, 4)}` : "no loss"), f) },
        { bars: [{ id: "carry", label: "Positions that carry the loss", value: f.masked, max: f.size, text: `${n(f.masked)} of ${n(f.size)}`, fmt: (x) => `${n(x)} of ${n(f.size)}` }] },
      ],
      note: "The loss is counted at the hidden positions only.",
    },
    {
      legend: LEGEND,
      rows: [
        { label: `Prefix: ${D.nextWord.context}`, chips: [...D.nextWord.context.split(" ").map((t) => ({ t, cls: "is-on" })), { t: f.nextWord[0][0], sub: `${pc(f.nextWord[0][1])}, chosen`, cls: "is-win", hue: "ar", fx: "tag" }] },
        nextTokenBars(f.nextWord, f.nextWord[0][0], `Next-word probabilities after ${D.nextWord.context}`),
      ],
      note: `If the true word is ${f.nextWord[0][0]}, the loss is −ln ${fmt(f.nextWord[0][1], 2)} = ${fmt(nll(f.nextWord[0][1]), 4)}.`,
    },
    { legend: LEGEND, rows: [{ el: () => gridPair(D.nForMask, ["w1", "w2", "w3", "w4"]).el }], note: `For ${n(D.nForMask)} words: full ${n(visiblePairs(D.nForMask, "full"))} pairs, causal ${n(visiblePairs(D.nForMask, "causal"))}.` },
    {
      legend: LEGEND,
      rows: [dist("Both sides read (masked LM)", top3(d.mlm, d.truth)), dist("Left word only (autoregressive)", top3(d.ar, d.truth))],
      note: `Hiding ${d.truth}: loss ${fmt(d.lossMLM, 4)} with both sides, ${fmt(d.lossAR, 4)} with the left side only. Toy bigram model, read the contrast.`,
    },
    { rows: [{ label: `Of the ${pc(MASK_SHARE)} of tokens chosen for the loss, BERT does this`, bars: RECIPE.map(([t, v]) => ({ id: t, label: t, value: v, max: 100, text: `${v}%`, fmt: (x) => `${Math.round(x)}%` })) }], note: "Each chosen token gets one of these three treatments." },
    { legend: LEGEND, rows: [{ label: "Masked LM: understanding", chips: tasks(["classification", "tagging", "retrieval", "question answering"], "mlm") }, { label: "Autoregressive: generation", chips: tasks(["chat", "translation", "code", "prompting"], "ar") }], note: "Match the task to the objective." },
  ];
}

export const objectivesFigure = rowsFigure(() => objectiveStates());
