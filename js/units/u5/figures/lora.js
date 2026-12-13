// 5.1.4 figure: LoRA. Frozen W0 plus a low-rank product B A; counts tick as r or the picture changes. Numbers from js/core/lm.js.
import { add } from "../../../core/attention.js";
import { LORA_DEMO, MODEL_PRESETS, loraDelta, loraParams, loraSummary, matrixRank, modelParams } from "../../../core/lm.js";
import { fmt } from "../../../ui/format.js";
import { h, s } from "../../../ui/dom.js";
import { rangeField } from "../../../ui/forms.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n, pct } from "../kit.js";
import { subject } from "../text/u5-1-4.js";
import { arrow, box, drawArrows, frame, svgRoot } from "./common.js";

const D = subject.data;
const LEGEND = [{ t: "frozen", hue: "frozen" }, { t: "trained", hue: "train" }];
const ALPHA = 16;
const DEMO_R = 2;

export function loraFacts() {
  const slide = loraSummary(D.matrixSlide);
  const whole = loraSummary(D.wholeModelSlide);
  const full = modelParams(MODEL_PRESETS.llama7b).total;
  return { slide, whole, full };
}

// W0 + B A = W'. Thickness of B and A is schematic: 8 of 4,096 would be a hairline.
function loraSvg({ d, k, r }, { ctx, info } = {}) {
  const [W, S, top] = [520, 118, 18];
  const bw = 12 + Math.min(r, 64) * 0.5;
  const [x0, xB] = [12, 12 + S + 36];
  const xA = xB + bw + 30;
  const xD = xA + S + 30;
  const svg = svgRoot(W, 232, `LoRA: W0 (${n(d)} by ${n(k)}, frozen) plus B (${n(d)} by ${n(r)}) times A (${n(r)} by ${n(k)}) gives a full-size update.`);
  const counts = [];
  const part = (x, y, w, hh, hue, name, dims, count) => {
    const g = s("g", { class: "u5-g u5-mat", "data-hue": hue }, s("rect", { x, y, width: w, height: hh, rx: 4 }), s("text", { x: x + w / 2, y: y + hh / 2 + 5, "text-anchor": "middle", class: "u5-t" }, name));
    const num = s("text", { x: x + w / 2, y: top + S + 38, "text-anchor": "middle", class: "u5-t" }, count == null ? "no new numbers" : n(count));
    svg.append(g, s("text", { x: x + w / 2, y: top + S + 20, "text-anchor": "middle", class: "u5-sub" }, dims), num);
    if (count != null) counts.push([num, count]);
    return g;
  };
  const op = (x, t) => svg.append(s("text", { x, y: top + S / 2 + 7, "text-anchor": "middle", class: "u5-op" }, t));
  const gW = part(x0, top, S, S, "frozen", "W0", `${n(d)} × ${n(k)}`, d * k);
  const gB = part(xB, top, bw, S, "train", "B", `${n(d)} × ${n(r)}`, d * r);
  const gA = part(xA, top + (S - bw) / 2, S, bw, "train", "A", `${n(r)} × ${n(k)}`, r * k);
  const gD = part(xD, top, S, S, "train", "ΔW", `${n(d)} × ${n(k)}`, null);
  op(x0 + S + 18, "+");
  op(xB + bw + 15, "×");
  op(xA + S + 15, "=");
  svg.append(s("text", { x: W / 2, y: 218, "text-anchor": "middle", class: "u5-sub" }, "W′ = W0 + ΔW, with ΔW = (α/r) B A. Frozen numbers in W0 never change."));
  if (info?.animate && ctx) {
    info.later(() => {
      [gB, gA, gD].forEach((g, i) => ctx.motion.animate(g, [{ opacity: 0, transform: "translateY(0.4rem)" }], { dur: 320, delay: ctx.motion.stagger(i + 1, 400) }));
      counts.forEach(([el, v], i) => ctx.motion.tween(el, 0, v, { fmt: n, dur: 480, delay: ctx.motion.stagger(i, 400) }));
    });
  }
  return frame("LoRA update picture", svg);
}

// Slider: r moves the picture and three readouts that count to their new values.
function liveRank(ctx, { d, k, r: r0 }) {
  const read = (label, text) => {
    const v = h("span", { class: "u1-bv" }, text);
    return { el: h("p", { class: "u5-read" }, h("span", { class: "u1-bl" }, `${label}: `), v), v };
  };
  const R = { params: read("Trainable numbers d·r + r·k", n(loraParams(d, k, r0))), share: read("Share of W0", pct(loraParams(d, k, r0) / (d * k))), rank: read("Rank of BA is at most", n(Math.min(r0, d, k))) };
  const pic = h("div", {});
  let r = r0;
  const paint = (prev) => {
    pic.replaceChildren(loraSvg({ d, k, r }));
    const [a, b] = [loraParams(d, k, prev), loraParams(d, k, r)];
    ctx.motion.tween(R.params.v, a, b, { fmt: n, dur: 320 });
    ctx.motion.tween(R.share.v, a / (d * k), b / (d * k), { fmt: (x) => pct(x), dur: 320 });
    ctx.motion.tween(R.rank.v, Math.min(prev, d, k), Math.min(r, d, k), { fmt: n, dur: 320 });
  };
  const rf = rangeField("Rank r (1 to 64)", { min: 1, max: 64, step: 1, value: r0, show: n }, (v) => {
    const prev = r;
    r = v;
    paint(prev);
  });
  pic.append(loraSvg({ d, k, r }));
  return h("div", { class: "u5-live" }, rf.el, pic, R.params.el, R.share.el, R.rank.el);
}

