// Unit 8 figure engine: state -> DOM, keyed. Kept chips slide, new ones arrive, changed pop, bars grow, numbers count.
// End state drawn at once; motion only on a later state change, never in Reduced motion.

// state { note?, legend?, rows }. row { label?, hint?, chips | bars | grid | el }.

// chip { t, sub?, cls?, id? }. cls: is-cand is-ref is-match is-miss is-clip is-on is-off is-new is-win.
// bar { id?, label, value, max?, text?, fmt?, ticks?, cls? }. grid { id?, caption, head?, rows }; cell = text | { t, sub?, cls?, order?, pi? }.

// row.after(motion, body) runs once the state is attached and animating (pi = a cell's path index).

// row.el(ctx, { animate, later(fn) }) -> Element for anything else. later(fn) runs once the state is attached.
import { h } from "../../../ui/dom.js";
import { controls, numField, scrollRegion, textField } from "../../../ui/forms.js";
import { fmt } from "../../../ui/format.js";
import { dataflowFigure, stepperFigure } from "../../../ui/pane.js";

const AT = { dur: "--dur-beat", ease: "--ease-out" };
const clamp01 = (x) => Math.max(0, Math.min(1, x));

/** bar spec: value on 0..max; the number counts live. text overrides the number (then no count). */
export const bar = (label, value, o = {}) => {
  const d = o.d ?? 4;
  return { id: o.id ?? label, label, value, max: o.max ?? 1, text: o.text ?? fmt(value, d), fmt: o.text ? undefined : (n) => fmt(n, d), ticks: o.ticks, cls: o.cls };
};

export const chip = (t, cls, sub, id) => ({ t, cls, sub, id });

/** Colour key. Every swatch has its word: colour never stands alone. */
export const legendEl = (items) =>
  h("ul", { class: "u8-legend", "aria-label": "Colour key" }, ...items.map((i) => h("li", {}, h("span", { class: `u8-sw ${i.cls ?? ""}`.trim(), "aria-hidden": "true" }), i.t)));

const chipEl = (c, key) => h("span", { class: `u8-chip ${c.cls ?? ""}`.trim(), title: c.title, "data-k": key }, h("span", { class: "u8-t" }, c.t), c.sub != null && c.sub !== "" ? h("span", { class: "u8-sub" }, c.sub) : null);

const barEl = (b, key, f) =>
  h(
    "div",
    { class: `u8-bar ${b.cls ?? ""}`.trim(), "data-bk": key },
    h("span", { class: "u8-bl" }, b.label),
    h(
      "span",
      { class: "u8-bt", "aria-hidden": "true" },
      h("span", { class: "u8-bf", style: `inline-size:${(f * 100).toFixed(1)}%` }),
      ...(b.ticks ?? []).map((t) => h("span", { class: "u8-tick", style: `inset-inline-start:${(clamp01(t.at / b.max) * 100).toFixed(1)}%`, title: t.label })),
    ),
    h("span", { class: "u8-bv" }, b.text),
  );

// record one keyed item: new -> fresh, text or class differs from the previous state -> changed
function track(acc, key, sig, el, ord) {
  acc.seen.set(key, { sig });
  const was = acc.prev.get(key);
  if (!was) acc.fresh.push({ el, ord });
  else if (was.sig !== sig) acc.changed.push({ el, ord });
}

function chipsEl(list, ri, acc) {
  const count = new Map();
  return h(
    "div",
    { class: "u8-chips" },
    ...list.map((c, ci) => {
      const base = c.id != null ? `#${c.id}` : `${ri}|${c.t}`;
      const n = count.get(base) ?? 0;
      count.set(base, n + 1);
      const key = `c|${base}|${n}`;
      const el = chipEl(c, key);
      track(acc, key, `${c.t}|${c.sub ?? ""}|${c.cls ?? ""}`, el, ci);
      return el;
    }),
  );
}

