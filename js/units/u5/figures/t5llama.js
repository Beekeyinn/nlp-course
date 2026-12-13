// 5.2.3 figure: T5 and LLaMA. Three families, text-to-text, norm and rotation pictures, and the LLaMA-7B count; numbers from js/core/lm.js and attention.js.
import { layerNorm } from "../../../core/attention.js";
import { MODEL_PRESETS, modelParams, rms, rmsNorm, rope, ropeScore } from "../../../core/lm.js";
import { fmt, fmtVec } from "../../../ui/format.js";
import { s } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n } from "../kit.js";
import { subject } from "../text/u5-2-3.js";
import { arrow, archSvg, drawArrows, frame, svgRoot } from "./common.js";

const D = subject.data;
const NORM_LEGEND = [{ t: "input x", hue: "ink" }, { t: "RMSNorm", hue: "rms" }, { t: "LayerNorm", hue: "ln" }];
const ROPE_LEGEND = [{ t: "query at position m", hue: "q" }, { t: "key at position n", hue: "k" }];
const POSITIONS = [[1, 0], [2, 1], [5, 4]];
const QUERY_AT = 2;
const KEY_AT = 1;

export function llamaFacts() {
  const p = modelParams(MODEL_PRESETS.llama7b);
  const x = D.rmsExample;
  const scores = POSITIONS.map(([m, k]) => ropeScore(D.ropePair, D.ropePair, m, k));
  return { p, x, rms: rms(x), rmsOut: rmsNorm(x), lnOut: layerNorm(x), ropeOut: rope(D.ropePair, D.ropePosition), scores, t5: modelParams(MODEL_PRESETS.t5).total };
}

// RMSNorm moves x along its own ray; LayerNorm moves it to a new place.
function normSvg(ctx, info, f) {
  const [W, H, sc, ox, oy] = [360, 292, 42, 72, 236];
  const [X, Y] = [(v) => ox + v * sc, (v) => oy - v * sc];
  const svg = svgRoot(W, H, `The vector ${fmtVec(f.x, 0)}. RMSNorm gives ${fmtVec(f.rmsOut)} on the same ray. LayerNorm gives ${fmtVec(f.lnOut, 0)}.`);
  svg.append(s("line", { x1: 8, y1: Y(0), x2: W - 8, y2: Y(0), class: "u5-axis" }), s("line", { x1: X(0), y1: 8, x2: X(0), y2: H - 8, class: "u5-axis" }));
  for (let v = -1; v <= 6; v++) if (v) svg.append(s("text", { x: X(v), y: Y(0) + 16, "text-anchor": "middle", class: "u5-sub" }, String(v)));
  for (let v = -1; v <= 5; v++) if (v) svg.append(s("text", { x: X(0) - 6, y: Y(v) + 4, "text-anchor": "end", class: "u5-sub" }, String(v)));
  const items = [
    { v: f.x, hue: "ink", text: `x = ${fmtVec(f.x, 0)}`, dx: 8, dy: -4 },
    { v: f.rmsOut, hue: "rms", text: `RMSNorm ${fmtVec(f.rmsOut)}`, dx: 8, dy: 16 },
    { v: f.lnOut, hue: "ln", text: `LayerNorm ${fmtVec(f.lnOut, 0)}`, dx: 8, dy: -8 },
  ];
  const arrows = items.map((it) => {
    const a = arrow(X(0), Y(0), X(it.v[0]), Y(it.v[1]), { hue: it.hue });
    svg.append(a.g, s("text", { x: X(it.v[0]) + it.dx, y: Y(it.v[1]) + it.dy, class: "u5-t" }, it.text));
    return a;
  });
  if (info.animate) info.later(() => drawArrows(ctx, arrows));
  return frame("RMSNorm and LayerNorm of one vector", svg);
}

// RoPE: query and key rotated by their positions; only the gap m - k is left between them.
function ropeSvg(ctx, info, f) {
  const [W, R, cx, cy] = [300, 88, 118, 112];
  const svg = svgRoot(W, 224, `Query rotated to position ${n(QUERY_AT)} and key rotated to position ${n(KEY_AT)} on the unit circle: the angle between them is ${n(QUERY_AT - KEY_AT)} radian.`);
  svg.append(s("circle", { cx, cy, r: R, class: "u5-ring" }), s("line", { x1: cx - R - 6, y1: cy, x2: cx + R + 6, y2: cy, class: "u5-axis" }));
  const [q, k] = [rope(D.ropePair, QUERY_AT), rope(D.ropePair, KEY_AT)];
  const tip = (v) => [cx + R * v[0], cy - R * v[1]];
  const arrows = [
    { v: k, hue: "k", label: `key, n = ${n(KEY_AT)}` },
    { v: q, hue: "q", label: `query, m = ${n(QUERY_AT)}` },
  ].map((a) => {
    const [tx, ty] = tip(a.v);
    const ar = arrow(cx, cy, tx, ty, { hue: a.hue });
    svg.append(ar.g, s("text", { x: tx + (a.v[0] < 0 ? -8 : 8), y: ty - 6, "text-anchor": a.v[0] < 0 ? "end" : "start", class: "u5-t" }, a.label));
    return ar;
  });
  const [a1, a2] = [KEY_AT, QUERY_AT];
  const [p1, p2] = [[cx + 34 * Math.cos(a1), cy - 34 * Math.sin(a1)], [cx + 34 * Math.cos(a2), cy - 34 * Math.sin(a2)]];
  svg.append(s("path", { d: `M${p1[0].toFixed(1)} ${p1[1].toFixed(1)} A34 34 0 0 0 ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`, class: "u5-arc" }), s("text", { x: cx + 6, y: cy + 36, class: "u5-sub" }, `angle m − n = ${n(QUERY_AT - KEY_AT)} rad`));
  svg.append(s("text", { x: W / 2, y: 218, "text-anchor": "middle", class: "u5-sub" }, `${fmtVec(D.ropePair, 0)} at position ${n(D.ropePosition)} becomes ${fmtVec(f.ropeOut)}`));
  if (info.animate) info.later(() => drawArrows(ctx, arrows));
  return frame("RoPE rotation of a query and a key", svg);
}

