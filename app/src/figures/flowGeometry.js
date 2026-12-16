// Flow geometry: box sizes, edge paths, canvas extents. Pure: no DOM, safe in node tests.
import { fmt } from "../../../js/ui/format.js";

export const BOX_W = 160;
export const BOX_H = 64;
export const PAD = 8; // room for focus ring so the canvas clip never cuts it
export const DOT_BACK = 16; // dot rests this far before the arrow tip

const LIFT = 28; // arc rises this far past the boxes it clears
const RADIUS = 10; // rounded corner of a routed edge
const LABEL_ROOM = 30; // packet label height plus its gap, kept clear beside an arc
const CH = 7.3; // mono xs char width
const LABEL_CH = 8; // sans s semibold char width
const LABEL_LH = 19; // label and sub stack as two flex items, label first
const SUB_LH = 16;
const LINE_H = 16;
const ROW_H = 18;
const GRID_GAP = 2;
const BODY_GAP = 4; // between body items, and above the body
const CELL_PAD = 10;
const INNER_X = 22; // box side padding + border + slack
const CHROME_Y = 12; // box top/bottom padding + border + slack
const GROUP_PAD = 12;
const GROUP_TOP = 28; // head room for the repeat badge

const num = (v) => Math.round(v * 100) / 100;

/** Grid cells as the strings shown. Numbers go through fmt (n.digits, default 4); strings pass through. */
export const gridStrings = (n) =>
  (n.grid ?? []).map((row) => row.map((c) => (typeof c === "number" ? fmt(c, n.digits ?? 4) : String(c))));

// Box size. Simple = BOX_W x BOX_H; lines/grid grow height (wide grids grow width); explicit wins.
export function boxSize(n) {
  const rows = gridStrings(n);
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);
  let w = n.width ?? BOX_W;
  if (n.width === undefined && cols > 0) {
    const cell = rows.flat().reduce((m, s) => Math.max(m, s.length), 1) * CH + CELL_PAD;
    w = Math.max(BOX_W, Math.ceil(cols * cell + (cols - 1) * GRID_GAP + INNER_X));
  }
  const lines = n.lines ?? [];
  if (n.height !== undefined) return { w, h: n.height };
  if (lines.length === 0 && rows.length === 0) return { w, h: BOX_H };
  const inner = Math.max(w - INNER_X, 40);
  // sub may swap between op and out: size by the longer so the box never jumps.
  const sub = Math.max(n.sub?.length ?? 0, n.op?.length ?? 0, n.out?.length ?? 0);
  const head = Math.max(1, Math.ceil(((n.label?.length ?? 0) * LABEL_CH) / inner)) * LABEL_LH + (sub ? Math.ceil((sub * CH) / inner) * SUB_LH : 0);
  const items = lines.map((l) => Math.max(1, Math.ceil((l.length * CH) / inner)) * LINE_H);
  if (rows.length) items.push(rows.length * ROW_H + (rows.length - 1) * GRID_GAP);
  const body = items.reduce((t, x) => t + x, 0) + (items.length - 1) * BODY_GAP;
  return { w, h: Math.max(BOX_H, Math.ceil(CHROME_Y + head + BODY_GAP + body)) };
}

/** Grid in words for assistive tech: size, each row, and what is marked. */
export function gridText(n) {
  const rows = gridStrings(n);
  if (rows.length === 0) return "";
  const cols = rows[0].length;
  const hi = n.hi ?? {};
  const out = [`${n.gridLabel ?? "Values"}, ${rows.length} by ${cols}`];
  rows.forEach((r, i) => out.push(`row ${i + 1}: ${r.join(", ")}`));
  const marks = [];
  if (hi.row !== undefined && hi.col !== undefined) marks.push(`row ${hi.row + 1}, column ${hi.col + 1}`);
  else if (hi.row !== undefined) marks.push(`row ${hi.row + 1}`);
  else if (hi.col !== undefined) marks.push(`column ${hi.col + 1}`);
  if (marks.length) out.push(`marked: ${marks[0]}`);
  return `${out.join(". ")}.`;
}

