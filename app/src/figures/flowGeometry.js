// Flow geometry: box sizes, edge paths, canvas extents. Pure: no DOM, safe in node tests.
import { fmt } from "../../../js/ui/format.js";

export const BOX_W = 160;
export const BOX_H = 64;
export const PAD = 8; // room for focus ring so the canvas clip never cuts it
export const DOT_BACK = 16; // dot rests this far before the arrow tip

const LIFT = 28; // arc rises this far past the boxes it clears
const RADIUS = 10; // rounded corner of a routed edge
const LABEL_SLACK = 12; // real chip runs wider than CH x chars (fallback glyphs: subscripts): canvas extent only
const LABEL_ROOM = 30; // packet label height plus its gap, kept clear beside an arc
const ARROW = 10; // arrowhead length (Flow marker)
const BUMP = 4; // hop height
const HOP = 3; // hop half-width; must fit between lanes MAP_PITCH apart (16 - corner radius 10 = 6)
const GAP_AIR = 2 * ARROW + 4; // chip clears both arrowheads of gap edge
const EDGE_AIR = 8; // routed line keeps this past PAD from canvas side: 16 total
const BADGE_CH = 7; // lane badge char width (sans xs semibold)
const BADGE_PAD = 10; // badge padding + border
const BADGE_H = 24; // badge strip under frame top
const CH = 7.3; // mono xs char width
const LABEL_CH = 8; // sans s semibold char width
const LABEL_LH = 19; // label line height (label, sub = two flex items)
const SUB_LH = 16;
const LINE_H = 16;
const ROW_H = 18;
const GRID_GAP = 2;
const BODY_GAP = 4; // between body items and above body
const CELL_PAD = 10;
const INNER_X = 22; // box side padding + border + slack
const CHROME_Y = 12; // box top/bottom padding + border + slack
const GROUP_PAD = 12;
const GROUP_TOP = 28; // head room for repeat badge
// Band wrap (wrapBands): too-wide diagram cut between columns into bands, stacked.
const PITCH = 12; // lane pitch (gutters, channels, corridors); Flow default
export const MAP_PITCH = 16; // maps: 12 reads as one doubled line. Flow stays 12: 16 scrolls u6-2-2 at 902
const LANE_START = 12; // first lane sits this far off a column or band edge: room for the 10px arrowhead
const LANE_HOP = 28; // maps: mid-band left lane this far off boxes. Hop (6 wide) of edge landing there clears arrowhead (10)
const LEFT_LANES = 3; // lanes in the left gutter
const RIGHT_LANES = 4; // lanes in the right gutter
const gutterW = (pitch, lanes) => EDGE_AIR + LANE_START + pitch * (lanes - 1); // gutter width for n lanes. left: return edge climbs, turns into target. right: return edges leave last column
const WRAP_CH0 = 36; // first channel under a band that carries packet labels: label sits above it
const WRAP_TAIL = 20; // clear air between the last channel and the next band
const WRAP_BARE = 24; // gap between two bands with no return edge
const LANE_CAP = 4; // lanes per column edge: corridor right of a column, left lanes of a non-first column
const ARRIVAL_CAP = 4; // arrowheads on one side of one box
const ARRIVAL_INBAND = 2; // same, on a left side that also keeps an in-band edge
const LAND_STEP = 16; // spread of arrowheads that land on one side of one box (12 read as one doubled arrow)
const BASE_AIR = 12; // slanted line: head base sits off its tip. Bases >= this apart (head 10 + 2)
const LEVEL = 10; // map straight edge with ends this close in height: drawn exactly level
const WRAP_H_MIN = 1500; // wrapped taller than this (~2 laptop screens) and 1.5 tallest bands, with WRAP_LANES or more parallel channels: scroll instead
const WRAP_H_TALL = 1.5;
const WRAP_LANES = 3; // a chain (fewer parallel channels under a band) reads like text however tall: always wraps
const EQUAL_SLACK = 24; // equalLanes: boxes of one lane within this many px of the tallest take its height
const PARTS = 12; // cuts routed per band count

// Fit: scale of FIT_MIN or more keeps 14px text at 11.9px, 12px text at 10.2px (DESIGN 2.4). Under it: wrap, else scroll.
export const FIT_MIN = 0.85;

/** Scale that fits `width` into `avail`: 1 when it fits, avail unknown, or the fit would fall under FIT_MIN. */
export function fitScale(width, avail) {
  if (!avail || width <= avail) return 1;
  const s = Math.floor((avail / width) * 1000) / 1000;
  return s < FIT_MIN ? 1 : s;
}

/** True when `width` shows whole in `avail` at natural size or at a scale of FIT_MIN or more. */
export const fits = (width, avail) => !avail || width <= avail || fitScale(width, avail) < 1;

const num = (v) => Math.round(v * 100) / 100;

/** Width of a packet label chip in px. */
export const labelWidth = (text) => (text?.length ?? 0) * CH + 8;

/** Text that sizes an edge label: the longest it ever shows. slot = every text the label takes over the steps (string or list), so layout never flips per step. */
export const labelText = (e) => [].concat(e.slot ?? [], e.packet ?? "").reduce((a, b) => (b.length > a.length ? b : a), "");

/** Gap between two boxes that holds a chip centred on the line, clear of both arrowheads. */
export const labelGap = (text) => labelWidth(text) + GAP_AIR;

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
// Arrowhead steps off the middle of its side by `off` px (spreadArrivals).
const land = (B, side, off) => (off ? (VERTICAL[side] ? { x: B.x + off, y: B.y } : { x: B.x, y: B.y + off }) : B);

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

/**
 * Straight stretch from -> to as SVG, with a hop (bump up, 2 x HOP wide) at each x in xs.
 * Horizontal stretches only. A crossing too near either end (corner curve, arrowhead if `tip`) or a neighbour hop stays a plain crossing.
 * ponytail: tip needs HOP + ARROW - 1: lane LANE_START (12) off a box leaves just that; hop end touches arrow base by 1px, arrow fill hides it.
 */
function stretch(from, to, xs, tip) {
  const dir = Math.sign(to.x - from.x);
  let out = "";
  let at = from.x; // x the line has reached
  for (const x of [...(xs ?? [])].sort((a, b) => dir * (a - b))) {
    if (dir * (x - at) < HOP + 1 || dir * (to.x - x) < HOP + (tip ? ARROW - 1 : 1)) continue;
    out += ` L${num(x - dir * HOP)} ${num(to.y)} Q${num(x)} ${num(to.y - 2 * BUMP)} ${num(x + dir * HOP)} ${num(to.y)}`;
    at = x + dir * HOP;
  }
  return `${out} L${num(to.x)} ${num(to.y)}`;
}

