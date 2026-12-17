// Property checks for wrapBands over real figures (transformer block, LoRA, RAG, family) and seeded synthetic figures.
// Every avail from 560 to 1560 px in 8 px steps. A null return asserts nothing except determinism and input purity.
import { createElement as h } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { loraForward } from "../../../js/core/foundation.js";
import { subject as subject441 } from "../../../js/units/u4/text/u4-4-1.js";
import { bind as bind441 } from "../subjects/u4-4-1.js";
import { familyData } from "../subjects/u5-family.js";
import { ragData } from "../subjects/u6-shared.js";
import { BlockFlow } from "./u4/transformer-block.jsx";
import LoraFlow from "./u5/lora-flow.jsx";
import FamilyFlow from "./u5/family-flow.jsx";
import RagFlow from "./u6/rag-flow.jsx";
import { layout, wrapBands } from "./flowGeometry.js";

// Capture the props each figure hands to Flow (the layout wrapBands sees). Flow itself draws nothing here.
vi.mock("./Flow.jsx", async (importOriginal) => {
  const real = await importOriginal();
  return {
    ...real,
    Flow: (props) => {
      globalThis.__flowCaptures?.push(props);
      return null;
    },
  };
});

const AVAILS = Array.from({ length: (1560 - 560) / 8 + 1 }, (_, i) => 560 + i * 8);
const WRAP_MIN_LANE = 8; // parallel lanes at least this far apart
const WRAP_EDGE_GAP = 12; // lanes at least this far from box borders
const WRAP_RUN = 12; // last run of a wrap edge: arrowhead room
const EPS = 0.5;
// Known collinear overlaps (> 12 px) between edges that do not share a source. Empty: none in the figures under test.
// Add a row only with a comment naming the figure, the edge pair and why the overlap is intended.
const KNOWN_COLLINEAR = [];

// ---- capture real figures --------------------------------------------------------------------------
const TOKENS = ["the", "cat", "sat", "on", "the", "mat"];
const HANDBOOK = {
  question: "How long do I have to request an assessment review?",
  chunks: [
    { id: "C17", text: "Students may request a review within 10 working days of the result being released." },
    { id: "C08", text: "A review request must include the assessment identifier and a written rationale." },
    { id: "C31", text: "Assessment results are released through the student portal after approval." },
    { id: "C04", text: "Parking permits must be renewed annually." },
  ],
  topK: 3,
  chunking: { length: 1000, size: 200, overlap: 50, docs: 300 },
};
const { values: blockValues } = bind441(subject441);

function loraData() {
  const p = { x: [[1], [2], [3]], W0: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], B: [[1], [2], [3]], A: [[1, 0, -1]], alpha: 1, r: 1 };
  return { ...loraForward(p.x, p.W0, p.B, p.A, p.alpha, p.r), ...p };
}

/** Flow props captured while rendering `element` at each step in `steps`. Deduplicated by content. */
function capture(makeElement, steps) {
  const seen = new Map();
  for (const step of steps) {
    globalThis.__flowCaptures = [];
    const { unmount } = render(makeElement(step));
    for (const p of globalThis.__flowCaptures) {
      const nodes = p.nodes ?? [];
      const edges = p.edges ?? [];
      const groups = p.groups ?? [];
      const key = [nodes.map((n) => `${n.id}@${n.position.x},${n.position.y}`), edges.map((e) => `${e.id}:${e.source}>${e.target}`), groups.map((g) => g.id)].join("|");
      if (!seen.has(key)) seen.set(key, { nodes, edges, groups });
    }
    unmount();
  }
  globalThis.__flowCaptures = undefined;
  return [...seen.values()];
}