const ANCHOR = {
  top: (b) => ({ x: b.x + b.w / 2, y: b.y }),
  bottom: (b) => ({ x: b.x + b.w / 2, y: b.y + b.h }),
  left: (b) => ({ x: b.x, y: b.y + b.h / 2 }),
  right: (b) => ({ x: b.x + b.w, y: b.y + b.h / 2 }),
};
const VERTICAL = { top: true, bottom: true, left: false, right: false };

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/** Polyline -> SVG path with rounded corners, plus the same curve flattened (for length and dot rest point). */
function rounded(points) {
  const flat = [points[0]];
  let d = `M${num(points[0].x)} ${num(points[0].y)}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const next = points[i + 1];
    const a = dist(prev, cur);
    const b = dist(cur, next);
    if (a === 0 || b === 0) continue;
    const k = Math.min(RADIUS, a / 2, b / 2);
    const p1 = { x: cur.x + ((prev.x - cur.x) / a) * k, y: cur.y + ((prev.y - cur.y) / a) * k };
    const p2 = { x: cur.x + ((next.x - cur.x) / b) * k, y: cur.y + ((next.y - cur.y) / b) * k };
    d += ` L${num(p1.x)} ${num(p1.y)} Q${num(cur.x)} ${num(cur.y)} ${num(p2.x)} ${num(p2.y)}`;
    flat.push(p1);
    for (let s = 1; s <= 6; s += 1) {
      const t = s / 6;
      const u = 1 - t;
      flat.push({ x: u * u * p1.x + 2 * u * t * cur.x + t * t * p2.x, y: u * u * p1.y + 2 * u * t * cur.y + t * t * p2.y });
    }
  }
  const last = points[points.length - 1];
  d += ` L${num(last.x)} ${num(last.y)}`;
  flat.push(last);
  let len = 0;
  const cum = [0];
  for (let i = 1; i < flat.length; i += 1) {
    len += dist(flat[i - 1], flat[i]);
    cum.push(len);
  }
  const pointAt = (s) => {
    const at = Math.min(Math.max(s, 0), len);
    let i = 1;
    while (i < flat.length - 1 && cum[i] < at) i += 1;
    const span = cum[i] - cum[i - 1] || 1;
    const f = (at - cum[i - 1]) / span;
    return { x: flat[i - 1].x + (flat[i].x - flat[i - 1].x) * f, y: flat[i - 1].y + (flat[i].y - flat[i - 1].y) * f };
  };
  return { d, len, pointAt };
}

const overlapsX = (b, lo, hi) => b.x < hi && b.x + b.w > lo;
const overlapsY = (b, lo, hi) => b.y < hi && b.y + b.h > lo;

/** Polyline of a routed (loop or skip) edge. Same-side exits arc over every box they pass. */
function routedPoints(e, s, t, byId, from, to) {
  const self = e.source === e.target;
  const lift = e.lift ?? LIFT;
  const boxes = [...byId.values()];
  if (self && !(from === to)) {
    // A self edge needs one side for both ends.
    return routedPoints(e, s, t, byId, "top", "top");
  }
  let A = ANCHOR[from](s);
  let B = ANCHOR[to](t);
  if (self) {
    // Two ends on one side: spread them so the loop has a visible width.
    const v = VERTICAL[from];
    A = v ? { x: s.x + s.w * 0.7, y: A.y } : { x: A.x, y: s.y + s.h * 0.3 };
    B = v ? { x: s.x + s.w * 0.3, y: B.y } : { x: B.x, y: s.y + s.h * 0.7 };
  } else if (from === to && VERTICAL[from] && Math.abs(A.x - B.x) < 2) {
    A = { x: A.x + s.w * 0.2, y: A.y };
    B = { x: B.x - t.w * 0.2, y: B.y };
  }
  if (from === to) {
    if (VERTICAL[from]) {
      const lo = Math.min(A.x, B.x);
      const hi = Math.max(A.x, B.x);
      const near = boxes.filter((b) => overlapsX(b, lo, hi));
      const apex =
        from === "top"
          ? Math.min(A.y, B.y, ...near.map((b) => b.y)) - lift
          : Math.max(A.y, B.y, ...near.map((b) => b.y + b.h)) + lift;
      return [A, { x: A.x, y: apex }, { x: B.x, y: apex }, B];
    }
    const lo = Math.min(A.y, B.y);
    const hi = Math.max(A.y, B.y);
    const near = boxes.filter((b) => overlapsY(b, lo, hi));
    const apex =
      from === "right"
        ? Math.max(A.x, B.x, ...near.map((b) => b.x + b.w)) + lift
        : Math.min(A.x, B.x, ...near.map((b) => b.x)) - lift;
    return [A, { x: apex, y: A.y }, { x: apex, y: B.y }, B];
  }
  if (VERTICAL[from] !== VERTICAL[to]) return [A, VERTICAL[from] ? { x: A.x, y: B.y } : { x: B.x, y: A.y }, B];
  return [A, B]; // opposite sides of one axis: nothing to arc over
}

/** Which side of its segment the packet label sits on. */
function labelSide(points, from, to) {
  if (points.length < 3) return "above";
  const seg = points.length === 4 ? [points[1], points[2]] : longer(points);
  const horizontal = Math.abs(seg[0].y - seg[1].y) < Math.abs(seg[0].x - seg[1].x);
  if (horizontal) return from === "bottom" || (from === to && to === "bottom") ? "below" : "above";
  return from === "left" && to === "left" ? "left" : "right";
}
function longer(pts) {
  return dist(pts[0], pts[1]) >= dist(pts[1], pts[2]) ? [pts[0], pts[1]] : [pts[1], pts[2]];
}

/** Shape of one edge in canvas px. straight (default): a line; loop and skip: a rounded path. */
export function edgeShape(e, byId) {
  const s = byId.get(e.source);
  const t = byId.get(e.target);
  const route = e.route ?? "straight";
  if (route === "straight") {
    const A = ANCHOR[e.fromSide ?? "right"](s);
    const B = ANCHOR[e.toSide ?? "left"](t);
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    return {
      kind: "line",
      route,
      sx: A.x,
      sy: A.y,
      tx: B.x,
      ty: B.y,
      ex: B.x - ((B.x - A.x) / len) * DOT_BACK,
      ey: B.y - ((B.y - A.y) / len) * DOT_BACK,
      mx: (A.x + B.x) / 2,
      my: (A.y + B.y) / 2,
      side: Math.abs(B.y - A.y) > Math.abs(B.x - A.x) ? "right" : "above",
      bbox: null,
    };
  }
  const from = e.fromSide ?? "top";
  const to = e.toSide ?? from;
  const pts = routedPoints(e, s, t, byId, from, to);
  const { d, len, pointAt } = rounded(pts);
  const rest = Math.max(len - DOT_BACK, 0);
  const end = pointAt(rest);
  const seg = pts.length === 4 ? [pts[1], pts[2]] : pts.length === 3 ? longer(pts) : [pts[0], pts[1]];
  const mx = (seg[0].x + seg[1].x) / 2;
  const my = (seg[0].y + seg[1].y) / 2;
  const side = labelSide(pts, from, to);
  const lw = (e.packet?.length ?? 0) * CH + 8;
  let minX = Math.min(...pts.map((p) => p.x));
  let maxX = Math.max(...pts.map((p) => p.x));
  let minY = Math.min(...pts.map((p) => p.y));
  let maxY = Math.max(...pts.map((p) => p.y));
  if (e.packet) {
    if (side === "above") {
      minY = Math.min(minY, my - LABEL_ROOM);
      minX = Math.min(minX, mx - lw / 2);
      maxX = Math.max(maxX, mx + lw / 2);
    } else if (side === "below") {
      maxY = Math.max(maxY, my + LABEL_ROOM);
      minX = Math.min(minX, mx - lw / 2);
      maxX = Math.max(maxX, mx + lw / 2);
    } else if (side === "right") maxX = Math.max(maxX, mx + 8 + lw);
    else minX = Math.min(minX, mx - 8 - lw);
  }
  const last = pts[pts.length - 1];
  return {
    kind: "path",
    route,
    d,
    sx: pts[0].x,
    sy: pts[0].y,
    tx: last.x,
    ty: last.y,
    ex: end.x,
    ey: end.y,
    mx,
    my,
    side,
    rest,
    bbox: { minX, minY, maxX, maxY },
  };
}

const UNKNOWN = (what, id, node) => new Error(`Flow ${what} "${id}": unknown node "${node}"`);

// Boxes, edge shapes, group rects, canvas size. Overhang past top/left shifts all; none = plain layout.
export function layout(nodes, edges = [], groups = []) {
  const pass = (dx, dy) => {
    const byId = new Map();
    for (const n of nodes) {
      const { w, h } = boxSize(n);
      byId.set(n.id, { x: n.position.x + PAD + dx, y: n.position.y + PAD + dy, w, h });
    }
    for (const e of edges) {
      for (const id of [e.source, e.target]) if (!byId.has(id)) throw UNKNOWN("edge", e.id, id);
    }
    const rects = groups.map((g) => {
      const members = g.nodeIds.map((id) => {
        if (!byId.has(id)) throw UNKNOWN("group", g.id, id);
        return byId.get(id);
      });
      const x = Math.min(...members.map((b) => b.x)) - GROUP_PAD;
      const y = Math.min(...members.map((b) => b.y)) - GROUP_TOP;
      return {
        id: g.id,
        x,
        y,
        w: Math.max(...members.map((b) => b.x + b.w)) + GROUP_PAD - x,
        h: Math.max(...members.map((b) => b.y + b.h)) + GROUP_PAD - y,
      };
    });
    const shapes = edges.map((e) => edgeShape(e, byId));
    let minX = Infinity;
    let minY = Infinity;
    let maxX = 0;
    let maxY = 0;
    const grow = (x0, y0, x1, y1) => {
      minX = Math.min(minX, x0);
      minY = Math.min(minY, y0);
      maxX = Math.max(maxX, x1);
      maxY = Math.max(maxY, y1);
    };
    for (const b of byId.values()) grow(b.x, b.y, b.x + b.w, b.y + b.h);
    for (const r of rects) grow(r.x, r.y, r.x + r.w, r.y + r.h);
    for (const s of shapes) if (s.bbox) grow(s.bbox.minX, s.bbox.minY, s.bbox.maxX, s.bbox.maxY);
    return { byId, rects, shapes, minX, minY, maxX, maxY };
  };
  const first = pass(0, 0);
  const dx = first.minX < PAD && Number.isFinite(first.minX) ? PAD - first.minX : 0;
  const dy = first.minY < PAD && Number.isFinite(first.minY) ? PAD - first.minY : 0;
  const out = dx || dy ? pass(dx, dy) : first;
  return {
    byId: out.byId,
    rects: out.rects,
    shapes: out.shapes,
    width: (Number.isFinite(out.maxX) ? out.maxX : 0) + PAD,
    height: (Number.isFinite(out.maxY) ? out.maxY : 0) + PAD,
  };
}