/** Polyline -> SVG path with rounded corners, plus the same curve flattened (for length and dot rest point). hops[i] = crossing xs on segment i. */
function rounded(points0, hops0) {
  // Duplicate point = zero-length segment: drop it, re-key hops to the segment kept (else its corner and hops are lost).
  const points = [];
  const hops = new Map();
  points0.forEach((p, i) => {
    const kept = points[points.length - 1];
    if (kept && dist(kept, p) === 0) return;
    if (kept && hops0?.has(i - 1)) hops.set(points.length - 1, hops0.get(i - 1));
    points.push(p);
  });
  const flat = [points[0]];
  let d = `M${num(points[0].x)} ${num(points[0].y)}`;
  let cursor = points[0]; // where the current straight stretch starts
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const cur = points[i];
    const next = points[i + 1];
    const a = dist(prev, cur);
    const b = dist(cur, next);
    const k = Math.min(RADIUS, a / 2, b / 2);
    const p1 = { x: cur.x + ((prev.x - cur.x) / a) * k, y: cur.y + ((prev.y - cur.y) / a) * k };
    const p2 = { x: cur.x + ((next.x - cur.x) / b) * k, y: cur.y + ((next.y - cur.y) / b) * k };
    d += `${stretch(cursor, p1, hops.get(i - 1))} Q${num(cur.x)} ${num(cur.y)} ${num(p2.x)} ${num(p2.y)}`;
    cursor = p2;
    flat.push(p1);
    for (let s = 1; s <= 6; s += 1) {
      const t = s / 6;
      const u = 1 - t;
      flat.push({ x: u * u * p1.x + 2 * u * t * cur.x + t * t * p2.x, y: u * u * p1.y + 2 * u * t * cur.y + t * t * p2.y });
    }
  }
  const last = points[points.length - 1];
  d += stretch(cursor, last, hops.get(points.length - 2), true);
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
  const boxes = [...byId.values()].filter((b) => b.band === s.band); // arcs clear their own band only
  if (self && !(from === to)) {
    // A self edge needs one side for both ends.
    return routedPoints(e, s, t, byId, "top", "top");
  }
  let A = ANCHOR[from](s);
  let B = self ? ANCHOR[to](t) : land(ANCHOR[to](t), to, e.landOff);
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
    // Framed box: clear its frame too. lift = floor, not added to the frame.
    const clr = (b, pad) => (b.framed ? Math.max(lift, pad + 8) : lift);
    if (VERTICAL[from]) {
      const lo = Math.min(A.x, B.x);
      const hi = Math.max(A.x, B.x);
      const near = boxes.filter((b) => overlapsX(b, lo, hi));
      const apex =
        from === "top"
          ? Math.min(A.y - lift, B.y - lift, ...near.map((b) => b.y - clr(b, GROUP_TOP)))
          : Math.max(A.y + lift, B.y + lift, ...near.map((b) => b.y + b.h + clr(b, GROUP_PAD)));
      return [A, { x: A.x, y: apex }, { x: B.x, y: apex }, B];
    }
    const lo = Math.min(A.y, B.y);
    const hi = Math.max(A.y, B.y);
    const near = boxes.filter((b) => overlapsY(b, lo, hi));
    const apex =
      from === "right"
        ? Math.max(A.x + lift, B.x + lift, ...near.map((b) => b.x + b.w + clr(b, GROUP_PAD)))
        : Math.min(A.x - lift, B.x - lift, ...near.map((b) => b.x - clr(b, GROUP_PAD)));
    return [A, { x: apex, y: A.y }, { x: apex, y: B.y }, B];
  }
  if (VERTICAL[from] !== VERTICAL[to]) return [A, VERTICAL[from] ? { x: A.x, y: B.y } : { x: B.x, y: A.y }, B];
  return [A, B]; // opposite sides of one axis: nothing to arc over
}

/**
 * Edge between bands: { pts, seg }, seg = first point of the run the label rides.
 * lead: b bottom drop | r right gutter | c column corridor | t top lane (rise over the band, then the gutter).
 * land: t target top | b target bottom | l target left lane (inn off the target).
 * out, up (run y = target top - up), rise, inn, dx, dy, ox, oy are box offsets: canvas shift cancels.
 */
function wrapPoints(e, s, t) {
  const A = e.lead === "t" ? ANCHOR.top(s) : e.lead === "b" ? ANCHOR.bottom(s) : ANCHOR.right(s);
  A.x += e.ox ?? 0; // leaver steps off a middle an in-band edge holds
  A.y += e.oy ?? 0;
  const run = t.y - e.up;
  const pts = [A];
  if (e.lead === "b") pts.push({ x: A.x, y: run });
  else {
    const gx = A.x + e.out;
    if (e.lead === "t") pts.push({ x: A.x, y: A.y - e.rise }, { x: gx, y: A.y - e.rise });
    else pts.push({ x: gx, y: A.y });
    pts.push({ x: gx, y: run });
  }
  const seg = e.back && e.lead === "t" ? 1 : pts.length - 1; // a back edge over its band: label rides that apex
  if (e.land === "l") {
    const B = ANCHOR.left(t);
    B.y += e.dy ?? 0;
    const lx = B.x - e.inn;
    pts.push({ x: lx, y: run }, { x: lx, y: B.y }, B);
  } else {
    const B = e.land === "b" ? ANCHOR.bottom(t) : ANCHOR.top(t);
    B.x += e.dx ?? 0;
    pts.push({ x: B.x, y: run }, B);
  }
  return { pts, seg };
}

/** Which side of its segment the packet label sits on. */
function labelSide(points, from, to) {
  if (points.length < 3) return "above";
  const seg = points.length === 4 ? [points[1], points[2]] : longer(points);
  const horizontal = Math.abs(seg[0].y - seg[1].y) < Math.abs(seg[0].x - seg[1].x);
  if (horizontal) return from === "bottom" ? "below" : "above";
  return from === "left" && to === "left" ? "left" : "right";
}
function longer(pts) {
  return dist(pts[0], pts[1]) >= dist(pts[1], pts[2]) ? [pts[0], pts[1]] : [pts[1], pts[2]];
}