/** states for beats 0..6. */
export function t5llamaStates() {
  const f = llamaFacts();
  const { p } = f;
  const bar = (id, label, v) => ({ id, label, value: v, max: p.total, text: n(v), fmt: (x) => n(x) });
  return [
    {
      legend: [{ t: "encoder (full attention)", hue: "enc" }, { t: "decoder (causal)", hue: "dec" }, { t: "cross-attention", hue: "cross" }],
      rows: [{ el: (ctx, info) => {
        const { svg, arrows } = archSvg(["enc", "dec", "encdec"], "Three families: encoder-only, decoder-only, and encoder-decoder joined by cross-attention.");
        if (info.animate) info.later(() => drawArrows(ctx, arrows, { cap: 900 }));
        return frame("The three Transformer families", svg);
      } }],
    },
    {
      rows: [
        { label: "The prefix names the task", chips: [{ t: D.t5Example.input, sub: "in: text with a prefix", cls: "is-on", hue: "enc" }, { t: D.t5Example.output, sub: "out: text", cls: "is-win", hue: "dec", fx: "tag" }] },
        { chips: [{ t: "summarize: <long article>", sub: "in", cls: "is-on", hue: "enc" }, { t: "<short summary>", sub: "out", cls: "is-win", hue: "dec" }] },
        { chips: [{ t: "question: <question> context: <passage>", sub: "in", cls: "is-on", hue: "enc" }, { t: "<answer>", sub: "out", cls: "is-win", hue: "dec" }] },
      ],
    },
    {
      rows: [
        { label: "Encoder input: whole spans replaced by sentinels", chips: [{ t: "Thank you" }, { t: "<A>", cls: "is-new", hue: "enc" }, { t: "me to your party" }, { t: "<B>", cls: "is-new", hue: "enc" }, { t: "week." }].map((c) => ({ cls: "is-on", ...c })) },
        { label: "Decoder target: the missing spans, in order", chips: [{ t: "<A>", hue: "dec" }, { t: "for inviting", cls: "is-win" }, { t: "<B>", hue: "dec" }, { t: "last", cls: "is-win" }].map((c) => ({ cls: "is-on", ...c })) },
      ],
      note: "Spans become sentinels in the input; the decoder outputs them in order.",
    },
    {
      rows: [
        {
          table: {
            caption: "A GPT block against a LLaMA block",
            head: ["", "GPT", "LLaMA"],
            rows: [
              ["Norm", "LayerNorm", "RMSNorm"],
              ["Position", "position vectors added", "RoPE: rotate query and key"],
              ["Feed-forward", "two matrices", "SwiGLU: three matrices"],
            ],
          },
        },
      ],
      note: "Same decoder-only recipe, three updated parts.",
    },
    { legend: NORM_LEGEND, rows: [{ el: (ctx, info) => normSvg(ctx, info, f) }], note: `rms(x) = ${fmt(f.rms, 4)}. RMSNorm: ${fmtVec(f.rmsOut)}. LayerNorm subtracts the mean first: ${fmtVec(f.lnOut, 0)}.` },
    {
      legend: ROPE_LEGEND,
      rows: [
        { el: (ctx, info) => ropeSvg(ctx, info, f) },
        { label: "Score of the rotated query-key pair", chips: POSITIONS.map(([m, k], i) => ({ t: `m = ${n(m)}, n = ${n(k)}`, sub: `gap ${n(m - k)}: score ${fmt(f.scores[i], 4)}`, cls: "is-win" })) },
      ],
    },
    {
      rows: [
        {
          label: `LLaMA-7B: ${n(MODEL_PRESETS.llama7b.layers)} layers, d = ${n(MODEL_PRESETS.llama7b.dModel)}, $d_{\\text{ff}}$ = ${n(MODEL_PRESETS.llama7b.dff)}`,
          bars: [bar("attn", "Attention per layer (4d²)", p.attn), bar("ff", "SwiGLU per layer (3·d·$d_{\\text{ff}}$)", p.ff), bar("layer", "One layer", p.perLayer), bar("body", `All ${n(MODEL_PRESETS.llama7b.layers)} layers`, p.body), bar("emb", "Input and output tables (2·V·d)", p.emb + p.head), bar("total", "Total", p.total)],
        },
      ],
      note: `T5-base by the same counter: ${n(f.t5)}.`,
    },
  ];
}

export const t5llamaFigure = rowsFigure(() => t5llamaStates());
