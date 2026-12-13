// SVG scenes from item lists. item { t, k, hue?, cls?, from? }, t = box circ line text gate meter scale; keys "sc:" never meet chip keys.
// Motion diffs keys vs previous scene: new arrives, changed pops, gate fills, meter grows. None on init or Reduced. Hue: css/pages/u3.css.
import { h, s, uid } from "../../../ui/dom.js";
import { scrollRegion } from "../../../ui/forms.js";
import { gateColor } from "../../../modules/lstm/util.js";
import { legendEl, rowsFigure } from "../../u1/figures/rows.js";

export { gateColor, legendEl };

// ---- item constructors ----
export const box = (k, x, y, w, h, text, o = {}) => ({ t: "box", k, x, y, w, h, text, ...o });
export const circ = (k, cx, cy, r, text, o = {}) => ({ t: "circ", k, cx, cy, r, text, ...o });
/** pts [[x, y], ...]; arrow default on; lab { x, y, text, anchor? } prints a label. */
export const line = (k, pts, o = {}) => ({ t: "line", k, pts, arrow: true, ...o });
export const txt = (k, x, y, text, o = {}) => ({ t: "text", k, x, y, text, ...o });
/** v undefined: valve not computed yet. axis "h": belt flows right (closed = bar across it); "v": pipe flows down. */
export const gate = (k, cx, cy, v, o = {}) => ({ t: "gate", k, cx, cy, v, ...o });
export const meter = (k, x, y, w, frac, o = {}) => ({ t: "meter", k, x, y, w, frac, ...o });
export const scale = (k, x, y, w) => ({ t: "scale", k, x, y, w });
/** Bracket arc over words: from x1 up by lift, across, down to x2. */
export const arc = (k, x1, x2, y, lift, o = {}) => line(k, [[x1, y], [x1, y - lift], [x2, y - lift], [x2, y]], o);
export const scene = (w, h, name, items) => ({ w, h, name, items });

/** Segment a to b shortened by ra at the start and rb at the end (so a line stops at a circle's rim). */
export const seg = (a, b, ra, rb) => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  return [[a[0] + ux * ra, a[1] + uy * ra], [b[0] - ux * rb, b[1] - uy * rb]];
};
/** Point at fraction t from p to q. */
export const at = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

const LH = 16;
const clamp01 = (v) => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
const lines = (t) => (t === undefined || t === null || t === "" ? [] : String(t).split("\n"));

/** Valve bar angle in degrees: closed = across the flow, open = along it. */
export const valveAngle = (v, axis = "h") => (Number.isFinite(v) ? (axis === "v" ? 90 * (1 - v) : 90 * v) : 45);

// arrowhead triangle at the end of a polyline, pointing along its last segment
function head(pts, size = 9) {
  const [a, b] = [pts.at(-2), pts.at(-1)];
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  const [bx, by] = [b[0] - ux * size, b[1] - uy * size];
  return `${b[0]},${b[1]} ${bx - uy * size * 0.5},${by + ux * size * 0.5} ${bx + uy * size * 0.5},${by - ux * size * 0.5}`;
}

// text block centred on (cx, cy): main lines, then muted sub lines
function block(g, cx, cy, i) {
  const all = [...lines(i.text).map((t) => [t, "u3-t"]), ...lines(i.sub).map((t) => [t, "u3-t u3-sub"])];
  const y0 = cy - ((all.length - 1) * LH) / 2 + 5;
  all.forEach(([t, c], n) => g.append(s("text", { x: cx, y: y0 + n * LH, "text-anchor": "middle", class: c }, t)));
}

