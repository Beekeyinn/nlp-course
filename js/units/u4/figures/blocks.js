// Row builders for Unit 4 figures. A row = { label?, hint?, el(ctx, { animate, later }) } for rowsFigure / steppedFigure.
// Colour = concept name c (q k v attn mask pos emb ctx grad ink), mapped to --c-* tokens; every colour sits beside a printed word.
import { h, s } from "../../../ui/dom.js";
import { fmt, fmtVec } from "../../../ui/format.js";

export const vec = (v, d = 4) => fmtVec(v, d);
const clamp = (x) => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

/** Matrix row. o: c, rows, cols, dec=4, heat (focusable roving grid), domain, div (diverging), tint, caption. Masked: -Infinity or null. NaN: shown as a dash. */
export const matRow = (label, M, o = {}) => ({
  label,
  hint: o.hint,
  el(ctx, a) {
    const host = h("div", { class: "u4-mat", "data-c": o.c });
    const opts = { decimals: o.dec ?? 4, caption: o.caption ?? label ?? "Matrix" };
    if (!o.div) opts.colorVar = o.c === "ink" ? "--ink" : `--c-${o.c ?? "attn"}`;
    if (o.rows) opts.rowLabels = o.rows;
    if (o.cols) opts.colLabels = o.cols;
    if (o.domain) opts.domain = o.domain;
    if (o.tint != null) opts.maxTint = o.tint;
    if (o.div) opts.diverging = true;
    (o.heat ? ctx.plots.heatmap : ctx.plots.matrixView)(host, M, opts);
    // rows fill one after another
    if (a.animate) a.later(() => host.querySelectorAll("tbody tr").forEach((tr, i) => ctx.motion.animate(tr, [{ opacity: 0 }], { dur: 320, ease: "--ease-out", delay: ctx.motion.stagger(i, 700) })));
    return host;
  },
});

/** Bars row. items { label, value, max=1, c, text, dec, off }; the bar grows and its number counts from 0. */
export const barsRow = (label, items, o = {}) => ({
  label,
  hint: o.hint,
  el(ctx, a) {
    const box = h("div", { class: "u1-bars u4-bars" });
    items.forEach((b, i) => {
      const f = clamp(b.value / (b.max ?? 1));
      const fill = h("span", { class: "u1-bf", style: `inline-size:${(f * 100).toFixed(1)}%` });
      const val = h("span", { class: "u1-bv" }, b.text ?? fmt(b.value, b.dec ?? 4));
      box.append(h("div", { class: `u1-bar${b.off ? " is-off" : ""}`, "data-c": b.c ?? o.c }, h("span", { class: "u1-bl" }, b.label), h("span", { class: "u1-bt", "aria-hidden": "true" }, fill), val));
      if (a.animate)
        a.later(() => {
          ctx.motion.animate(fill, [{ transform: "scaleX(0)" }], { dur: "--dur-beat", ease: "--ease-out", delay: ctx.motion.stagger(i, 500) });
          if (b.text == null) ctx.motion.tween(val, 0, b.value, { fmt: (n) => fmt(n, b.dec ?? 4), delay: ctx.motion.stagger(i, 500) });
        });
    });
    return box;
  },
});

/** One bar cut into shares. items { label, value, c }; the cuts add up to the whole (1).
 * Cut text = value only (a thin cut would clip a word); full label + value sit in the key below and in each cut's title. */
export const stackRow = (label, items, o = {}) => ({
  label,
  hint: o.hint,
  el(ctx, a) {
    const bar = h("div", { class: "u4-stack", role: "img", "aria-label": `${label ?? "Shares"}: ${items.map((x) => `${x.label} ${fmt(x.value)}`).join(", ")}` });
    items.forEach((x, i) => {
      const seg = h("span", { class: "u4-seg", "data-c": x.c ?? "attn", title: `${x.label} ${fmt(x.value)}`, style: `flex-grow:${Math.max(x.value, 0.0001)}` }, h("span", { class: "u4-seg-t", "aria-hidden": "true" }, fmt(x.value)));
      bar.append(seg);
      if (a.animate) a.later(() => ctx.motion.animate(seg, [{ opacity: 0, transform: "scaleX(0.6)" }], { dur: 320, ease: "--ease-out", delay: ctx.motion.stagger(i, 500) }));
    });
    const key = h("ul", { class: "u4-stack-key", "aria-hidden": "true" }, ...items.map((x) => h("li", { "data-c": x.c ?? "attn" }, h("i"), `${x.label} ${fmt(x.value)}`)));
    return h("div", { class: "u4-stackbox" }, bar, key);
  },
});

/** Number line. o: min, max, points [{ x, label, c }]. Markers fade in left to right. */
export const lineRow = (label, o) => ({
  label,
  hint: o.hint,
  el(ctx, a) {
    const span = o.max - o.min || 1;
    const box = h("div", { class: "u4-line", role: "img", "aria-label": `${label ?? "Number line"}: ${o.points.map((p) => `${p.label} at ${fmt(p.x)}`).join(", ")}` }, h("span", { class: "u4-track" }));
    o.points.forEach((p, i) => {
      const m = h("span", { class: "u4-mark", "data-c": p.c, style: `inset-inline-start:${(100 * (p.x - o.min)) / span}%` }, h("span", { class: "u4-mark-t" }, p.label));
      box.append(m);
      if (a.animate) a.later(() => ctx.motion.animate(m, [{ opacity: 0 }], { dur: 320, ease: "--ease-out", delay: ctx.motion.stagger(i, 500) }));
    });
    box.append(h("span", { class: "u4-end u4-end-lo" }, fmt(o.min, 0)), h("span", { class: "u4-end u4-end-hi" }, fmt(o.max, 0)));
    return box;
  },
});

