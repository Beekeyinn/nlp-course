// Row figures: state = { note?, legend?, rows }; row = { label?, hint?, fx?, groups?, chips | bars | table | el }. Data in, DOM out.
// End state drawn at once; motion diffs chip keys vs previous state: kept slide (FLIP), changed pop, new arrive per fx. None on init or Reduced.
// chip { t, sub?, cls?, hue?, id?, title?, fx?, sym?, cut? }. cls: is-on is-off is-new is-merged is-sub is-win is-miss.
// hue (data-hue, u1.css): noun verb det adj adv prep other | per org loc date misc | core mod fn | era1..era4. id: identity across states.
// fx: "split" (text spreads into tokens), "tag" (label drops on word). sym [{ t, m?, f?: [a, b] }]: BPE, m merged, f halves that fused.
// cut { stem, tail, gone }: stemming, gone falls away, tail closes up.
import { h } from "../../../ui/dom.js";
import { stepperFigure } from "../../../ui/pane.js";
import { scrollRegion } from "../../../ui/forms.js";

export const chipEl = (c) => {
  const body = c.sym
    ? c.sym.flatMap((y, i) => [i ? " " : null, h("span", { class: `u1-sym${y.m ? " is-m" : ""}${y.f ? " is-f" : ""}` }, ...(y.f ? y.f.map((p) => h("span", { class: "u1-half" }, p)) : [y.t]))])
    : c.cut
      ? [h("span", { class: "u1-stem" }, c.cut.stem), c.cut.tail ? h("span", { class: "u1-tail" }, c.cut.tail) : null]
      : [c.t];
  return h(
    "span",
    { class: `chip u1-chip ${c.cls ?? ""}`.trim(), title: c.title, "data-hue": c.hue },
    h("span", { class: "u1-t" }, ...body),
    c.sub != null && c.sub !== "" ? h("span", { class: "u1-sub" }, c.sub) : null,
  );
};

/** Colour key under a figure: items [{ t, hue? , cls? }]. Colour never stands alone: every swatch has its word. */
export const legendEl = (items) =>
  h("ul", { class: "u1-legend", "aria-label": "Colour key" }, ...items.map((i) => h("li", {}, h("span", { class: `u1-sw ${i.cls ?? ""}`.trim(), "data-hue": i.hue, "aria-hidden": "true" }), i.t)));

const barEl = (b, key) => {
  const f = b.max > 0 ? Math.max(0, Math.min(1, b.value / b.max)) : 0;
  return h(
    "div",
    { class: "u1-bar", "data-bk": key },
    h("span", { class: "u1-bl" }, b.label),
    h("span", { class: "u1-bt", "aria-hidden": "true" }, h("span", { class: "u1-bf", style: `inline-size:${(f * 100).toFixed(1)}%` })),
    h("span", { class: "u1-bv" }, b.text),
  );
};

// table { caption, head: string[], rows: (string|number)[][], mark?: row index }
const tableEl = (t) =>
  scrollRegion(
    t.caption ?? "Table",
    h(
      "table",
      { class: "data-table u1-table" },
      t.caption ? h("caption", {}, t.caption) : null,
      h("thead", {}, h("tr", {}, ...t.head.map((x) => h("th", { scope: "col" }, x)))),
      h("tbody", {}, ...t.rows.map((r, i) => h("tr", { class: i === t.mark ? "is-new" : null }, ...r.map((c, j) => (j === 0 ? h("th", { scope: "row" }, String(c)) : h("td", {}, String(c))))))),
    ),
  );

const emphasis = (c) => /\bis-(new|win|merged)\b/.exec(c.cls ?? "")?.[0] ?? "";

// chips of one row; groups [{ start, end, type }] wrap a run of chips in a bracket (NER entity spans)
function chipsEl(r, ri, rowInfo, seen, prev) {
  const count = new Map();
  const els = r.chips.map((c, ci) => {
    const base = c.id != null ? `#${c.id}` : `${ri}|${c.t}`; // an id is global to the state: the chip may change row and still slide
    const n = count.get(base) ?? 0;
    count.set(base, n + 1);
    const key = `${base}|${n}`;
    const el = chipEl(c);
    el.dataset.k = key;
    const now = { t: c.t, sub: c.sub ?? "", emph: emphasis(c) };
    seen.set(key, now);
    const was = prev.get(key);
    const info = { el, c, ci, r };
    if (!was) rowInfo.fresh.push(info);
    else if (was.t !== now.t || was.sub !== now.sub || (now.emph && was.emph !== now.emph)) rowInfo.changed.push(info);
    return el;
  });
  if (!r.groups) return h("div", { class: "u1-chips" }, ...els);
  const out = [];
  let i = 0;
  while (i < els.length) {
    const g = r.groups.find((x) => x.start === i);
    if (!g) {
      out.push(els[i++]);
      continue;
    }
    const brk = h("span", { class: "u1-brk", "aria-hidden": "true" }, g.type);
    rowInfo.spans.push(brk);
    out.push(h("span", { class: "u1-ent", "data-hue": g.type.toLowerCase() }, h("span", { class: "u1-ent-chips" }, ...els.slice(g.start, g.end)), brk));
    i = g.end;
  }
  return h("div", { class: "u1-chips" }, ...out);
}