function itemEl(i) {
  const g = s("g", { class: `u3-it u3-${i.t} ${i.cls ?? ""}`.trim(), "data-k": `sc:${i.k}`, "data-hue": i.hue });
  if (i.t === "box") {
    g.append(s("rect", { x: i.x, y: i.y, width: i.w, height: i.h, rx: i.r ?? 6 }));
    block(g, i.x + i.w / 2, i.y + i.h / 2, i);
  } else if (i.t === "circ") {
    g.append(s("circle", { cx: i.cx, cy: i.cy, r: i.r }));
    block(g, i.cx, i.cy, i);
  } else if (i.t === "line") {
    g.append(s("path", { d: i.pts.map((p, n) => `${n ? "L" : "M"}${p[0]} ${p[1]}`).join(" "), style: i.sw ? `stroke-width:${i.sw}px` : null }));
    if (i.arrow) g.append(s("polygon", { points: head(i.pts, i.sw ? Math.max(9, i.sw * 2.4) : 9), class: "u3-head" }));
    if (i.lab) g.append(s("text", { x: i.lab.x, y: i.lab.y, "text-anchor": i.lab.anchor ?? "middle", class: "u3-t u3-sub" }, i.lab.text));
  } else if (i.t === "text") {
    g.append(s("text", { x: i.x, y: i.y, "text-anchor": i.anchor ?? "start", class: `u3-t${i.muted ? " u3-sub" : ""}` }, i.text));
  } else if (i.t === "gate") {
    const set = Number.isFinite(i.v);
    g.append(
      s("circle", { cx: i.cx, cy: i.cy, r: 17, class: "u3-ring", style: set ? `fill:${gateColor(i.v)}` : null }),
      s("line", { x1: i.cx, y1: i.cy - 11, x2: i.cx, y2: i.cy + 11, class: "u3-vbar", style: `transform:rotate(${valveAngle(i.v, i.axis)}deg)` }),
      s("circle", { cx: i.cx, cy: i.cy, r: 3, class: "u3-hub" }),
    );
  } else if (i.t === "meter") {
    const hgt = i.h ?? 14;
    g.append(s("rect", { x: i.x, y: i.y, width: i.w, height: hgt, rx: 3, class: "u3-track" }), s("rect", { x: i.x, y: i.y, width: Math.max(0, i.w * clamp01(i.frac)), height: hgt, rx: 3, class: "u3-fill" }));
  } else if (i.t === "scale") {
    const id = uid("u3-scale");
    g.append(
      s("linearGradient", { id }, s("stop", { offset: "0", style: "stop-color:var(--c-gate-lo)" }), s("stop", { offset: "1", style: "stop-color:var(--c-gate-hi)" })),
      s("rect", { x: i.x, y: i.y, width: i.w, height: 10, rx: 5, class: "u3-scalebar", style: `fill:url(#${id})` }),
      s("text", { x: i.x, y: i.y + 26, "text-anchor": "start", class: "u3-t u3-sub" }, "closed (0)"),
      s("text", { x: i.x + i.w, y: i.y + 26, "text-anchor": "end", class: "u3-t u3-sub" }, "open (1)"),
    );
  }
  return g;
}

/** The scene as an element: svg inside a sideways-scrolling frame (below 80% of its drawn width it scrolls, text never shrinks). */
export function sceneEl(spec) {
  const svg = s("svg", { viewBox: `0 0 ${spec.w} ${spec.h}`, class: "u1-svg u3-svg", role: "img", "aria-label": spec.name }, ...spec.items.map(itemEl));
  svg.style.setProperty("--w", spec.w);
  return scrollRegion("Drawing", svg);
}

// what counts as "changed": printed values and look, never geometry (a moved item glides through FLIP instead)
const sigOf = (i) => JSON.stringify([i.text, i.sub, i.v, i.frac, i.cls, i.hue, i.lab?.text, i.pts?.length]);

/**
 * Animate what differs from prev (a scene or null). root = the sceneEl(spec) element, attached. Skips an item that FLIP is already moving.
 * New: line draws, `from` glides in, others pop in; staggered, capped. Changed: gate fills and its bar turns, meter grows, others pop.
 */