/**
 * Arcs between tokens. o: layout "line" (arcs above one row) | "cols" (left tokens to right tokens), left [{ t, c? }], right [{ t, c? }] (cols),
 * links [{ from, to, w (0..1), c? }], aria. Width = weight; arcs are drawn one after another.
 */
export const arcsRow = (label, o) => ({
  label,
  hint: o.hint,
  el(ctx, a) {
    const cols = o.layout === "cols";
    const L = o.left;
    const R = cols ? o.right : o.left;
    const W = cols ? 360 : Math.max(280, 70 * L.length);
    const H = cols ? 30 + 40 * Math.max(L.length, R.length) : 130;
    const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "u4-svg", role: "img", "aria-label": o.aria ?? label ?? "Links between tokens" });
    const pos = (side, i) => (cols ? [side === "L" ? 110 : W - 110, 24 + 40 * i] : [(W / (L.length + 1)) * (i + 1), H - 22]);
    const links = (o.links ?? []).map((k, n) => {
      const [x1, y1] = pos("L", k.from);
      const [x2, y2] = pos(cols ? "R" : "L", k.to);
      const lift = cols ? 0 : Math.min(95, 18 + Math.abs(x2 - x1) * 0.45);
      const d = cols ? `M${x1} ${y1} C${x1 + 90} ${y1} ${x2 - 90} ${y2} ${x2} ${y2}` : `M${x1} ${y1 - 14} Q${(x1 + x2) / 2} ${y1 - 14 - lift * 2} ${x2} ${y2 - 14}`;
      return s("path", { d, class: "u4-arc", "data-c": k.c ?? "attn", fill: "none", "stroke-width": (1 + 8 * clamp(k.w ?? 1)).toFixed(2), "data-n": n });
    });
    svg.append(...links);
    const tok = (side, list) =>
      list.forEach((t, i) => {
        const [x, y] = pos(side, i);
        const dot = t.c ? s("circle", { cx: cols ? (side === "L" ? x + 8 : x - 8) : x, cy: cols ? y : y - 14, r: 5, class: "u4-dot", "data-c": t.c }) : null;
        svg.append(s("text", { x: cols ? (side === "L" ? x - 6 : x + 6) : x, y: cols ? y + 4 : y + 6, "text-anchor": cols ? (side === "L" ? "end" : "start") : "middle", class: "u4-tok" }, t.t));
        if (dot) svg.append(dot);
      });
    tok("L", L);
    if (cols) tok("R", R);
    if (a.animate) a.later(() => links.forEach((p, i) => ctx.motion.draw(p, { delay: ctx.motion.stagger(i, 700) })));
    return h("div", { class: "u4-svgwrap" }, svg);
  },
});

/** Histogram bars. bins [[x, density]]; lo, hi: the x range; c colour. */
export const histRow = (label, bins, o = {}) => ({
  label,
  hint: o.hint,
  el(ctx, a) {
    const [W, H] = [360, 90];
    const top = Math.max(...bins.map((b) => b[1])) || 1;
    const bw = W / bins.length;
    const svg = s("svg", { viewBox: `0 0 ${W} ${H + 18}`, class: "u4-svg", role: "img", "aria-label": o.aria ?? label ?? "Histogram" });
    const rects = bins.map((b, i) => s("rect", { x: i * bw + 1, y: H - (b[1] / top) * H, width: bw - 2, height: (b[1] / top) * H, class: "u4-hist", "data-c": o.c ?? "ink" }));
    svg.append(...rects, s("line", { x1: 0, x2: W, y1: H, y2: H, class: "u4-axis" }), s("text", { x: 0, y: H + 14, class: "u4-tick" }, fmt(o.lo, 0)), s("text", { x: W / 2, y: H + 14, "text-anchor": "middle", class: "u4-tick" }, "0"), s("text", { x: W, y: H + 14, "text-anchor": "end", class: "u4-tick" }, fmt(o.hi, 0)));
    if (a.animate) a.later(() => rects.forEach((r, i) => ctx.motion.animate(r, [{ transform: "scaleY(0)", transformOrigin: `0 ${H}px` }], { dur: 360, ease: "--ease-out", delay: ctx.motion.stagger(i, 500) })));
    return h("div", { class: "u4-svgwrap" }, svg);
  },
});

/** Plain sentence row (no figure motion). */
export const textRow = (label, text) => ({ label, el: () => h("p", { class: "u4-say" }, text) });

export const chipRow = (label, chips, o = {}) => ({ label, hint: o.hint, chips });
export const arrow = { t: "→", cls: "is-off" };
/** Chips joined by arrows. */
export const chain = (items) => items.flatMap((c, i) => (i ? [arrow, c] : [c]));