const AT = { dur: "--dur-beat", ease: "--ease-out" };

// motion for one drawn state; every element is attached by now, so rects and path lengths are real
function play(m, rows, extra, moved) {
  const { changed, spans, bars, tables } = extra;
  const fade = (el, delay = 0) => m.animate(el, [{ opacity: 0, transform: "translateY(0.4rem)" }], { dur: 280, ease: AT.ease, delay });
  const drop = (el, ci, delay = 180) => {
    const sub = el.querySelector(".u1-sub");
    if (sub) m.animate(sub, [{ opacity: 0, transform: "translateY(-1.2em)" }], { dur: 360, ease: AT.ease, delay: delay + m.stagger(ci, 600) });
  };
  // "split": new chips start squeezed toward the row's middle and spread to their places, as a string cut into tokens
  const spread = [...rows].filter((x) => x.r.fx === "split" || x.c.fx === "split");
  const rects = new Map(spread.map((x) => [x.el, x.el.getBoundingClientRect()]));
  const mid = new Map();
  for (const x of spread) {
    const row = x.el.closest(".u1-row");
    if (!mid.has(row)) {
      const rs = spread.filter((y) => y.el.closest(".u1-row") === row).map((y) => rects.get(y.el));
      mid.set(row, (Math.min(...rs.map((q) => q.left)) + Math.max(...rs.map((q) => q.right))) / 2);
    }
  }
  for (const x of rows) {
    if (spread.includes(x)) {
      const q = rects.get(x.el);
      const dx = (mid.get(x.el.closest(".u1-row")) - (q.left + q.right) / 2) * 0.7;
      m.animate(x.el, [{ opacity: 0, transform: `translateX(${dx}px) scale(0.85)` }], { dur: 520, ease: "--ease-in-out" });
    } else if (x.c.fx === "tag" || x.r.fx === "tag") {
      fade(x.el);
      drop(x.el, x.ci);
    } else if (x.el.classList.contains("is-win")) {
      m.animate(x.el, [{ opacity: 0.35, transform: "scale(0.88)" }], { dur: 320, ease: AT.ease, delay: 120 + m.stagger(x.ci, 400) });
    } else fade(x.el);
    if (x.c.sym) fuse(m, x.el);
    if (x.c.cut) strip(m, x.el, x.c.cut);
  }
  for (const x of changed) {
    if (x.c.fx === "tag" || x.r.fx === "tag") drop(x.el, x.ci, 0);
    else if (!moved.has(x.el)) m.animate(x.el, [{ transform: "scale(1.14)" }], { dur: 320, ease: AT.ease }); // a slid chip keeps its slide
    if (x.c.sym) fuse(m, x.el);
    if (x.c.cut) strip(m, x.el, x.c.cut);
  }
  // entity brackets close over their words once the tags have landed
  spans.forEach((s, i) => m.animate(s, [{ transform: "scaleX(0)", opacity: 0 }], { dur: 360, ease: AT.ease, delay: 420 + m.stagger(i, 500) }));
  for (const b of bars) {
    const { el, f, v, was, fmt } = b;
    const fill = el.querySelector(".u1-bf");
    const ratio = f > 0 ? (was?.f ?? 0) / f : 0;
    if (!was || was.f !== f) m.animate(fill, [{ transform: `scaleX(${ratio})` }], AT);
    if (fmt && (!was || was.v !== v)) m.tween(el.querySelector(".u1-bv"), was?.v ?? 0, v, { fmt, dur: "--dur-beat" });
  }
  tables.forEach((t) => [...t.querySelectorAll("tbody tr")].forEach((tr, i) => m.animate(tr, [{ opacity: 0 }], { dur: 300, ease: AT.ease, delay: m.stagger(i, 600) })));
}

// BPE: the two pieces slide together and fuse into one amber symbol
function fuse(m, el) {
  for (const sym of el.querySelectorAll(".u1-sym.is-f")) {
    const [a, b] = sym.querySelectorAll(".u1-half");
    m.animate(a, [{ transform: "translateX(-1.1ch)" }], { dur: 520, ease: "--ease-in-out" });
    m.animate(b, [{ transform: "translateX(1.1ch)" }], { dur: 520, ease: "--ease-in-out" });
    m.animate(sym, [{ backgroundColor: "transparent" }], { dur: 360, ease: AT.ease, delay: 300 });
  }
}

