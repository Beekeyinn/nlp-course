// Small plot helpers: heatmap, matrixView, barChart, linePlot, vectorPlot2D. DOM touched only inside calls.
import { minMax } from "../core/num.js";
import { cssColor, h, s, uid, watchOverflow } from "./dom.js";
import { fmt } from "./format.js";
import { theme } from "./env.js";

/** Site-wide diverging convention: below zero = SCALE.neg (cool blue), above zero = SCALE.pos (warm vermilion), zero = blank surface. */
export const SCALE = { neg: "--c-scale-neg", pos: "--c-scale-pos" };

const LABEL_FLOOR = 4.5; // WCAG 1.4.3 text contrast for any cell label

// ---- colour resolution (needed to pick a readable label colour per cell) ----

const rgbCache = new Map();

// Resolve any CSS colour to [r,g,b] under the current theme.
function rgbOf(css) {
  const key = `${theme.get()}|${css}`;
  if (!rgbCache.has(key)) {
    const probe = h("span", { style: `color:${css};display:none` });
    document.body.append(probe);
    const [r, g, b] = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
    probe.remove();
    rgbCache.set(key, [r, g, b]);
  }
  return rgbCache.get(key);
}

function lum([r, g, b]) {
  const f = (c) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** cellPaint(cssVar, t in [0,1]) -> { bg, fg, ratio, chip }. fg = ink or surface, whichever reads better on bg. */
// chip=true: even the better fg is under 4.5:1 (mid tints). Put the label in a solid .cell-chip (paintCell does) so it still passes.
export function cellPaint(cssVar, t) {
  const surface = rgbOf("var(--surface)");
  const c = rgbOf(cssColor(cssVar));
  const k = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
  const m = surface.map((v, i) => Math.round(v * (1 - k) + c[i] * k));
  const ink = rgbOf("var(--ink)");
  const [ci, cs] = [contrast(m, ink), contrast(m, surface)];
  const ratio = Math.max(ci, cs);
  return { bg: `rgb(${m.join(",")})`, fg: ci >= cs ? "var(--ink)" : "var(--surface)", ratio, chip: ratio < LABEL_FLOOR };
}

/** Paint a cell element and set its label so it passes 4.5:1. label null: paint only. Returns the cellPaint result. */
export function paintCell(el, cssVar, t, label = null) {
  const p = cellPaint(cssVar, t);
  el.style.background = p.bg;
  el.style.color = p.chip ? "var(--ink)" : p.fg;
  if (label != null) el.replaceChildren(p.chip ? h("span", { class: "cell-chip" }, label) : String(label));
  return p;
}

// Re-run draw() when the theme flips (cell colours are baked at draw time).
const redraws = new Set();
let themeHooked = false;
function onTheme(el, draw) {
  if (!themeHooked) {
    themeHooked = true;
    theme.onChange(() => redraws.forEach((r) => r()));
  }
  const r = () => (el.isConnected ? draw() : redraws.delete(r));
  redraws.add(r);
  return () => redraws.delete(r);
}

const emptyNote = () => h("p", { class: "plot-empty" }, "No data to show.");

// Sideways-scroll frame: svg keeps a min width (css) instead of shrinking its text; focusable only when it overflows.
const plotFrame = (svg, name) => watchOverflow(h("div", { class: "plot-scroll" }, svg), name);

// ---- heatmap / matrixView ----

function grid(el, M0, o0, kind) {
  let M = M0;
  let o = o0;
  let cur = [0, 0];
  const live = kind === "heat"; // heatmap: grid with roving focus. matrixView: static table, no tab stops.
  const table = h("table", { class: `grid grid-${kind}`, role: live ? "grid" : "table" });
  const empty = Object.assign(emptyNote(), { hidden: true });
  const wrap = watchOverflow(h("div", { class: "grid-wrap" }, table), o0.caption ?? (live ? "Heatmap" : "Matrix"));
  el.replaceChildren(wrap, empty);

  const cells = () => [...table.querySelectorAll("td.cell")];
  const cellAt = (i, j) => table.querySelector(`td[data-i="${i}"][data-j="${j}"]`);

  function draw() {
    const usable = Array.isArray(M) && M.length > 0 && Array.isArray(M[0]) && M[0].length > 0;
    wrap.hidden = !usable;
    empty.hidden = usable;
    if (!usable) {
      table.replaceChildren();
      return;
    }
    const had = live && table.contains(document.activeElement);
    const { rowLabels, colLabels, decimals = kind === "matrix" ? 4 : 2, maxTint = 1 } = o;
    let { colorVar = "--c-attn", negVar } = o;
    if (o.diverging && o.colorVar === undefined) colorVar = SCALE.pos;
    if (negVar === true || (o.diverging && negVar === undefined)) negVar = SCALE.neg;
    const mm = minMax(M.flat());
    const hi0 = Math.max(Number.isFinite(mm.max) ? mm.max : 0, 0);
    const lo0 = Math.min(Number.isFinite(mm.min) ? mm.min : 0, 0);
    const absMax = Math.max(Math.abs(hi0), Math.abs(lo0)) || 1;
    const [lo, hi] = o.domain ?? (negVar ? [-absMax, absMax] : [lo0, hi0 || 1]);

    table.setAttribute("aria-label", o.caption ?? "Matrix of values");
    table.replaceChildren(
      ...[
        o.caption ? h("caption", { class: "sr-only" }, o.caption) : null,
        colLabels
          ? h("thead", {}, h("tr", {}, rowLabels ? h("td", { class: "corner" }) : null, ...colLabels.map((c) => h("th", { scope: "col" }, c))))
          : null,
      ].filter(Boolean),
      h(
        "tbody",
        {},
        ...M.map((row, i) =>
          h(
            "tr",
            {},
            rowLabels ? h("th", { scope: "row" }, rowLabels[i]) : null,
            ...row.map((v, j) => {
              const masked = v === null || v === -Infinity;
              const finite = typeof v === "number" && Number.isFinite(v);
              const td = h("td", {
                role: live ? "gridcell" : null,
                class: masked ? "cell is-masked" : finite ? "cell" : "cell is-na",
                "data-i": i,
                "data-j": j,
                tabindex: live ? (i === cur[0] && j === cur[1] ? "0" : "-1") : null,
              });
              if (masked) td.append(h("span", { class: "cell-chip" }, "−∞"), h("span", { class: "sr-only" }, " (masked)"));
              else if (!finite) td.textContent = fmt(v, decimals); // NaN / +Infinity: shown as text, never painted
              else {
                const neg = negVar && v < 0;
                const span = Math.max(Math.abs(hi), Math.abs(lo));
                const t = negVar ? Math.abs(v) / (span || 1) : hi === lo ? 0.5 : (v - lo) / (hi - lo);
                paintCell(td, neg ? negVar : colorVar, Math.max(0, Math.min(1, t)) * maxTint, fmt(v, decimals));
              }
              return td;
            }),
          ),
        ),
      ),
    );
    if (had) cellAt(...cur)?.focus();
  }

  const hover = (td) => {
    if (!td) return o.onHover?.(null, null, null);
    cur = [Number(td.dataset.i), Number(td.dataset.j)];
    o.onHover?.(cur[0], cur[1], M[cur[0]][cur[1]]);
  };
  table.addEventListener("pointerover", (e) => e.target.closest("td.cell") && hover(e.target.closest("td.cell")));
  table.addEventListener("pointerleave", () => hover(null));
  if (live) {
    table.addEventListener("focusin", (e) => e.target.matches("td.cell") && hover(e.target));
    table.addEventListener("focusout", () => hover(null));
    table.addEventListener("keydown", (e) => {
      const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      if (!d || !e.target.matches("td.cell")) return;
      const to = cellAt(Number(e.target.dataset.i) + d[0], Number(e.target.dataset.j) + d[1]);
      if (!to) return;
      cells().forEach((c) => c.setAttribute("tabindex", "-1"));
      to.setAttribute("tabindex", "0");
      to.focus();
      e.preventDefault();
    });
  }

  draw();
  const off = onTheme(el, draw);
  return {
    /** Redraw with new data (same focus cell kept); opts merge over the originals. [] or [[]] shows "No data to show." */
    update(next, opts) {
      M = next;
      if (opts) o = { ...o, ...opts };
      cur = [Math.max(0, Math.min(cur[0], (M?.length ?? 1) - 1)), Math.max(0, Math.min(cur[1], (M?.[0]?.length ?? 1) - 1))];
      draw();
    },
    destroy: off,
  };
}

/** heatmap(el, M, {rowLabels, colLabels, colorVar="--c-attn", negVar, diverging, domain, decimals=2, caption, maxTint, onHover(i,j,v)}). */
// Returns {update(M, opts), destroy()}. null / -Infinity cells render masked on a solid chip. diverging: true = SCALE.neg below zero, SCALE.pos above.
export const heatmap = (el, M, o = {}) => grid(el, M, o, "heat");

/** matrixView(el, M, {colorVar, decimals=4, rowLabels, colLabels, ...}): bracketed matrix, entries tinted lightly (maxTint .35). */
// role=table, no tab stops (a static readout). Same options and return as heatmap.
export const matrixView = (el, M, o = {}) => grid(el, M, { maxTint: 0.35, ...o }, "matrix");

// ---- svg charts ----

function niceTicks(lo, hi, n = 5) {
  const raw = (hi - lo || 1) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((x) => x >= raw);
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
  return out;
}

function chartSvg(W, H, label) {
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, class: "plot", role: "img", "aria-label": label });
  svg.style.setProperty("--w", W);
  return svg;
}