function barsEl(list, ri, acc) {
  return h(
    "div",
    { class: "u8-bars" },
    ...list.map((b) => {
      const key = `b|${ri}|${b.id ?? b.label}`;
      const f = b.max > 0 ? clamp01(b.value / b.max) : 0;
      const el = barEl(b, key, f);
      acc.bars.push({ el, f, v: b.value, was: acc.prev.get(key), fmt: b.fmt });
      acc.seen.set(key, { f, v: b.value });
      return el;
    }),
  );
}

function gridEl(g, ri, acc) {
  const gid = `${ri}|${g.id ?? g.caption ?? ""}`;
  const cell = (raw, r, c, tag, scope) => {
    const o = raw !== null && typeof raw === "object" ? raw : { t: raw };
    const el = h(tag, { class: `u8-cell ${o.cls ?? ""}`.trim(), scope, style: o.style, "data-pi": o.pi }, h("span", { class: "u8-t" }, String(o.t ?? "")), o.sub ? h("span", { class: "u8-sub" }, o.sub) : null);
    track(acc, `g|${gid}|${r}|${c}`, `${o.t ?? ""}|${o.sub ?? ""}|${o.cls ?? ""}|${o.style ?? ""}`, el, o.order ?? (r + 1) * 6 + c);
    return el;
  };
  const head = g.head ? h("thead", {}, h("tr", {}, ...g.head.map((x, c) => cell(x, -1, c, "th", "col")))) : null;
  const body = h("tbody", {}, ...g.rows.map((row, r) => h("tr", {}, ...row.map((x, c) => (c === 0 ? cell(x, r, c, "th", "row") : cell(x, r, c, "td", null))))));
  return scrollRegion(g.caption ?? "Table", h("table", { class: "u8-grid" }, g.caption ? h("caption", {}, g.caption) : null, head, body));
}

const isCell = (el) => el.matches("td, th");

// motion for one drawn state; every element is attached by now, so rects are real
function play(m, acc, moved) {
  for (const { el, ord } of acc.fresh) m.animate(el, [isCell(el) ? { opacity: 0 } : { opacity: 0, transform: "translateY(0.4rem)" }], { ...AT, dur: 280, delay: m.stagger(ord, 700) });
  for (const { el, ord } of acc.changed) if (!moved.has(el)) m.animate(isCell(el) ? el.querySelector(".u8-t") : el, [{ transform: "scale(1.14)" }], { ...AT, dur: 320, delay: m.stagger(ord, 700) });
  for (const { el, f, v, was, fmt: show } of acc.bars) {
    const fill = el.querySelector(".u8-bf");
    const ratio = f > 0 ? (was?.f ?? 0) / f : 0;
    if (!was || was.f !== f) m.animate(fill, [{ transform: `scaleX(${ratio})` }], AT);
    if (show && (!was || was.v !== v)) m.tween(el.querySelector(".u8-bv"), was?.v ?? 0, v, { fmt: show, dur: "--dur-beat" });
  }
}

/** Draw one state into host. prev = Map returned for the state before (empty: all new). Returns the new Map. */
export function renderState(host, state, { prev = new Map(), ctx, animate = true } = {}) {
  const m = animate && ctx?.motion?.live() ? ctx.motion : null; // null: init, theme redraw or Reduced motion
  const before = m?.snap(host);
  const acc = { seen: new Map(), prev, fresh: [], changed: [], bars: [], later: [] };
  const rows = (state.rows ?? []).map((r, ri) => {
    let body;
    if (r.chips) body = chipsEl(r.chips, ri, acc);
    else if (r.bars) body = barsEl(r.bars, ri, acc);
    else if (r.grid) body = gridEl(r.grid, ri, acc);
    else body = r.el(ctx, { animate: Boolean(m), later: (fn) => acc.later.push(fn) });
    if (r.after) acc.later.push(() => r.after(ctx.motion, body)); // runs only when this state animates
    return h("div", { class: "u8-row" }, r.label ? h("p", { class: "u8-rl" }, r.label) : null, r.hint ? h("p", { class: "u8-hint" }, r.hint) : null, body);
  });
  host.replaceChildren(...rows, ...[state.note && h("p", { class: "u8-note" }, state.note), state.legend && legendEl(state.legend)].filter(Boolean)); // replaceChildren(null) would write "null"
  if (m) {
    play(m, acc, m.flip(host, before));
    acc.later.forEach((fn) => fn());
  }
  return acc.seen;
}