/** Shape of one edge in canvas px. straight (default): a line; loop and skip: a rounded path. elbow (u3-2-2): same path, plain look; sides at right angles = one bend. */
export function edgeShape(e, byId) {
  const s = byId.get(e.source);
  const t = byId.get(e.target);
  const route = e.route ?? "straight";
  if (route === "straight") {
    const A = ANCHOR[e.fromSide ?? "right"](s);
    const B = land(ANCHOR[e.toSide ?? "left"](t), e.toSide ?? "left", e.landOff);
    const len = Math.hypot(B.x - A.x, B.y - A.y) || 1;
    // A steep line keeps its chip beside it, unless that runs into the target box (gap edge, chip past the arrowhead): then centred above the middle, inside the gap widenGaps made.
    const [mx, my] = [(A.x + B.x) / 2, (A.y + B.y) / 2];
    const steep = Math.abs(B.y - A.y) > Math.abs(B.x - A.x);
    const side = steep && !(crossesGap(e) && B.x > A.x && mx + 8 + labelWidth(labelText(e)) > B.x - ARROW) ? "right" : "above";
    // Label extent only (ends sit on box anchors): a vertical edge's chip beside the last column must not pass the canvas.
    const lw = labelWidth(labelText(e)) + LABEL_SLACK;
    const bbox = labelText(e)
      ? side === "right"
        ? { minX: mx, minY: my - 9, maxX: mx + 8 + lw, maxY: my + 9 }
        : { minX: mx - lw / 2, minY: my - LABEL_ROOM, maxX: mx + lw / 2, maxY: my }
      : null;
    return {
      kind: "line",
      route,
      sx: A.x,
      sy: A.y,
      tx: B.x,
      ty: B.y,
      ex: B.x - ((B.x - A.x) / len) * DOT_BACK,
      ey: B.y - ((B.y - A.y) / len) * DOT_BACK,
      mx,
      my,
      side,
      bbox,
    };
  }
  const wrap = route === "wrap";
  const from = e.fromSide ?? "top"; // wrap ignores sides: wrapPoints picks its own
  const to = e.toSide ?? from;
  const wp = wrap ? wrapPoints(e, s, t) : null;
  const pts = wp ? wp.pts : routedPoints(e, s, t, byId, from, to);
  const { d, len, pointAt } = rounded(pts);
  const rest = Math.max(len - DOT_BACK, 0);
  const end = pointAt(rest);
  // wrap: the label belongs to the channel run, the long leg under the band.
  const seg = wp ? [pts[wp.seg], pts[wp.seg + 1]] : pts.length === 4 ? [pts[1], pts[2]] : pts.length === 3 ? longer(pts) : [pts[0], pts[1]];
  const mx = (seg[0].x + seg[1].x) / 2;
  const my = (seg[0].y + seg[1].y) / 2;
  const side = wrap ? (Math.abs(pts[wp.seg].x - pts[wp.seg + 1].x) < 1 ? "right" : "above") : labelSide(pts, from, to); // straight drop: label beside
  const lw = labelWidth(labelText(e)) + LABEL_SLACK;
  let minX = Math.min(...pts.map((p) => p.x));
  let maxX = Math.max(...pts.map((p) => p.x));
  let minY = Math.min(...pts.map((p) => p.y));
  let maxY = Math.max(...pts.map((p) => p.y));
  if (labelText(e)) {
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
    pts, // corner points, for wrapBands checks
    bbox: { minX: minX - EDGE_AIR, minY, maxX: maxX + EDGE_AIR, maxY }, // a routed line keeps clear of the canvas side
  };
}

/**
 * Where each edge's horizontal runs pass over another edge's line (a proper crossing, not a touch).
 * polys[i] = corner points of edge i (a straight edge: its two ends). Result[i] = Map(segment index -> crossing xs).
 * The horizontal run hops, the other line stays straight; a diagonal counts as the other line.
 */
export function hopsOf(polys) {
  return polys.map((pts, i) => {
    const out = new Map();
    pts.slice(1).forEach((b, k) => {
      const a = pts[k];
      if (Math.abs(a.y - b.y) > 0.5) return;
      const [lo, hi] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
      const xs = [];
      polys.forEach((q, j) => {
        if (j === i) return;
        q.slice(1).forEach((d, m) => {
          const c = q[m];
          if (Math.abs(c.y - d.y) <= 0.5 || (a.y - c.y) * (a.y - d.y) >= 0) return; // not strictly across this run
          const x = c.x + ((a.y - c.y) / (d.y - c.y)) * (d.x - c.x);
          if (x > lo && x < hi) xs.push(x);
        });
      });
      if (xs.length) out.set(k, xs);
    });
    return out;
  });
}

/** SVG path of corner points, rounded, with hops (hopsOf) cut into its horizontal runs. */
export const hopPath = (pts, hops) => rounded(pts, hops).d;

/** True when a straight edge runs right-to-left across a column gap: its packet label sits in that gap. Vertical drops do not. */
export const crossesGap = (e) => (e.route ?? "straight") === "straight" && (e.fromSide ?? "right") === "right" && (e.toSide ?? "left") === "left";

// Label chip as [x0, y0, x1, y1], where Flow.jsx paints it (data-side).
function labelRect(g, packet) {
  const w = labelWidth(packet);
  if (g.side === "above") return [g.mx - w / 2, g.my - LABEL_ROOM, g.mx + w / 2, g.my - 4];
  if (g.side === "below") return [g.mx - w / 2, g.my + 4, g.mx + w / 2, g.my + LABEL_ROOM];
  if (g.side === "left") return [g.mx - 8 - w, g.my - 9, g.mx - 8, g.my + 9];
  return [g.mx + 8, g.my - 9, g.mx + 8 + w, g.my + 9];
}

// True when a wrap edge runs through another edge's packet label, or ends in a run too short for its arrowhead.
function wrapFouled(lay, edges) {
  const chips = edges.map((e, i) => (labelText(e) ? labelRect(lay.shapes[i], labelText(e)) : null));
  return edges.some((e, i) => {
    if (e.route !== "wrap") return false;
    const { pts } = lay.shapes[i];
    const n = pts.length;
    if (dist(pts[n - 2], pts[n - 1]) < LANE_START) return true; // final run: arrowhead 10px plus slack
    return pts.some((b, k) => {
      if (k === 0) return false;
      const a = pts[k - 1];
      return chips.some((r, j) => r && j !== i && Math.min(a.x, b.x) < r[2] && Math.max(a.x, b.x) > r[0] && Math.min(a.y, b.y) < r[3] && Math.max(a.y, b.y) > r[1]);
    });
  });
}

const UNKNOWN = (what, id, node) => new Error(`Flow ${what} "${id}": unknown node "${node}"`);

/**
 * Nodes pushed right, cut by cut, so every gap edge (straight, right side to left side) with a label is wide enough for its chip.
 * Same nodes back when none needs it. Idempotent: a laid-out figure passes through unchanged.
 */
export function widenGaps(nodes, edges) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const need = [];
  for (const e of edges) {
    const text = labelText(e);
    const [s, t] = [byId.get(e.source), byId.get(e.target)];
    if (!text || !crossesGap(e) || !s || !t || s === t) continue;
    const w = boxSize(s).w;
    if (t.position.x >= s.position.x + w) need.push({ s: s.position.x + w, t: t.position.x, sx: s.position.x, want: labelGap(text) });
  }
  const cuts = []; // [x, extra]: every node at x or right of it moves by extra
  const shift = (x) => cuts.reduce((m, [c, add]) => (c <= x ? m + add : m), 0);
  for (const n of need.sort((a, b) => a.t - b.t)) {
    const have = n.t + shift(n.t) - (n.s + shift(n.sx));
    if (have < n.want - 0.01) cuts.push([n.t, n.want - have]);
  }
  return cuts.length ? nodes.map((n) => ({ ...n, position: { ...n.position, x: n.position.x + shift(n.position.x) } })) : nodes;
}

/**
 * A lane reads as a row: auto-height boxes on one centre line (a lane an author centred) that differ by EQUAL_SLACK or less take the tallest's height, centre kept.
 * A box far taller (it holds a grid) keeps its size and stretches nobody. part(node) splits a lane (a band cut): only boxes of one part are compared.
 * Top-aligned rows are left alone. Same nodes back when nothing changes.
 */