/** barChart(el, values, {labels, colorVar="--c-attn", colorVars, domain, decimals=3, title}) -> {update(values, opts)}. */
// Non-finite value: zero-height bar labelled with its fmt (an em dash). Empty values: "No data to show."
export function barChart(el, values0, o0 = {}) {
  function draw(values, o) {
    if (!values?.length) return el.replaceChildren(emptyNote());
    const { labels = values.map((_, i) => String(i + 1)), colorVar = "--c-attn", colorVars, decimals = 3, title = "Bar chart" } = o;
    const safe = values.map((v) => (Number.isFinite(v) ? v : 0));
    const slot = 64;
    const [W, H, mt, mb] = [Math.max(240, values.length * slot + 32), 220, 28, 40];
    const mm = minMax(safe);
    const lo = o.domain?.[0] ?? Math.min(0, mm.min);
    const hi = o.domain?.[1] ?? (Math.max(0, mm.max) || 1);
    const span = hi - lo || 1;
    const y = (v) => mt + (H - mt - mb) * (1 - (Math.max(lo, Math.min(hi, v)) - lo) / span);
    const svg = chartSvg(W, H, `${title}: ${values.map((v, i) => `${labels[i]} ${fmt(v, decimals)}`).join(", ")}`);
    svg.append(s("line", { class: "axis", x1: 8, x2: W - 8, y1: y(0), y2: y(0) }));
    safe.forEach((v, i) => {
      const cx = 16 + slot * i + slot / 2;
      const top = Math.min(y(v), y(0));
      svg.append(
        s("rect", { x: cx - slot * 0.3, width: slot * 0.6, y: top, height: Math.abs(y(v) - y(0)), style: `fill:${cssColor(colorVars?.[i] ?? colorVar)}`, rx: 2 }),
        s("text", { class: "bar-val", x: cx, y: v >= 0 ? top - 6 : top + Math.abs(y(v) - y(0)) + 14, "text-anchor": "middle" }, fmt(values[i], decimals)),
        s("text", { class: "tick", x: cx, y: H - 14, "text-anchor": "middle" }, labels[i]),
      );
    });
    el.replaceChildren(plotFrame(svg, title));
  }
  let o = o0;
  draw(values0, o);
  return {
    update(values, opts) {
      if (opts) o = { ...o, ...opts };
      draw(values, o);
    },
  };
}