const REAL = [
  { name: "lora-flow", items: () => capture((step) => h(LoraFlow, { step, animate: false, data: loraData() }), [0, 1, 2, 3, 4, 5, 6]) },
  { name: "rag-flow", items: () => capture((step) => h(RagFlow, { step, animate: false, data: ragData(HANDBOOK) }), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) },
  ...["bert", "gpt"].map((kind) => ({
    name: `family-flow ${kind}`,
    items: () => capture((step) => h(FamilyFlow, { kind, step, animate: false, data: familyData(kind, TOKENS) }), [0, 1, 2, 3, 4, 5]),
  })),
  { name: "family-flow t5", items: () => capture((step) => h(FamilyFlow, { kind: "t5", step, animate: false, data: familyData("t5", TOKENS) }), [0, 1, 2, 3, 4, 5, 6]) },
  { name: "family-flow llama", items: () => capture((step) => h(FamilyFlow, { kind: "llama", step, animate: false, data: familyData("llama", TOKENS) }), [0, 1, 2, 3, 4, 5, 6, 7, 8]) },
  ...["encoder", "decoder"].map((kind) => ({
    name: `transformer-block ${kind}`,
    items: () => capture((step) => h(BlockFlow, { kind, step, values: blockValues, animate: false }), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
  })),
];

// ---- seeded synthetic figures ----------------------------------------------------------------------
let seed = 20260 >>> 0;
const rnd = (n) => {
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return (seed >>> 8) % n;
};
function synthetic(count) {
  const out = [];
  for (let f = 0; f < count; f += 1) {
    const cols = 3 + rnd(5); // 3..7 columns
    const rows = 1 + rnd(3); // 1..3 rows
    const nodes = [];
    const ids = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const id = `r${r}c${c}`;
        ids.push(id);
        nodes.push({ id, label: id, position: { x: c * 220, y: r * 200 + (rnd(3) === 0 ? 40 : 0) } });
      }
    }
    const edges = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 1; c < cols; c += 1) edges.push({ id: `s${r}-${c}`, source: `r${r}c${c - 1}`, target: `r${r}c${c}`, packet: rnd(3) === 0 ? "[1]" : undefined });
    }
    // top-to-top loops over one or two columns in the same row: arcs above the boxes they pass (the default routed side)
    const loops = 1 + rnd(3);
    for (let k = 0; k < loops; k += 1) {
      const r = rnd(rows);
      const c = rnd(cols);
      const d = rnd(2) === 0 ? 1 : 2;
      const c2 = c + d < cols ? c + d : c - d;
      if (c2 < 0 || c2 >= cols) continue;
      edges.push({ id: `x${k}`, source: `r${r}c${c}`, target: `r${r}c${c2}`, route: "loop" });
    }
    const groups = rnd(2) === 0 ? [] : [{ id: "g", label: "G", nodeIds: [ids[1], ids[2]] }];
    out.push({ name: `synthetic ${f}`, items: () => [{ nodes, edges, groups }] });
  }
  return out;
}

// ---- checks ----------------------------------------------------------------------------------------
/** Two wrapBands results equal in every field the figures read (cycle-safe: no JSON). */
const sameResult = (a, b) => {
  if (a === null || b === null) return a === b;
  return a.nodes.length === b.nodes.length && a.nodes.every((n, i) => n.id === b.nodes[i].id && n.band === b.nodes[i].band && n.position.x === b.nodes[i].position.x && n.position.y === b.nodes[i].position.y) && a.edges.every((e, i) => e.route === b.edges[i].route && e.up === b.edges[i].up && e.out === b.edges[i].out && e.rise === b.edges[i].rise && e.dx === b.edges[i].dx && e.dy === b.edges[i].dy && e.inn === b.edges[i].inn && e.lead === b.edges[i].lead && e.land === b.edges[i].land);
};

/** Polyline of a laid-out edge: routed paths use their corner points, straight edges their two ends. */
function polyOf(shape) {
  if (shape.kind === "path") return shape.pts;
  return [
    { x: shape.sx, y: shape.sy },
    { x: shape.tx, y: shape.ty },
  ];
}

/** True when segment p-q passes strictly through rect r (shrunk by EPS). Liang-Barsky clip. */
function segHits(p, q, r) {
  const x0 = r.x + EPS;
  const x1 = r.x + r.w - EPS;
  const y0 = r.y + EPS;
  const y1 = r.y + r.h - EPS;
  if (x1 <= x0 || y1 <= y0) return false;
  const dx = q.x - p.x;
  const dy = q.y - p.y;
  let t0 = 0;
  let t1 = 1;
  const clip = (pp, qq) => {
    if (pp === 0) return qq >= 0;
    const t = qq / pp;
    if (pp < 0) {
      if (t > t1) return false;
      if (t > t0) t0 = t;
    } else {
      if (t < t0) return false;
      if (t < t1) t1 = t;
    }
    return true;
  };
  return clip(-dx, p.x - x0) && clip(dx, x1 - p.x) && clip(-dy, p.y - y0) && clip(dy, y1 - p.y) && t1 - t0 > 1e-9;
}