export function equalLanes(nodes, part = () => 0) {
  const key = (n) => `${part(n)}|${Math.round(n.position.y + boxSize(n).h / 2)}`;
  const lanes = new Map();
  nodes.forEach((n, i) => n.height === undefined && lanes.set(key(n), [...(lanes.get(key(n)) ?? []), i]));
  let out = nodes;
  for (const list of lanes.values()) {
    if (list.length < 2) continue;
    const h = (i) => boxSize(nodes[i]).h;
    // Tallest first; a cluster takes every box within EQUAL_SLACK of its tallest.
    let rest = [...list].sort((a, b) => h(b) - h(a));
    while (rest.length) {
      const top = h(rest[0]);
      const group = rest.filter((i) => top - h(i) <= EQUAL_SLACK);
      rest = rest.filter((i) => !group.includes(i));
      if (group.length < 2 || group.every((i) => h(i) === top)) continue;
      if (out === nodes) out = [...nodes];
      for (const i of group) out[i] = { ...nodes[i], height: top, position: { ...nodes[i].position, y: nodes[i].position.y + h(i) / 2 - top / 2 } };
    }
  }
  return out;
}

/**
 * Offsets along the side for arrowheads that share one side of one box, so each reads as its own edge (>= LAND_STEP apart).
 * items[i] = { key: "box|side", order, fixed?, lean? } or null. fixed = offset the edge already holds (a band wrap, a level map edge): it keeps it, the rest step around it.
 * lean = how far a slanted line's arrowhead base sits off its tip along the side. lean < 0: line comes from the smaller y (or x) side. The free arrowhead steps to that side, bases kept BASE_AIR apart.
 */
export function spreadArrivals(items) {
  const groups = new Map();
  items.forEach((it, i) => it && groups.set(it.key, [...(groups.get(it.key) ?? []), i]));
  const out = items.map(() => undefined);
  for (const list of groups.values()) {
    const free = list.filter((i) => items[i].fixed === undefined).sort((a, b) => items[a].order - items[b].order);
    if (list.length < 2 || !free.length) continue;
    const taken = list.filter((i) => items[i].fixed !== undefined).map((i) => items[i]);
    const leans = free.map((i) => items[i].lean ?? 0);
    const far = (o) => taken.every((t) => Math.abs(t.fixed - o) >= LAND_STEP);
    // Slot o for lean l: bases BASE_AIR apart, and the line diverges from a fixed one going back (leans from below land below it), so they never cross.
    const clear = (o, l) => taken.every((t) => Math.abs(t.fixed + (t.lean ?? 0) - o - l) >= BASE_AIR && (o - t.fixed) * (l - (t.lean ?? 0)) >= 0);
    let slots;
    if (!taken.length) slots = free.map((_, k) => (k - (free.length - 1) / 2) * LAND_STEP);
    else {
      // Candidates centre out. Slots sorted take the free arrivals in order, so test each slot against the lean of its own arrival.
      const cands = [0];
      for (let k = 1; k <= free.length + 1 + Math.ceil(Math.max(...taken.map((t) => Math.abs(t.fixed))) / LAND_STEP); k += 1) cands.push(...(leans[0] < 0 ? [-k, k] : [k, -k]));
      const pick = (from, got, strict) => {
        if (got.length === free.length) return !strict || [...got].sort((a, b) => a - b).every((o, k) => clear(o, leans[k])) ? got : null;
        for (let c = from; c < cands.length; c += 1) {
          const r = far(cands[c] * LAND_STEP) ? pick(c + 1, [...got, cands[c] * LAND_STEP], strict) : null;
          if (r) return r;
        }
        return null;
      };
      slots = (pick(0, [], true) ?? pick(0, [], false)).sort((a, b) => a - b);
    }
    free.forEach((i, k) => {
      out[i] = slots[k];
    });
  }
  return out;
}

// Where each edge lands: its target side, and where along it (a band wrap holds its own offset).
function landings(edges, byId) {
  return edges.map((e) => {
    if (e.source === e.target) return null;
    const route = e.route ?? "straight";
    const s = byId.get(e.source);
    const side = route === "wrap" ? { t: "top", b: "bottom", l: "left" }[e.land] : route === "straight" ? e.toSide ?? "left" : e.toSide ?? e.fromSide ?? "top";
    return { key: `${e.target}|${side}`, order: VERTICAL[side] ? s.x + s.w / 2 : s.y + s.h / 2, fixed: route === "wrap" ? (e.land === "l" ? e.dy : e.dx) ?? 0 : undefined };
  });
}

/** Edges with `landOff` set where arrowheads would share a point. */
export function spreadLandings(edges, byId) {
  const off = spreadArrivals(landings(edges, byId));
  return edges.map((e, i) => (off[i] === undefined ? e : { ...e, landOff: off[i] }));
}

/** Map edge in canvas px; off steps the arrowhead along its side. */
export function mapGeometry(e, byId, off = 0) {
  const s = byId.get(e.source);
  const t = byId.get(e.target);
  if (t.x < s.x + s.w) {
    const down = t.y >= s.y;
    return { x1: s.x + s.w / 2, y1: down ? s.y + s.h : s.y, x2: t.x + t.w / 2 + off, y2: down ? t.y : t.y + t.h };
  }
  return { x1: s.x + s.w, y1: s.y + s.h / 2, x2: t.x, y2: t.y + t.h / 2 + off };
}

/**
 * Arrowhead offset per map edge (wrap edges keep their own).
 * Level edge keeps its row, drawn exactly level, unless another fixed arrowhead is within LAND_STEP: then it steps like a slanted one.
 * A slanted one steps to the side it comes from.
 */
export function mapLandOffsets(edges, byId) {
  const info = edges.map((e) => {
    const [s, t] = [byId.get(e.source), byId.get(e.target)];
    const wrap = e.route === "wrap";
    const side = wrap ? { t: "top", b: "bottom", l: "left" }[e.land] : t.x < s.x + s.w ? (t.y >= s.y ? "top" : "bottom") : "left";
    const across = side === "top" || side === "bottom";
    const g = wrap ? null : mapGeometry(e, byId);
    const [run, along] = g ? (across ? [g.y2 - g.y1, g.x2 - g.x1] : [g.x2 - g.x1, g.y2 - g.y1]) : [0, 0];
    const level = g && Math.abs(along) <= LEVEL;
    // ponytail: run 0 with along != 0 leans a full ARROW; only run 0 and along 0 has no direction.
    const lean = wrap || (run === 0 && along === 0) ? 0 : (-ARROW * along) / Math.hypot(run, along);
    // Slots top to bottom by approach: a line from higher up lands higher, so none cross.
    return { key: `${e.target}|${side}`, order: lean + (across ? s.x + s.w / 2 : s.y + s.h / 2) * 1e-6, fixed: wrap ? (e.land === "l" ? e.dy : e.dx) ?? 0 : level ? 0 - along : undefined, lean, level };
  });
  // Level rows too close to another fixed one (a wrap, or a level edge 6px over) would land under LAND_STEP: release them.
  const crowded = info.map((a, i) => a.level && info.some((b, j) => j !== i && b.key === a.key && b.fixed !== undefined && Math.abs(b.fixed - a.fixed) < LAND_STEP));
  const held = info.map((a, i) => (crowded[i] ? { ...a, fixed: undefined } : a));
  const off = spreadArrivals(held);
  return off.map((o, i) => o ?? (edges[i].route !== "wrap" ? held[i].fixed : undefined));
}