/** Theory figure over states: build(ctx) -> states[]; state i is the beat's picture. Numbers computed at mount. */
export const stageFigure = (build) => (host, api) => {
  const { ctx } = api;
  const states = build(ctx);
  const stage = h("div", { class: "u8-stage" });
  host.append(stage);
  let seen = new Map();
  let at = -1;
  const draw = (i, animate, force = false) => {
    const to = Math.max(0, Math.min(i, states.length - 1));
    if (to === at && !force) return;
    at = to;
    seen = renderState(stage, states[at], { prev: force ? new Map() : seen, ctx, animate });
  };
  draw(0, false);
  const off = ctx.theme?.onChange?.(() => at >= 0 && stage.isConnected && draw(at, false, true)); // plot cell colours are baked at draw time
  return {
    show: (i, { source } = {}) => draw(i, source !== "init"),
    replay() {
      draw(at, true, true);
    },
    destroy() {
      off?.();
      stage.remove();
    },
  };
};

/** Stepper figure with a picture above it. build(ctx) -> steps; step = { label, caption, latex?, values?, highlight?, rows, note?, legend? }. */
export const stepFigure = (build) => (host, api) => {
  const steps = build(api.ctx);
  const vis = h("div", { class: "u8-stage" });
  const root = h("div");
  host.append(vis, root);
  let seen = new Map();
  let drawn = null; // step last painted
  let quiet = true; // first paint and a mount-time show() are not motion
  const paint = (st) => {
    seen = renderState(vis, st, { prev: seen, ctx: api.ctx, animate: !quiet && drawn !== st });
    drawn = st;
  };
  const fig = stepperFigure(steps, { onStep: paint })(root, api);
  quiet = false;
  return {
    ...fig,
    show(i, o) {
      quiet = o?.source === "init";
      try {
        fig.show(i, o);
      } finally {
        quiet = false;
      }
    },
    replay() {
      drawn = null;
      seen = new Map();
      fig.show(fig.controller.index, { source: "control", silent: true });
    },
    destroy() {
      fig.destroy();
      vis.remove();
      root.remove();
    },
  };
};

/** Toy-input fields for a flow. num(label, key, opts) and txt(label, key, opts) build the field; set(patch) updates state and the flow. */
export const numIn = (label, key, opts = {}) => (state, set) => numField(label, state[key], (v) => set({ [key]: v }), opts);
export const textIn = (label, key, opts = {}) => (state, set) => textField(label, state[key], (v) => set({ [key]: v }), { wide: true, maxLength: 120, ...opts });

/** Data-flow figure with a toy input above it. spec = createDataFlow def with steps(state) and box math(state); fields = numIn/textIn list. */
export const flowFigure = ({ initial, fields, spec }) => (host, api) => {
  let state = typeof initial === "function" ? initial() : initial;
  const root = h("div");
  let fig = null;
  const set = (patch) => {
    state = { ...state, ...patch };
    fig?.controller.update(state);
  };
  host.append(controls(...fields.map((f) => f(state, set).el)), root);
  fig = dataflowFigure({ ...spec, state })(root, api);
  return { ...fig, destroy: () => (fig.destroy(), root.remove()) };
};

// data-flow spec helpers: box at grid (col, row), edge, math panel, packet
export const box = (id, label, col, row, math) => ({ id, label, x: col * 260, y: row * 200, w: 140, h: 64, math });
export const edge = (from, to, shape) => ({ from, to, shape });
export const math = (tex, inWords, values) => ({ tex, inWords, values });
export const packet = (edgeId, label, colorVar = null, shape) => ({ edge: edgeId, label, colorVar, shape });