export function playScene(root, spec, ctx, prev) {
  const m = ctx.motion;
  if (!m.live()) return;
  const was = new Map((prev?.items ?? []).map((i) => [i.k, i]));
  const by = new Map(spec.items.map((i) => [i.k, i]));
  const AT = { dur: "--dur-beat", ease: "--ease-in-out" };
  let n = 0;
  for (const el of root.querySelectorAll("[data-k^='sc:']")) {
    const i = by.get(el.dataset.k.slice(3));
    if (!i) continue;
    const p = was.get(i.k);
    if (!p) {
      const delay = m.stagger(n++, 600);
      if (i.t === "line") {
        m.draw(el.querySelector("path"), { dur: 420, delay });
        const tip = el.querySelector("polygon");
        if (tip) m.animate(tip, [{ opacity: 0 }], { dur: 200, delay: delay + 380 });
      } else if (i.from) m.animate(el, [{ opacity: 0, transform: `translate(${i.from[0]}px, ${i.from[1]}px)` }], { ...AT, dur: 520, delay });
      else m.animate(el, [{ opacity: 0, transform: "scale(0.88)" }], { dur: 300, ease: "--ease-out", delay });
    } else if (sigOf(p) !== sigOf(i) && !el.getAnimations?.().length) {
      if (i.t === "gate") {
        m.animate(el.querySelector(".u3-ring"), [{ fill: Number.isFinite(p.v) ? gateColor(p.v) : "var(--surface-sunk)" }], AT);
        m.animate(el.querySelector(".u3-vbar"), [{ transform: `rotate(${valveAngle(p.v, p.axis)}deg)` }], AT);
      } else if (i.t === "meter") {
        const f = clamp01(i.frac);
        m.animate(el.querySelector(".u3-fill"), [{ transform: `scaleX(${f > 0 ? clamp01(p.frac) / f : 0})` }], { dur: "--dur-beat", ease: "--ease-out" });
      } else m.animate(el, [{ transform: "scale(1.12)" }], { dur: 320, ease: "--ease-out" });
    }
  }
}

/** Draw a scene into vis (stepper pictures). animate: play the diff against prevScene. */
export function sceneInto(vis, spec, ctx, { animate = false, prev = null, legend = null } = {}) {
  const m = animate && ctx.motion.live() ? ctx.motion : null;
  const before = m?.snap(vis);
  const el = sceneEl(spec);
  vis.replaceChildren(...[el, legend && legendEl(legend)].filter(Boolean));
  if (m) {
    m.flip(vis, before);
    playScene(el, spec, ctx, prev);
  }
}

/** Row entry for a scene inside a rows state. renderRows hands el(ctx, { animate, later, prev }): prev = the previous state object. */
export const sceneRow = (spec) => ({
  el(ctx, info) {
    const el = sceneEl(spec);
    info?.later(() => playScene(el, spec, ctx, info.prev?.scene ?? null));
    return el;
  },
});

/** State with a scene on top. extra: { rows?, note?, legend? }; the state keeps the scene so the next state can diff against it. */
export const sceneState = (spec, extra = {}) => ({ ...extra, scene: spec, rows: [sceneRow(spec), ...(extra.rows ?? [])] });

/** Row with a line plot (ctx.plots.linePlot: series [{ name, points, colorVar, dash? }]); on a state change the curves draw themselves. */
export const plotRow = (series, opts, label) => ({
  label,
  el(ctx, info) {
    const d = h("div");
    ctx.plots.linePlot(d, series, opts);
    info?.later(() => d.querySelectorAll(".series").forEach((l, k) => ctx.motion.draw(l, { dur: 520, delay: ctx.motion.stagger(k, 300) })));
    return d;
  },
});

/** Figure over scene states: build(ctx) -> states[] (numbers computed at mount). */
export const sceneFigure = (build) => rowsFigure(build);

/** Stepper figure that draws step.scene (step.legend optional) above its transport. */
export const sceneDraw = (vis, st, _i, ctx, { animate, prev }) => sceneInto(vis, st.scene, ctx, { animate, prev: prev?.scene ?? null, legend: st.legend });