// attention block: q, k, v, o projections; LoRA badges lit on q and v
function insertSvg(ctx, info, { d, r }) {
  const svg = svgRoot(520, 190, `Attention block with four projections of size ${n(d)} by ${n(d)}. LoRA with r = ${n(r)} sits on q_proj and v_proj; k_proj and o_proj stay as they are.`);
  const arrows = [];
  ["q_proj", "k_proj", "v_proj", "o_proj"].forEach((name, i) => {
    const lit = name === "q_proj" || name === "v_proj";
    const x = 12 + i * 126;
    svg.append(box(x, 28, 110, 58, { label: name, sub: lit ? "frozen W0" : "frozen, no LoRA", hue: "frozen" }));
    if (lit) {
      svg.append(box(x + 15, 128, 80, 40, { label: "B · A", sub: `r = ${n(r)}`, hue: "train" }));
      const a = arrow(x + 55, 128, x + 55, 88, { hue: "train" });
      arrows.push(a);
      svg.append(a.g);
    }
  });
  if (info.animate) info.later(() => drawArrows(ctx, arrows));
  return frame("Where LoRA is inserted", svg);
}

const grid = (title, M) =>
  h("div", { class: "u5-mat-t" }, h("p", { class: "u1-rl" }, title), h("table", { class: "data-table u1-table" }, h("tbody", {}, ...M.map((row) => h("tr", {}, ...row.map((x) => h("td", {}, fmt(x, 2))))))));

function mergeDemo() {
  const r = DEMO_R;
  const A = LORA_DEMO.A.slice(0, r);
  const B0 = LORA_DEMO.B.map((row) => row.slice(0, r).map(() => 0));
  const B = LORA_DEMO.B.map((row) => row.slice(0, r));
  const [d0, d1] = [loraDelta(B0, A, ALPHA, r), loraDelta(B, A, ALPHA, r)];
  return h("div", { class: "u5-mats" }, grid(`Step 0: B = 0, so ΔW has rank ${n(matrixRank(d0))}`, d0), grid(`After training: ΔW has rank ${n(matrixRank(d1))} (at most ${n(r)})`, d1), grid("Merged: W′ = W0 + ΔW, one matrix", add(LORA_DEMO.W0, d1)));
}

/** states for beats 0..6. */
export function loraStates() {
  const f = loraFacts();
  const { slide, whole, full } = f;
  const log = (v) => Math.log10(v);
  const copies = ["task A", "task B", "task C"];
  return [
    {
      legend: LEGEND,
      rows: [
        { label: "Full fine-tuning: one full copy per task", chips: copies.map((t) => ({ t: `${t} copy`, sub: `${n(full)} numbers`, cls: "is-on", hue: "train" })) },
        { label: "PEFT: one shared base, one thin adapter per task", chips: [{ t: "frozen base", sub: `${n(full)} numbers, shared`, cls: "is-on", hue: "frozen" }, ...copies.map((t) => ({ t: `${t} adapter`, sub: `${n(whole.total)} numbers`, cls: "is-win", hue: "train" }))] },
      ],
      note: `Sizes are LLaMA-7B (6.7 billion) with LoRA, r = 8, on q and v. One adapter is ${pct(whole.total / full)} of one full copy.`,
    },
    { legend: LEGEND, rows: [{ el: (ctx, info) => loraSvg(D.matrixSlide, { ctx, info }) }] },
    {
      rows: [
        {
          label: "Numbers on a log scale",
          bars: [
            { id: "w0", label: "Matrix W0 (d × k)", value: log(slide.frozen), max: log(slide.frozen), text: n(slide.frozen), fmt: (x) => n(10 ** x) },
            { id: "lora", label: "LoRA: B and A", value: log(slide.perMatrix), max: log(slide.frozen), text: n(slide.perMatrix), fmt: (x) => n(10 ** x) },
          ],
        },
      ],
      note: `${n(slide.perMatrix)} of ${n(slide.frozen)}: ${pct(slide.fraction)} of the matrix.`,
    },
    {
      legend: LEGEND,
      rows: [{ el: (ctx, info) => insertSvg(ctx, info, D.wholeModelSlide) }],
      note: `${n(D.wholeModelSlide.layers)} layers × ${n(D.wholeModelSlide.targets)} matrices × ${n(slide.perMatrix)} = ${n(whole.total)} trained, against ${n(whole.adapted)} numbers in those matrices (${pct(whole.fraction)}).`,
    },
    { legend: LEGEND, rows: [{ el: (ctx) => liveRank(ctx, D.matrixSlide) }], note: "Drag r and watch the trainable count and the rank bound change." },
    {
      legend: LEGEND,
      rows: [
        { label: "B starts at zero, A at small random values, so training begins exactly at the base model", chips: [{ t: "B = 0", cls: "is-on", hue: "train" }, { t: "A: small random", cls: "is-on", hue: "train" }, { t: "ΔW = 0", cls: "is-new" }] },
        { el: () => mergeDemo() },
      ],
      note: `Toy 4 × 4 matrices with r = ${n(DEMO_R)} and α = ${n(ALPHA)}. After training, ΔW is added into W0.`,
    },
    {
      rows: [
        {
          table: {
            caption: "Full fine-tuning against LoRA (LLaMA-7B, r = 8, q and v)",
            head: ["", "Full fine-tuning", "LoRA"],
            rows: [
              ["Numbers trained", n(full), n(whole.total)],
              ["Checkpoint saved per task", "a full copy", "the adapter only"],
              ["Optimizer state", "one per weight", "one per adapter weight"],
              ["Adaptation strength", "strongest", "often close, not guaranteed"],
              ["Drift from the base", "can drift", "base stays frozen"],
            ],
          },
        },
      ],
    },
  ];
}

export const loraFigure = rowsFigure(() => loraStates());