/** linePlot(el, [{name, points:[[x,y]], colorVar, dash?}], {xDomain, yDomain, xLabel, yLabel, title, marks:[{x,y,label,colorVar}]}). */
// Returns {update(series, opts)}. Non-finite points are dropped; no usable point: "No data to show."
export function linePlot(el, series0, o0 = {}) {
  function draw(series0b, o) {
    const ok = (p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]);
    const series = (series0b ?? []).map((r) => ({ ...r, points: (r.points ?? []).filter(ok) })).filter((r) => r.points.length);
    if (!series.length) return el.replaceChildren(emptyNote());
    const [W, H, ml, mr, mt, mb] = [520, 300, 52, 84, 16, 44];
    const pts = series.flatMap((r) => r.points);
    const xm = minMax(pts.map((p) => p[0]));
    const ym = minMax(pts.map((p) => p[1]));
    const [xl, xh] = o.xDomain ?? [xm.min, xm.max];
    const [yl, yh] = o.yDomain ?? [ym.min, ym.max];
    const X = (x) => ml + ((W - ml - mr) * (x - xl)) / (xh - xl || 1);
    const Y = (y) => mt + (H - mt - mb) * (1 - (y - yl) / (yh - yl || 1));
    const clip = uid("clip");
    const svg = chartSvg(W, H, `${o.title ?? "Line plot"}: ${series.map((r) => r.name).join(", ")}; x ${fmt(xl, 2)} to ${fmt(xh, 2)}, y ${fmt(yl, 2)} to ${fmt(yh, 2)}`);
    svg.append(s("clipPath", { id: clip }, s("rect", { x: ml, y: mt, width: W - ml - mr, height: H - mt - mb })));
    for (const t of niceTicks(yl, yh)) {
      svg.append(s("line", { class: "grid-line", x1: ml, x2: W - mr, y1: Y(t), y2: Y(t) }), s("text", { class: "tick", x: ml - 8, y: Y(t), "text-anchor": "end", "dominant-baseline": "middle" }, fmt(t, 2).replace(/\.?0+$/, "")));
    }
    for (const t of niceTicks(xl, xh)) {
      svg.append(s("text", { class: "tick", x: X(t), y: H - mb + 18, "text-anchor": "middle" }, fmt(t, 2).replace(/\.?0+$/, "")));
    }
    svg.append(s("line", { class: "axis", x1: ml, x2: W - mr, y1: H - mb, y2: H - mb }), s("line", { class: "axis", x1: ml, x2: ml, y1: mt, y2: H - mb }));
    if (o.xLabel) svg.append(s("text", { class: "axis-label", x: (ml + W - mr) / 2, y: H - 6, "text-anchor": "middle" }, o.xLabel));
    if (o.yLabel) svg.append(s("text", { class: "axis-label", transform: `translate(14 ${(mt + H - mb) / 2}) rotate(-90)`, "text-anchor": "middle" }, o.yLabel));
    for (const r of series) {
      const color = cssColor(r.colorVar);
      svg.append(s("polyline", { class: "series", points: r.points.map((p) => `${X(p[0])},${Y(p[1])}`).join(" "), style: `stroke:${color}`, "stroke-dasharray": r.dash ? "6 4" : null, "clip-path": `url(#${clip})` }));
      const end = r.points[r.points.length - 1];
      svg.append(s("text", { class: "series-name", x: X(end[0]) + 6, y: Y(end[1]), style: `fill:${color}`, "dominant-baseline": "middle" }, r.name));
    }
    for (const m of o.marks ?? []) {
      if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) continue;
      svg.append(s("circle", { cx: X(m.x), cy: Y(m.y), r: 5, style: `fill:${cssColor(m.colorVar)}`, class: "mark" }));
      if (m.label) svg.append(s("text", { class: "tick", x: X(m.x) + 8, y: Y(m.y) - 8 }, m.label));
    }
    el.replaceChildren(plotFrame(svg, o.title ?? "Line plot"));
  }
  let o = o0;
  draw(series0, o);
  return {
    update(series, opts) {
      if (opts) o = { ...o, ...opts };
      draw(series, o);
    },
  };
}

