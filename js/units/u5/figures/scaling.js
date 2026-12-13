// 5.3.3 figure: scaling and trends. Budgets and expert routing come from js/core/foundation.js; the loss line shows only the shape of a power law.
import { moeRoute, scalingBudget } from "../../../core/foundation.js";
import { fmt } from "../../../ui/format.js";
import { s } from "../../../ui/dom.js";
import { rowsFigure } from "../../u1/figures/rows.js";
import { n, pc, sci } from "../kit.js";
import { subject } from "../text/u5-3-3.js";
import { frame, svgRoot } from "./common.js";

const D = subject.data;
/** Toy router scores for one token over 8 experts (hand-set, nothing is trained). */
const ROUTER = [0.1, 1.2, -0.4, 0.3, 1.9, -1.0, 0.7, 0.2];
const MODELS = [["small", 1e8], ["medium", 1e9], ["large", 1e10]];
const LEGEND = [{ t: "runs for this token", hue: "train" }, { t: "idle, still in memory", hue: "frozen" }];

export function scalingFacts() {
  const b = scalingBudget(D.scaling.N, D.scaling.tokensPerParam);
  const route = moeRoute(ROUTER.slice(0, D.moe.experts), D.moe.topK);
  return { b, route, models: MODELS.map(([name, N]) => ({ name, ...scalingBudget(N, D.scaling.tokensPerParam) })) };
}

// log-log: a power law is a straight line. The y axis has no numbers: only the falling shape is claimed.
function lawSvg(ctx, info, f) {
  const [W, L, R, T, B] = [420, 50, 404, 16, 190];
  const [lo, hi] = [18, 23];
  const X = (e) => L + ((e - lo) / (hi - lo)) * (R - L);
  const svg = svgRoot(W, 250, "Test loss falls as a straight line against compute on log axes; three model sizes sit on the line.");
  svg.append(s("line", { x1: L, y1: B, x2: R, y2: B, class: "u5-axis" }), s("line", { x1: L, y1: T, x2: L, y2: B, class: "u5-axis" }));
  for (let e = lo; e <= hi; e++) svg.append(s("text", { x: X(e), y: B + 16, "text-anchor": "middle", class: "u5-sub" }, `10^${e}`));
  svg.append(s("text", { x: (L + R) / 2, y: B + 36, "text-anchor": "middle", class: "u5-sub" }, "training compute C (operations, log scale)"), s("text", { x: 14, y: (T + B) / 2, class: "u5-sub", transform: `rotate(-90 14 ${(T + B) / 2})`, "text-anchor": "middle" }, "test loss (shape only)"));
  const Y = (e) => T + 14 + ((e - lo) / (hi - lo)) * (B - T - 36);
  const line = s("line", { x1: X(lo), y1: Y(lo), x2: X(hi), y2: Y(hi), class: "u5-curve" });
  svg.append(line);
  const dots = f.models.map((m) => {
    const e = Math.log10(m.C);
    const g = s("g", { class: "u5-g u5-mark", "data-hue": "train" }, s("circle", { cx: X(e), cy: Y(e), r: 5 }), s("text", { x: X(e), y: Y(e) - 12, "text-anchor": "middle", class: "u5-t" }, m.name));
    svg.append(g);
    return g;
  });
  if (info.animate) {
    info.later(() => {
      ctx.motion.draw(line, { dur: 520 });
      dots.forEach((g, i) => ctx.motion.animate(g, [{ opacity: 0, transform: "scale(0.6)" }], { dur: 300, delay: 520 + ctx.motion.stagger(i, 300) }));
    });
  }
  return frame("Scaling law, log-log", svg);
}

/** states for beats 0..5. */
export function scalingStates() {
  const f = scalingFacts();
  const { b, route } = f;
  const mx = Math.log10(b.C);
  const logBar = (id, label, v, unit) => ({ id, label, value: Math.log10(v), max: mx, text: `${sci(v)} ${unit}`.trim(), fmt: (x) => `${sci(10 ** x)} ${unit}`.trim() });
  const expert = (i) => {
    const on = route.chosen.includes(i);
    return { t: `expert ${i + 1}`, sub: on ? `gate ${fmt(route.probs[i], 2)}` : "idle", cls: on ? "is-win" : "is-off", hue: on ? "train" : "frozen" };
  };
  const chips = (list, cls = "is-on") => list.map((t) => ({ t, cls }));
  return [
    {
      rows: [{ el: (ctx, info) => lawSvg(ctx, info, f) }],
      note: `Models of ${f.models.map((m) => sci(m.N, 0)).join(", ")} parameters, each trained with ${n(D.scaling.tokensPerParam)} tokens per parameter, use ${f.models.map((m) => sci(m.C, 1)).join(", ")} operations.`,
    },
    {
      rows: [
        {
          label: `Budget for N = ${sci(b.N, 0)}: D = ${n(D.scaling.tokensPerParam)} N, C ≈ 6 N D (log scale)`,
          bars: [logBar("N", "Parameters N", b.N, "parameters"), logBar("D", "Training tokens D", b.D, "tokens"), logBar("C", "Training compute C", b.C, "operations")],
        },
      ],
      note: `6 × ${sci(b.N, 0)} × ${sci(b.D, 1)} = ${sci(b.C)} operations.`,
    },
    {
      legend: LEGEND,
      rows: [
        { label: "One token: the router picks the top 2 of 8 experts", chips: [{ t: "token", cls: "is-new" }, { t: "router", sub: "softmax over 8 scores", cls: "is-on" }] },
        { chips: Array.from({ length: D.moe.experts }, (_, i) => expert(i)) },
        {
          bars: [
            { id: "run", label: "Expert weights that run", value: D.moe.topK, max: D.moe.experts, text: `${n(D.moe.topK)} of ${n(D.moe.experts)} = ${pc(route.share)}`, fmt: (x) => `${n(x)} of ${n(D.moe.experts)}` },
            { id: "mem", label: "Expert weights in memory", value: D.moe.experts, max: D.moe.experts, text: `${n(D.moe.experts)} of ${n(D.moe.experts)} = 100%`, fmt: undefined },
          ],
        },
      ],
    },
    {
      rows: [
        { label: "Each modality has its own front end", chips: ["text → tokens", "image → patches", "audio → frames", "video → frames"].map((t) => ({ t, cls: "is-on" })) },
        { label: "One shared Transformer backbone, one output", chips: [{ t: "shared backbone", sub: "all tokens together", cls: "is-win" }] },
      ],
    },
    {
      rows: [
        { label: "Each idea reduces one cost", chips: [{ t: "FlashAttention", sub: "attention memory traffic", cls: "is-on" }, { t: "grouped-query attention", sub: "KV cache size", cls: "is-on" }, { t: "KV cache", sub: "recomputing earlier keys and values", cls: "is-on" }, { t: "quantisation", sub: "weight memory", cls: "is-on" }] },
      ],
    },
    {
      rows: [
        { label: "A practical system, not a single model", chips: [{ t: "model", cls: "is-win" }, ...chips(["retrieval", "tools", "memory", "approval gate"])] },
        { label: "Names change quickly", chips: chips(["learn the families and ideas, not the list"], "is-new") },
      ],
    },
  ];
}

export const scalingFigure = rowsFigure(() => scalingStates());