const segs = (pts) => pts.slice(1).map((q, i) => [pts[i], q]);
const axisOf = ([p, q]) => (Math.abs(p.x - q.x) < EPS ? "v" : Math.abs(p.y - q.y) < EPS ? "h" : null);

/** Every property of one wrapBands result at one avail. Returns a list of failure strings (empty = pass). */
function check(nodes, edges, groups, avail, where) {
  const fails = [];
  const out = wrapBands(nodes, edges, groups, avail);
  // (f) determinism and purity
  const again = wrapBands(nodes, edges, groups, avail);
  if (!sameResult(again, out)) fails.push(`${where} avail ${avail}: not deterministic`);
  if (out === null) return fails;
  // (h) node order
  if (out.nodes.length !== nodes.length || out.nodes.some((n, i) => n.id !== nodes[i].id)) fails.push(`${where} avail ${avail}: fit.nodes order differs`);
  // (g) cross-cut edges are wrap; in-band edges keep identity
  const band = Object.fromEntries(out.nodes.map((n) => [n.id, n.band]));
  edges.forEach((e, i) => {
    const cross = band[e.source] !== band[e.target];
    if (cross && out.edges[i].route !== "wrap") fails.push(`${where} avail ${avail}: cross-cut edge ${e.id} is ${out.edges[i].route}`);
    if (!cross && out.edges[i] !== e) fails.push(`${where} avail ${avail}: in-band edge ${e.id} lost identity`);
  });
  const lay = layout(out.nodes, out.edges, groups);
  // (b) bounds and width
  if (lay.width > avail) fails.push(`${where} avail ${avail}: width ${lay.width} > avail`);
  const boxes = [...lay.byId.entries()];
  const inside = (p) => p.x >= -EPS && p.y >= -EPS && p.x <= lay.width + EPS && p.y <= lay.height + EPS;
  lay.shapes.forEach((s, i) => {
    if (s.bbox && (s.bbox.minX < -EPS || s.bbox.minY < -EPS || s.bbox.maxX > lay.width + EPS || s.bbox.maxY > lay.height + EPS)) {
      fails.push(`${where} avail ${avail}: edge ${out.edges[i].id} label or path outside canvas`);
    }
    if (s.pts && !s.pts.every(inside)) fails.push(`${where} avail ${avail}: edge ${out.edges[i].id} point outside canvas`);
  });
  // Wrapped edges are the subject. In-band edges keep their input geometry (identity, (g)): routedPoints draws them, not wrapBands.
  const wrapIdx = out.edges.map((e, i) => (e.route === "wrap" ? i : -1)).filter((i) => i >= 0);
  // (a) no wrapped segment enters a box except its own terminals
  for (const i of wrapIdx) {
    const e = out.edges[i];
    const own = new Set([e.source, e.target]);
    for (const [id, b] of boxes) {
      if (own.has(id)) continue;
      for (const sg of segs(polyOf(lay.shapes[i]))) {
        if (segHits(sg[0], sg[1], b)) fails.push(`${where} avail ${avail}: edge ${e.id} enters box ${id}`);
      }
    }
  }
  // (c) collinear overlaps longer than 12 px, except a shared source trunk and the explicit allowlist
  const allowed = (a, b) => KNOWN_COLLINEAR.some((k) => k.where === where && k.pair.includes(a) && k.pair.includes(b));
  for (let i = 0; i < lay.shapes.length; i += 1) {
    for (let j = i + 1; j < lay.shapes.length; j += 1) {
      const A = out.edges[i];
      const B = out.edges[j];
      if (A.route !== "wrap" && B.route !== "wrap") continue; // both in-band: routedPoints geometry, not wrapBands
      if (A.source === B.source || allowed(A.id, B.id)) continue;
      for (const sa of segs(polyOf(lay.shapes[i]))) {
        for (const sb of segs(polyOf(lay.shapes[j]))) {
          const ax = axisOf(sa);
          if (!ax || ax !== axisOf(sb)) continue;
          const [c, lo, hi] = ax === "v" ? [sa[0].x, sa[0].y, sa[1].y] : [sa[0].y, sa[0].x, sa[1].x];
          const [c2, lo2, hi2] = ax === "v" ? [sb[0].x, sb[0].y, sb[1].y] : [sb[0].y, sb[0].x, sb[1].x];
          if (Math.abs(c - c2) > EPS) continue;
          const overlap = Math.min(Math.max(lo, hi), Math.max(lo2, hi2)) - Math.max(Math.min(lo, hi), Math.min(lo2, hi2));
          if (overlap > WRAP_EDGE_GAP) fails.push(`${where} avail ${avail}: ${A.id} and ${B.id} overlap ${overlap.toFixed(1)} px`);
        }
      }
    }
  }
  // (d) parallel wrap lanes >= 8 px apart; wrap lanes >= 12 px from box borders they run beside
  for (const i of wrapIdx) {
    for (const j of wrapIdx) {
      if (j <= i || out.edges[i].source === out.edges[j].source) continue;
      for (const sa of segs(lay.shapes[i].pts)) {
        for (const sb of segs(lay.shapes[j].pts)) {
          const ax = axisOf(sa);
          if (!ax || ax !== axisOf(sb)) continue;
          const [c, lo, hi] = ax === "v" ? [sa[0].x, sa[0].y, sa[1].y] : [sa[0].y, sa[0].x, sa[1].x];
          const [c2, lo2, hi2] = ax === "v" ? [sb[0].x, sb[0].y, sb[1].y] : [sb[0].y, sb[0].x, sb[1].x];
          const shared = Math.min(Math.max(lo, hi), Math.max(lo2, hi2)) - Math.max(Math.min(lo, hi), Math.min(lo2, hi2));
          if (shared > 1 && Math.abs(c - c2) < WRAP_MIN_LANE - EPS) {
            fails.push(`${where} avail ${avail}: lanes of ${out.edges[i].id} and ${out.edges[j].id} ${Math.abs(c - c2).toFixed(1)} px apart`);
          }
        }
      }
    }
  }
  wrapIdx.forEach((i) => {
    const e = out.edges[i];
    const own = new Set([e.source, e.target]);
    for (const sg of segs(lay.shapes[i].pts)) {
      const ax = axisOf(sg);
      if (!ax) continue;
      for (const [id, b] of boxes) {
        if (own.has(id)) continue;
        const [c, lo, hi] = ax === "v" ? [sg[0].x, Math.min(sg[0].y, sg[1].y), Math.max(sg[0].y, sg[1].y)] : [sg[0].y, Math.min(sg[0].x, sg[1].x), Math.max(sg[0].x, sg[1].x)];
        const [bl, bh] = ax === "v" ? [b.y, b.y + b.h] : [b.x, b.x + b.w];
        const [cl, ch] = ax === "v" ? [b.x, b.x + b.w] : [b.y, b.y + b.h]; // box borders across the run
        const overlapsRun = Math.min(hi, bh) - Math.max(lo, bl) > 1;
        if (!overlapsRun) continue;
        const near = (c > cl - WRAP_EDGE_GAP + EPS && c < cl - EPS) || (c > ch + EPS && c < ch + WRAP_EDGE_GAP - EPS);
        if (near) fails.push(`${where} avail ${avail}: lane of ${e.id} within 12 px of box ${id}`);
      }
    }
  });
  // (e) last run of every wrap edge >= 12 px
  for (const i of wrapIdx) {
    const p = lay.shapes[i].pts;
    const n = p.length;
    const d = Math.hypot(p[n - 1].x - p[n - 2].x, p[n - 1].y - p[n - 2].y);
    if (d < WRAP_RUN - EPS) fails.push(`${where} avail ${avail}: last run of ${out.edges[i].id} is ${d.toFixed(1)} px`);
  }
  return fails;
}

const cases = [...REAL, ...synthetic(12)];
const routedBy = new Map(); // case name -> avail count that routed (checked in the final test)

describe("wrapBands properties over real and synthetic figures", () => {
  for (const c of cases) {
    it(`${c.name}: routing properties hold at every avail 560..1560 step 8`, () => {
      const items = c.items();
      expect(items.length).toBeGreaterThan(0);
      const failures = [];
      let routed = 0;
      for (const { nodes, edges, groups } of items) {
        for (const avail of AVAILS) {
          failures.push(...check(nodes, edges, groups, avail, c.name));
          if (wrapBands(nodes, edges, groups, avail)) routed += 1;
        }
      }
      routedBy.set(c.name, routed);
      expect(failures.slice(0, 20)).toEqual([]);
      expect(failures.length).toBe(0);
    }, 600000);
  }

  it("real figures route at some avail (the checks did run on wrapped layouts)", () => {
    for (const c of REAL) expect(routedBy.get(c.name) ?? 0, c.name).toBeGreaterThan(0);
  });
});