// Lane badge corner: right (default) unless a line crosses it there and the left corner is clear.
function badgeCorner(r, shapes) {
  const bw = r.label.length * BADGE_CH + BADGE_PAD;
  const free = (x0, x1) =>
    !shapes.some((g) => {
      const pts = g.pts ?? [{ x: g.sx, y: g.sy }, { x: g.tx, y: g.ty }];
      return pts.slice(1).some((b, k) => {
        const a = pts[k];
        const n = Math.max(1, Math.ceil(dist(a, b) / 3));
        for (let i = 0; i <= n; i += 1) {
          const [x, y] = [a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n];
          if (x >= x0 && x <= x1 && y >= r.y && y <= r.y + BADGE_H) return true;
        }
        return false;
      });
    });
  const right = [r.x + r.w - 8 - bw - 4, r.x + r.w - 8 + 4];
  const left = [r.x + 8 - 4, r.x + 8 + bw + 4];
  return !free(...right) && free(...left) ? "left" : "right";
}

// Boxes, edge shapes, group rects, canvas size. Overhang past top/left shifts all; none = plain layout.
export function layout(nodes0, edges0 = [], groups = []) {
  const nodes = equalLanes(widenGaps(nodes0, edges0));
  const framedIds = new Set(groups.flatMap((g) => g.nodeIds));
  const pass = (dx, dy) => {
    const byId = new Map();
    for (const n of nodes) {
      const { w, h } = boxSize(n);
      byId.set(n.id, { x: n.position.x + PAD + dx, y: n.position.y + PAD + dy, w, h, band: n.band, framed: framedIds.has(n.id) });
    }
    for (const e of edges0) {
      for (const id of [e.source, e.target]) if (!byId.has(id)) throw UNKNOWN("edge", e.id, id);
    }
    const edges = spreadLandings(edges0, byId);
    // A group cut across bands gets one frame per band; the badge (first) rides the earliest.
    const rects = groups.flatMap((g) => {
      const pieces = new Map();
      for (const id of g.nodeIds) {
        if (!byId.has(id)) throw UNKNOWN("group", g.id, id);
        const b = byId.get(id);
        pieces.set(b.band, [...(pieces.get(b.band) ?? []), b]);
      }
      return [...pieces.entries()]
        .sort(([a], [b]) => (a ?? 0) - (b ?? 0))
        .map(([band, members], k) => {
          const x = Math.min(...members.map((b) => b.x)) - GROUP_PAD;
          const y = Math.min(...members.map((b) => b.y)) - GROUP_TOP;
          return {
            id: g.id,
            key: `${g.id}:${band ?? 0}`,
            label: g.label,
            first: k === 0,
            x,
            y,
            w: Math.max(...members.map((b) => b.x + b.w)) + GROUP_PAD - x,
            h: Math.max(...members.map((b) => b.y + b.h)) + GROUP_PAD - y,
          };
        });
    });
    const shapes = edges.map((e) => edgeShape(e, byId));
    for (const r of rects) r.corner = r.first ? badgeCorner(r, shapes) : "right";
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


const liftOf = (e) => e.lift ?? LIFT;
const FIRST = "first"; // key of left gutter lanes: every band's first column shares one set

/**
 * Cut diagram wider than avail px into bands stacked top to bottom (R96). Fit order: natural, scale (>= FIT_MIN), short wrap, scroll.
 * Returns { nodes, edges }, or null: fits or scales, or no sound cut (caller scrolls; Network lists).
 * Cuts tried: fewest bands or one more, PARTS most even each. Shortest sound one wins. Sound: every edge routes; no lone
 * widow box after a fuller band; layout <= avail wide; no lane through another edge's label; final runs >= LANE_START;
 * with WRAP_LANES+ parallel channels, height <= max(WRAP_H_MIN, 1.5 x tallest band): tangled cell diagram wrapped tall is worse than scroll.
 * Cut-crossing edges ignore fromSide/toSide (sides count in-band only).
 *   leave: b bottom drop (lowest in column) | r right gutter (last column) | t top lane (loop/skip from top, highest)
 *          | c corridor right of source column (else).
 *   land:  t target top (highest, channel just above) | l left lane: gutter (first column) or corridor left of column
 *          | b target bottom (backward, lowest).
 *   forward channel: under source band (b, c) or just above target band (r, t: gutter slot past all bands if it skips one).
 *   backward: leave t, r or c (c: one band up), up right gutter, channel under target band, land t, l or b. c + t: null (corridor climbs through target band).
 * Lanes: first LANE_START off the edge they run beside (maps: LANE_HOP in a mid-band column), then pitch apart (PITCH; maps pass MAP_PITCH). Group cut by band edge: one frame per band (layout).
 * ponytail: every cut enumerated, fine to ~20 columns (registry max far below).
 */
export function wrapBands(nodes0, edges, groups, avail, pitch = PITCH) {
  if (!(avail > 0) || nodes0.length < 2) return null;
  groups ??= [];
  const nodes = widenGaps(nodes0, edges); // chips first: the cut works on the spaced figure
  const idx = new Map(nodes.map((n, i) => [n.id, i]));
  if (edges.some((e) => !idx.has(e.source) || !idx.has(e.target))) return null;
  if (fits(layout(nodes, edges, groups).width, avail)) return null;
  const framed = new Set();
  for (const g of groups) for (const id of g.nodeIds) if (idx.has(id)) framed.add(idx.get(id));
  // l r t b: extent with the group frame.
  const boxesOf = (ns) =>
    ns.map((n, i) => {
      const { w, h } = boxSize(n);
      const fx = framed.has(i) ? GROUP_PAD : 0;
      const { x, y } = n.position;
      return { x, y, w, h, l: x - fx, r: x + w + fx, t: y - (fx ? GROUP_TOP : 0), b: y + h + fx };
    });
  const box = boxesOf(nodes); // columns only need x extents; heights are settled per cut in route
  const cols = [];
  for (const i of box.map((_, k) => k).sort((a, b) => box[a].l - box[b].l)) {
    const c = cols[cols.length - 1];
    if (c && box[i].l < c.r) {
      c.ids.push(i);
      c.r = Math.max(c.r, box[i].r);
    } else cols.push({ ids: [i], l: box[i].l, r: box[i].r });
  }
  if (cols[cols.length - 1].r - cols[0].l <= avail - 2 * PAD) return null;
  // Room per band: worst-case gutters first; else no gutter reserve (a band keeps only the lanes it uses; accept checks the true width).
  const rooms = [avail - 2 * PAD - gutterW(pitch, LEFT_LANES) - gutterW(pitch, RIGHT_LANES), avail - 2 * PAD];
  // Every cut into the fewest bands, or one more: each band fits room. The most even ones are routed (PARTS of them).
  const bandOfRun = (i, j) => ({ cols: cols.slice(i, j + 1), l: cols[i].l, r: cols[j].r });
  const partsAt = (room) => {
    if (cols.some((c) => c.r - c.l > room)) return [];
    const need = Array(cols.length + 1).fill(0); // need[i]: fewest bands that cover columns i..end
    for (let i = cols.length - 1; i >= 0; i -= 1) {
      let j = i;
      while (j + 1 < cols.length && cols[j + 1].r - cols[i].l <= room) j += 1;
      need[i] = 1 + need[j + 1];
    }
    const fewest = need[0];
    const cuts = (i, left) => {
      if (i === cols.length) return left === 0 ? [[]] : [];
      const out = [];
      let j = i;
      while (j + 1 < cols.length && cols[j + 1].r - cols[i].l <= room) j += 1;
      for (; j >= i; j -= 1) {
        // fullest band first: among equal cuts the earlier bands hold more
        if (need[j + 1] > left - 1 || left - 1 > cols.length - j - 1) continue;
        for (const rest of cuts(j + 1, left - 1)) out.push([bandOfRun(i, j), ...rest]);
      }
      return out;
    };
    const spread = (bands) => bands.reduce((t, b) => t + (b.r - b.l) ** 2, 0);
    return [fewest, fewest + 1].flatMap((k) => cuts(0, k).sort((a, b) => spread(a) - spread(b)).slice(0, PARTS));
  };

  const route = (bands) => {
    const bandOf = [];
    bands.forEach((b, k) => b.cols.forEach((c) => c.ids.forEach((i) => (bandOf[i] = k))));
    // A lane cut into bands is equalised per band: each band takes its own tallest, never the whole lane's.
    const placed = equalLanes(nodes, (n) => bandOf[idx.get(n.id)]);
    const box = boxesOf(placed);
    const members = bands.map((b) => b.cols.flatMap((c) => c.ids));

    // Column of each box. A box is "highest" (lowest) when nothing in its column sits above (below) it.
    const colOf = [];
    cols.forEach((c) => c.ids.forEach((i) => (colOf[i] = c)));
    const highest = (i) => box[i].t <= Math.min(...colOf[i].ids.map((j) => box[j].t));
    const lowest = (i) => box[i].b >= Math.max(...colOf[i].ids.map((j) => box[j].b));
    const mid = (i) => box[i].y + box[i].h / 2;
    const firstOf = (k) => bands[k].cols[0];
    const lastOf = (k) => bands[k].cols[bands[k].cols.length - 1];
    const straight = (e) => (e.route ?? "straight") === "straight";

    // Edges across a cut: fwd goes down the bands, back goes up. Anything with no route: null (scale or list instead).
    const fwd = [];
    const back = [];
    for (const e of edges) {
      const s = idx.get(e.source);
      const t = idx.get(e.target);
      const [bs, bt] = [bandOf[s], bandOf[t]];
      if (bs === bt) continue;
      const from = e.fromSide ?? "top";
      const to = e.toSide ?? from;
      const last = lastOf(bs).ids.includes(s);
      const first = firstOf(bt).ids.includes(t);
      if (bs > bt) {
        const lead = !straight(e) && from === "top" && highest(s) ? "t" : last ? "r" : bs === bt + 1 ? "c" : highest(s) ? "t" : null;
        if (!lead) return null;
        const land = !straight(e) && to === "top" && highest(t) ? "t" : first ? "l" : lowest(t) ? "b" : "l";
        if (lead === "c" && land === "t") return null; // corridor would climb through the target band
        back.push({ e, s, t, back: true, lead, land });
        continue;
      }
      const z = straight(e) && bt === bs + 1 && lowest(s) && highest(t); // bottom to top: the shortest snake
      const lead = z ? "b" : last ? "r" : !straight(e) && from === "top" && highest(s) ? "t" : lowest(s) && (straight(e) || from === "bottom") ? "b" : "c";
      // The channel runs just above the target band when the lead can go down a gutter; b and c leads stop at the gap under their own band.
      const far = (lead === "r" || lead === "t") && bt > bs + 1;
      const gap = lead === "r" || lead === "t" ? bt - 1 : bs;
      const adj = gap === bt - 1;
      const top = adj && highest(t) && (straight(e) ? !first : to === "top" || !first);
      const land = z || top ? "t" : first || adj ? "l" : null;
      if (!land) return null;
      fwd.push({ e, s, t, lead, land, gap, far });
    }
    const all = [...fwd, ...back];

    // Corridor lanes right of a column (leave c): lowest source nearest, so no edge crosses another's stub.
    const corr = new Map();
    for (const c of all) if (c.lead === "c") corr.set(colOf[c.s], [...(corr.get(colOf[c.s]) ?? []), c]);
    // Lane x (box space): clear of the boxes the lane runs beside (the source and those of its column it climbs or drops past),
    // not of the whole column: a wide box elsewhere in the column must not push the lane into the gap's packet labels.
    const corrX = new Map();
    for (const l of corr.values()) {
      let prev = -Infinity;
      l.sort((a, b) => mid(b.s) - mid(a.s)).forEach((c) => {
        const beside = colOf[c.s].ids.filter((j) => j === c.s || (c.back ? box[j].y < box[c.s].y : box[j].y > box[c.s].y));
        prev = Math.max(Math.max(...beside.map((j) => box[j].r)) + LANE_START, prev + pitch);
        corrX.set(c, prev);
      });
    }
    // Left lanes of a column (land l): rank 0 nearest, highest target first. Verticals that overlap in height take different lanes.
    // Height in band units: band k = k..k+0.5, the channels under it k+0.5..k+1.
    const span = (c) => (c.back ? [bandOf[c.t] + 0.25, bandOf[c.t] + 0.75] : [c.gap + 0.75, bandOf[c.t] + 0.25]);
    const leftKey = (c) => (firstOf(bandOf[c.t]) === colOf[c.t] ? FIRST : colOf[c.t]);
    const leftRank = new Map();
    const leftUsed = new Map();
    for (const c of all.filter((x) => x.land === "l").sort((a, b) => bandOf[a.t] - bandOf[b.t] || box[a.t].y - box[b.t].y)) {
      const used = leftUsed.get(leftKey(c)) ?? [];
      const [lo, hi] = span(c);
      let r = 0;
      while (used.some((u) => u.r === r && u.lo <= hi && lo <= u.hi)) r += 1;
      used.push({ r, lo, hi });
      leftUsed.set(leftKey(c), used);
      leftRank.set(c, r);
    }
    const leftLanes = (key) => 1 + Math.max(-1, ...(leftUsed.get(key) ?? []).map((u) => u.r));
    // Map lane in a mid-band column: far enough off its boxes for the hop of a straight edge landing there.
    const leftStart = (key) => (pitch === MAP_PITCH && key !== FIRST ? LANE_HOP : LANE_START);
    if ([...corr.values()].some((l) => l.length > LANE_CAP)) return null;
    if ([...leftUsed.keys()].some((k) => leftLanes(k) > (k === FIRST ? LEFT_LANES : LANE_CAP))) return null;
    // A column gap holds the right lanes of the column before it and the left lanes of the column after it.
    for (const b of bands) {
      for (let i = 1; i < b.cols.length; i += 1) {
        const n = (corr.get(b.cols[i - 1])?.length ?? 0) + leftLanes(b.cols[i]);
        if (n && pitch * (n - 1) + LANE_START + (leftLanes(b.cols[i]) ? leftStart(b.cols[i]) : LANE_START) > b.cols[i].l - b.cols[i - 1].r) return null;
      }
    }
    const gutterL = leftLanes(FIRST) ? gutterW(pitch, leftLanes(FIRST)) : 0; // left gutter this figure needs

    // Channels under band k, inner (upper) first. b and c leavers by drop x, then right-gutter edges by lowest source,
    // then top-lane edges by rightmost source (leftmost = outermost, highest), then backward edges that land from below.
    const lanes = bands.map((_, k) => {
      const l = fwd.filter((c) => c.gap === k);
      const drop = (c) => (c.lead === "b" ? box[c.s].x : colOf[c.s].r);
      return [
        ...l.filter((c) => c.lead === "b" || c.lead === "c").sort((a, b) => drop(a) - drop(b) || mid(b.s) - mid(a.s)),
        ...l.filter((c) => c.lead === "r" && !c.far).sort((a, b) => mid(b.s) - mid(a.s)),
        ...l.filter((c) => c.lead === "t" && !c.far).sort((a, b) => box[b.s].x - box[a.s].x),
        ...l.filter((c) => c.far).sort((a, b) => bandOf[b.s] - bandOf[a.s] || mid(b.s) - mid(a.s)),
        ...back.filter((c) => c.land !== "t" && bandOf[c.t] === k),
      ];
    });
    // Right gutter holds RIGHT_LANES edges: the busiest band's leavers plus every far edge that uses it. More: null, no silent rescale.
    const gutterUse = (c) => c.lead === "r" || c.lead === "t";
    const farUse = (c) => c.back || c.far; // goes down or up past whole bands: its gutter slot lies beyond every band
    const leavers = Math.max(...lanes.map((l) => l.filter((c) => !farUse(c) && gutterUse(c)).length));
    // Far slots follow the lane order (so the stacked channels never cross a gutter run), then backward edges that land on a top.
    const slotOf = new Map();
    [...lanes.flat(), ...back.filter((c) => c.land === "t")].filter((c) => farUse(c) && gutterUse(c)).forEach((c, g) => slotOf.set(c, g));
    if (leavers + slotOf.size > RIGHT_LANES) return null;
    // A packet label sits 30px above its channel (or above an apex line): space by it, else by the pitch.
    const step = lanes.map((l) => (l.some((c) => labelText(c.e)) ? LABEL_ROOM : pitch));
    const ch0 = lanes.map((_, k) => (step[k] === LABEL_ROOM ? WRAP_CH0 : LANE_START)); // first channel under band k
    // Apex lines above band k: top-lane leavers, backward edges over their source band, backward edges that land on a top.
    const apex = bands.map(() => ({ n: 0, lift: 0 }));
    const useApex = (k, e) => {
      apex[k].n += 1;
      apex[k].lift = Math.max(apex[k].lift, liftOf(e));
    };
    for (const c of all) {
      if (c.lead === "t") useApex(bandOf[c.s], c.e);
      if (c.back && c.land === "t") useApex(bandOf[c.t], c.e);
    }
    const labelBand = (c) => (c.lead === "t" ? bandOf[c.s] : c.land === "t" ? bandOf[c.t] : -1); // band whose apex carries a backward label
    const zStep = bands.map((_, k) => (back.some((c) => labelText(c.e) && labelBand(c) === k) ? LABEL_ROOM : pitch));
    const clears = members.map((m) => (m.some((i) => framed.has(i)) ? GROUP_TOP + 8 : 0)); // top lane clears the repeat badge
    const inset = members.map((m) => Math.min(...m.map((i) => box[i].y)) - Math.min(...m.map((i) => box[i].t)));
    // Arcs inside a band (loop or skip, same side both ends) need room above or below it, by their own lift.
    const topArc = bands.map(() => 0);
    const botArc = bands.map(() => 0);
    for (const e of edges) {
      const k = bandOf[idx.get(e.source)];
      if (straight(e) || k !== bandOf[idx.get(e.target)]) continue;
      const from = e.fromSide ?? "top";
      const to = e.toSide ?? from;
      const label = labelText(e) ? LABEL_ROOM : 0;
      if (from === "top" && to === "top") topArc[k] = Math.max(topArc[k], Math.max(liftOf(e), clears[k]) + label);
      else if (from === "bottom" && to === "bottom") botArc[k] = Math.max(botArc[k], Math.max(liftOf(e), clears[k] ? GROUP_PAD + 8 : 0) + label);
    }
    // Apex lines sit above every in-band top arc and its label: never on its path.
    const topNeed = bands.map((_, k) => {
      const a = apex[k];
      const need = a.n ? Math.max(topArc[k], a.lift, clears[k]) + (topArc[k] ? pitch : 0) + zStep[k] * (a.n - 1) + (zStep[k] === LABEL_ROOM ? LABEL_ROOM : 0) : topArc[k];
      return Math.max(0, need - inset[k]);
    });

    const pos = [];
    const bottom = [];
    let cursor = 0;
    bands.forEach((b, k) => {
      const t0 = Math.min(...members[k].map((i) => box[i].t));
      bottom[k] = cursor + Math.max(...members[k].map((i) => box[i].b)) - t0;
      for (const i of members[k]) pos[i] = { x: box[i].x - b.l + gutterL, y: box[i].y - t0 + cursor };
      const n = lanes[k].length;
      cursor = bottom[k] + botArc[k] + (n ? ch0[k] + step[k] * (n - 1) + WRAP_TAIL : WRAP_BARE) + (topNeed[k + 1] ?? 0);
    });

    // Arrowheads that share one side of one target are spread, so each reads as its own edge.
    const chIdx = new Map();
    lanes.forEach((l) => l.forEach((c, j) => chIdx.set(c, j)));
    const dxOf = new Map();
    const dyOf = new Map();
    const group = (list, key, order) => {
      const m = new Map();
      for (const c of list) m.set(key(c), [...(m.get(key(c)) ?? []), c]);
      const rank = new Map();
      for (const l of m.values()) l.sort(order).forEach((c, i) => rank.set(c, i));
      return { m, rank };
    };
    // An edge that starts or ends on a side of box t sits at its middle: arrowheads land beside it, never on it.
    // In-band edges by their sides; cut-crossing ones that leave by the top (lead t) or the bottom (lead b).
    // In-band edge on the middle of box t's side, or an in-band arc that runs the same column through it (arc over a box stacked above).
    const midX = (i) => box[i].x + box[i].w / 2;
    const inband = (t, side) =>
      edges.some((e) => {
        const [s, u] = [idx.get(e.source), idx.get(e.target)];
        const from = e.fromSide ?? (straight(e) ? "right" : "top");
        const to = e.toSide ?? (straight(e) ? "left" : from);
        if (bandOf[s] !== bandOf[u]) return false;
        if ((u === t && to === side) || (s === t && from === side)) return true;
        if (straight(e) || (side !== "top" && side !== "bottom")) return false;
        return [[s, from], [u, to]].some(([b, at]) => b !== t && Math.abs(midX(b) - midX(t)) < 2 && (at === "top" ? box[t].y < box[b].y : at === "bottom" && box[t].y > box[b].y));
      });
    const keepsMiddle = (t, side) => all.some((c) => c.s === t && c.lead === { top: "t", bottom: "b" }[side]) || inband(t, side);
    const sides = group(all.filter((c) => c.land !== "l"), (c) => `${c.t}${c.land}`, (a, b) => (chIdx.get(b) ?? -1) - (chIdx.get(a) ?? -1)); // deeper channel lands more to the left
    for (const l of sides.m.values()) {
      if (l.length > ARRIVAL_CAP) return null;
      const keep = keepsMiddle(l[0].t, l[0].land === "t" ? "top" : "bottom");
      const left = Math.ceil(l.length / 2);
      l.forEach((c) => {
        const r = sides.rank.get(c);
        dxOf.set(c, (keep ? (r < left ? r - left : r - left + 1) : r - (l.length - 1) / 2) * LAND_STEP);
      });
    }
    const onLeft = group(all.filter((c) => c.land === "l"), (c) => c.t, (a, b) => leftRank.get(a) - leftRank.get(b));
    for (const [t, l] of onLeft.m) {
      // An in-band edge on the left side keeps its middle: the others land above it, the outer lane lowest.
      const held = keepsMiddle(t, "left");
      if (l.length > (held ? ARRIVAL_INBAND : ARRIVAL_CAP)) return null;
      // Map: lanes land under a slanted edge from above: it crosses their stem, not their corner.
      const ins = edges.filter((e) => idx.get(e.target) === t && bandOf[idx.get(e.source)] === bandOf[t] && (e.toSide ?? "left") === "left");
      const under = pitch === MAP_PITCH && ins.length > 0 && ins.every((e) => mid(idx.get(e.source)) < mid(t) - LEVEL);
      l.forEach((c, i) => dyOf.set(c, (held ? (under ? i + 1 : i - l.length) : i - (l.length - 1) / 2) * LAND_STEP));
    }
    // A leaver (t top, b bottom, r and c right) whose side keeps an in-band edge at its middle steps off it, past the landings there:
    // never a stub along that edge. Right side: below, clear of the label above the line.
    const oxOf = new Map();
    const oyOf = new Map();
    const leaves = (c) => ({ t: "top", b: "bottom", r: "right", c: "right" })[c.lead];
    const stepped = group(all.filter((c) => inband(c.s, leaves(c))), (c) => `${c.s}${leaves(c)}`, () => 0);
    for (const l of stepped.m.values()) {
      const side = leaves(l[0]);
      const used = side === "right" ? [] : all.filter((a) => a.t === l[0].s && a.land === (side === "top" ? "t" : "b")).map((a) => dxOf.get(a));
      for (const c of l) {
        const free = (side === "right" ? [1, 2, 3] : [1, -1, 2, -2, 3, -3]).map((k) => k * LAND_STEP).find((o) => !used.includes(o));
        used.push(free);
        (side === "right" ? oyOf : oxOf).set(c, free);
      }
    }

    const patched = new Map();
    const reaches = bands.map((b) => gutterL + b.r - b.l); // right edge of each band, frame included
    const bandTops = members.map((m) => Math.min(...m.map((i) => pos[i].y)));
    const apexUsed = bands.map(() => 0);
    // Y of the next free apex line above band k: over its boxes, its in-band top arcs and their labels.
    const apexY = (k, lift) => bandTops[k] - Math.max(topArc[k], lift, clears[k]) - (topArc[k] ? pitch : 0) - zStep[k] * apexUsed[k]++; // pitch: clear of an arc line at the same height
    const edgeX = Math.max(...reaches);
    // Distance from the source anchor to the vertical it leaves by: a corridor lane, or a right gutter slot.
    const outOf = (c, slot) => {
      if (c.lead === "c") return corrX.get(c) - box[c.s].x - box[c.s].w;
      const anchor = pos[c.s].x + (c.lead === "t" ? box[c.s].w / 2 : box[c.s].w) + (oxOf.get(c) ?? 0);
      return (farUse(c) ? edgeX + LANE_START + pitch * (leavers + slotOf.get(c)) : reaches[bandOf[c.s]] + LANE_START + pitch * slot) - anchor;
    };
    const finish = (c, up, out, rise) => {
      patched.set(c.e, {
        ...c.e,
        route: "wrap",
        dashed: c.e.route === "skip", // a skip stays dashed after the cut
        back: c.back,
        lead: c.lead,
        land: c.land,
        up,
        out,
        rise,
        inn: c.land === "l" ? box[c.t].x - colOf[c.t].l + leftStart(leftKey(c)) + pitch * leftRank.get(c) : undefined,
        dx: dxOf.get(c),
        dy: dyOf.get(c),
        ox: oxOf.get(c),
        oy: oyOf.get(c),
      });
    };
    lanes.forEach((list, k) => {
      let gutter = 0;
      list.forEach((c, j) => {
        const run = bottom[k] + botArc[k] + ch0[k] + step[k] * j;
        const out = c.lead === "b" ? undefined : outOf(c, gutter);
        if (!farUse(c) && gutterUse(c)) gutter += 1;
        finish(c, pos[c.t].y - run, out, c.lead === "t" ? pos[c.s].y - apexY(bandOf[c.s], liftOf(c.e)) : undefined);
      });
    });
    // Backward edges that land on a target top: apex line over the target band.
    for (const c of back.filter((b) => b.land === "t")) {
      const rise = c.lead === "t" ? pos[c.s].y - apexY(bandOf[c.s], liftOf(c.e)) : undefined;
      finish(c, pos[c.t].y - apexY(bandOf[c.t], liftOf(c.e)), outOf(c), rise);
    }
    const tall = Math.max(...members.map((m) => Math.max(...m.map((i) => box[i].b)) - Math.min(...m.map((i) => box[i].t))));
    return {
      nodes: placed.map((n, i) => ({ ...n, position: pos[i], band: bandOf[i] })),
      edges: edges.map((e) => patched.get(e) ?? e),
      tall,
      par: Math.max(...lanes.map((l) => l.length)),
    };
  };

  // Routed layout the figure may keep: no lone widow box last, within avail, short enough, no lane through a label.
  const accept = (bands, res) => {
    const [last, before] = [bands[bands.length - 1], bands[bands.length - 2]];
    if (last.cols.length === 1 && last.cols[0].ids.length === 1 && before.cols.length > 1) return null; // lone widow box dangling after a fuller band
    const lay = layout(res.nodes, res.edges, groups);
    if (lay.width > avail) return null;
    if (res.par >= WRAP_LANES && lay.height > Math.max(WRAP_H_MIN, WRAP_H_TALL * res.tall)) return null;
    if (wrapFouled(lay, res.edges)) return null;
    return lay;
  };
  let best = null;
  for (const room of rooms) {
    for (const bands of partsAt(room)) {
      const res = route(bands);
      const lay = res && accept(bands, res);
      if (lay && (!best || lay.height < best.height)) best = { height: lay.height, nodes: res.nodes, edges: res.edges };
    }
  }
  return best ? { nodes: best.nodes, edges: best.edges } : null;
}