// Stemming: the removed suffix drops out of the word and the tail closes the gap. The ghost is removed when it has fallen.
function strip(m, el, cut) {
  if (!cut.gone || !m.live()) return;
  const [stem, tail] = [el.querySelector(".u1-stem"), el.querySelector(".u1-tail")];
  const ghost = h("span", { class: "u1-gone", "aria-hidden": "true" }, cut.gone);
  stem.after(ghost);
  const [home, from] = [el.getBoundingClientRect(), tail?.getBoundingClientRect()];
  const g = ghost.getBoundingClientRect();
  ghost.style.cssText = `left:${g.left - home.left}px;top:${g.top - home.top}px`;
  ghost.classList.add("is-falling"); // out of the flow: the tail moves left
  if (tail) m.animate(tail, [{ transform: `translateX(${from.left - tail.getBoundingClientRect().left}px)` }], { dur: 420, delay: 160, ease: "--ease-in-out" });
  m.animate(ghost, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(0.9em)" }], { dur: 480, ease: "--ease-in-out" }).finished.then(() => ghost.remove());
}

/**
 * Draw one state into host. prev = the Map returned for the state before (empty: everything is new). animate: play the diff.
 * Builders of row.el get (ctx, { animate, later(fn), prev }): later(fn) runs fn once the state is attached (path lengths, rects).
 */
export function renderRows(host, state, { prev = new Map(), ctx, animate = true, was = null } = {}) {
  const m = animate && ctx?.motion.live() ? ctx.motion : null; // null: init, or Reduced motion (end state only)
  const before = m?.snap(host);
  const seen = new Map();
  const extra = { fresh: [], changed: [], spans: [], bars: [], tables: [] };
  const later = [];
  const rows = (state.rows ?? []).map((r, ri) => {
    let body;
    if (r.chips) body = chipsEl(r, ri, extra, seen, prev);
    else if (r.bars) {
      body = h(
        "div",
        { class: "u1-bars" },
        ...r.bars.map((b) => {
          const key = `bar|${ri}|${b.id ?? b.label}`;
          const f = b.max > 0 ? Math.max(0, Math.min(1, b.value / b.max)) : 0;
          const el = barEl(b, key);
          seen.set(key, { f, v: b.value });
          extra.bars.push({ el, f, v: b.value, was: prev.get(key), fmt: b.fmt });
          return el;
        }),
      );
    } else if (r.table) {
      body = tableEl(r.table);
      const key = `tbl|${ri}|${r.table.caption}`;
      seen.set(key, true);
      if (!prev.has(key)) extra.tables.push(body);
    } else body = typeof r.el === "function" ? r.el(ctx, { animate: Boolean(m), later: (fn) => later.push(fn), prev: was }) : r.el;
    return h("div", { class: "u1-row" }, r.label ? h("p", { class: "u1-rl" }, r.label) : null, r.hint ? h("p", { class: "u1-hint" }, r.hint) : null, body);
  });
  host.replaceChildren(...rows, ...[state.note && h("p", { class: "u1-note" }, state.note), state.legend && legendEl(state.legend)].filter(Boolean)); // replaceChildren(null) would write the text "null"
  if (m) {
    const moved = m.flip(host, before);
    play(m, extra.fresh, extra, moved);
    later.forEach((fn) => fn());
  }
  return seen;
}

/** Figure factory over states. build(ctx) -> states[] (computed at mount, so numbers are live from js/core). */
export const rowsFigure = (build) => (host, api) => {
  const { ctx } = api;
  const states = build(ctx);
  const stage = h("div", { class: "u1-stage" });
  host.append(stage);
  let seen = new Map();
  let at = -1;
  const draw = (i, animate, force = false) => {
    const to = Math.max(0, Math.min(i, states.length - 1));
    if (to === at && !force) return;
    const was = at >= 0 && !force ? states[at] : null; // replay: no previous state, everything arrives
    at = to;
    seen = renderRows(stage, states[at], { prev: seen, ctx, animate, was });
  };
  draw(0, false);
  return {
    show: (i, { source } = {}) => draw(i, source !== "init"),
    replay() {
      seen = new Map(); // nothing is "kept": every chip, bar and path arrives again
      draw(at, true, true);
    },
    destroy: () => stage.remove(),
  };
};

/**
 * Stepper figure with a picture above it. steps(ctx) -> steps; step.rows (or draw) fills the picture.
 * draw(vis, step, i, ctx, { animate, prev }): custom picture; prev = the previous step's object (null on first draw).
 */
export const steppedFigure = (steps, draw, opts = {}) => (host, api) => {
  const list = steps(api.ctx);
  const vis = h("div", { class: "u1-stage" });
  const root = h("div");
  host.append(vis, root);
  let seen = new Map();
  let drawn = null; // step object last painted
  let quiet = true; // the very first paint and a mount-time show() are not motion
  const paint = (st, i, o) => {
    const animate = !quiet && drawn !== st;
    if (draw) draw(vis, st, i, api.ctx, { animate, prev: drawn });
    else seen = renderRows(vis, st, { prev: seen, ctx: api.ctx, animate, was: drawn });
    drawn = st;
    opts.onStep?.(st, i, o);
  };
  const fig = stepperFigure(list, { onStep: paint })(root, api);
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

/** Scientific notation for tiny or huge values (fixed decimals would print 0.0000). */
export const sci = (x, d = 2) => (x === 0 ? "0" : x.toExponential(d));