/** vectorPlot2D(el, [{id,x,y,label,colorVar,draggable=true}], {domain=[-4,4], step=0.1, onChange(id,{x,y},all), size=360}). */
// Returns {setVectors, vectors, destroy}. Move a tip: drag, click plot (moves active tip), or arrows (Shift x10).
// A polite status line says where a tip ended up (drag end, click, key press); never per pointermove.
export function vectorPlot2D(el, vectors0, { domain = [-4, 4], step = 0.1, onChange, size = 360 } = {}) {
  const fin = (x) => (Number.isFinite(x) ? x : 0);
  const clean = (list) => list.map((v) => ({ draggable: true, ...v, x: fin(v.x), y: fin(v.y) }));
  let vecs = clean(vectors0);
  let activeId = vecs.find((v) => v.draggable)?.id;
  const m = 28;
  const [lo, hi] = domain;
  const span = hi - lo || 1;
  const P = (x) => m + ((size - 2 * m) * (x - lo)) / span;
  const Q = (y) => size - m - ((size - 2 * m) * (y - lo)) / span;
  const snap = (x) => (Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x / step) * step)) : 0);
  const refs = new Map();
  const status = h("p", { class: "vp-status", role: "status", "aria-live": "polite" });
  let svg;

  const labelOf = (v) => `${v.label ?? v.id} (${fmt(v.x, 1)}, ${fmt(v.y, 1)})`;

  function place(v) {
    const r = refs.get(v.id);
    r.line.setAttribute("x2", P(v.x));
    r.line.setAttribute("y2", Q(v.y));
    r.text.setAttribute("x", P(v.x) + 10);
    r.text.setAttribute("y", Q(v.y) - 10);
    r.text.textContent = labelOf(v);
    r.handle.setAttribute("transform", `translate(${P(v.x)} ${Q(v.y)})`);
    r.handle.setAttribute("aria-label", `${labelOf(v)}. Arrow keys nudge by ${step}, Shift for ${step * 10}.`);
  }

  const announce = (v) => (status.textContent = `${labelOf(v)}.`);

  function move(v, x, y, say = true) {
    v.x = snap(x);
    v.y = snap(y);
    place(v);
    if (say) announce(v);
    onChange?.(v.id, { x: v.x, y: v.y }, vecs);
  }

  const toData = (e) => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [lo + ((p.x - m) * span) / (size - 2 * m), lo + ((size - m - p.y) * span) / (size - 2 * m)];
  };

  function build() {
    refs.clear();
    svg = s("svg", { viewBox: `0 0 ${size} ${size}`, class: "plot vp", role: "group", "aria-label": "2D vector plot" });
    svg.style.setProperty("--w", size);
    for (const t of niceTicks(lo, hi, 8)) {
      svg.append(
        s("line", { class: t === 0 ? "axis" : "grid-line", x1: P(t), x2: P(t), y1: m, y2: size - m }),
        s("line", { class: t === 0 ? "axis" : "grid-line", x1: m, x2: size - m, y1: Q(t), y2: Q(t) }),
      );
      if (t !== 0) svg.append(s("text", { class: "tick", x: P(t), y: Q(0) + 14, "text-anchor": "middle" }, String(t)));
    }
    for (const v of vecs) {
      const color = cssColor(v.colorVar);
      const mid = uid("vp-arrow");
      const line = s("line", { class: "vp-arrow", x1: P(0), y1: Q(0), "marker-end": `url(#${mid})`, style: `stroke:${color}` });
      const text = s("text", { class: "vp-label", style: `fill:${color}` });
      const handle = s(
        "g",
        { class: "vp-handle", tabindex: v.draggable ? "0" : null, role: v.draggable ? "group" : null, "aria-roledescription": v.draggable ? "draggable point" : null, style: `--vc:${color}` },
        s("circle", { r: 14, class: "vp-hit" }),
        s("circle", { r: 5, class: "vp-dot" }),
      );
      svg.append(
        s("defs", {}, s("marker", { id: mid, markerWidth: 9, markerHeight: 9, refX: 8, refY: 4.5, orient: "auto", markerUnits: "userSpaceOnUse" }, s("path", { d: "M0 0 9 4.5 0 9z", style: `fill:${color}` }))),
        line,
        text,
        handle,
      );
      refs.set(v.id, { line, text, handle });
      place(v);
      if (!v.draggable) continue;
      // drag ends on up, cancel, or lost capture (touch scroll takeover, tab switch); announce once
      const endDrag = () => {
        if (!handle.hasAttribute("data-drag")) return;
        handle.removeAttribute("data-drag");
        announce(v);
      };
      handle.addEventListener("pointerdown", (e) => {
        activeId = v.id;
        handle.setPointerCapture(e.pointerId);
        handle.dataset.drag = "";
        e.stopPropagation();
      });
      handle.addEventListener("pointermove", (e) => handle.hasAttribute("data-drag") && move(v, ...toData(e), false));
      handle.addEventListener("pointerup", endDrag);
      handle.addEventListener("pointercancel", endDrag);
      handle.addEventListener("lostpointercapture", endDrag);
      handle.addEventListener("focus", () => (activeId = v.id));
      handle.addEventListener("keydown", (e) => {
        const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
        if (!d) return;
        const k = step * (e.shiftKey ? 10 : 1);
        move(v, v.x + d[0] * k, v.y + d[1] * k);
        e.preventDefault();
      });
    }
    svg.addEventListener("click", (e) => {
      if (e.target.closest(".vp-handle")) return;
      const v = vecs.find((x) => x.id === activeId);
      if (v) move(v, ...toData(e));
    });
    el.replaceChildren(plotFrame(svg, "2D vector plot"), status);
  }

  build();
  return {
    setVectors(next) {
      vecs = clean(next);
      if (!vecs.some((v) => v.id === activeId)) activeId = vecs.find((v) => v.draggable)?.id;
      build();
    },
    get vectors() {
      return vecs;
    },
    destroy: () => el.replaceChildren(),
  };
}
