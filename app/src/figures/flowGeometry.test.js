// Geometry: gap widening, lane heights, arrowhead spread, and the label slot (layout step-stable).
import { describe, expect, it } from "vitest";
import { BOX_H, BOX_W, boxSize, edgeShape, equalLanes, hopPath, hopsOf, labelGap, labelText, labelWidth, layout, MAP_PITCH, mapGeometry, mapLandOffsets, spreadArrivals, spreadLandings, widenGaps, wrapBands } from "./flowGeometry.js";
import { unitMaps } from "../pages/unitMaps.js";

const LONG = "[0.1234, 0.5678, 0.9012]"; // 24 chars
const box = (id, x, y = 0, extra = {}) => ({ id, label: id, position: { x, y }, ...extra });
const straight = (id, source, target, extra = {}) => ({ id, source, target, ...extra });

describe("widenGaps", () => {
  it("widens a right-to-left straight gap to at least label width + 24", () => {
    const nodes = [box("a", 0), box("b", 200)];
    const edges = [straight("e", "a", "b", { packet: LONG })];
    const out = widenGaps(nodes, edges);
    const gap = out[1].position.x - (out[0].position.x + BOX_W);
    expect(gap).toBeGreaterThanOrEqual(labelWidth(LONG) + 24 - 0.01);
    expect(gap).toBeCloseTo(labelGap(LONG), 5);
  });

  it("is idempotent: a widened figure passes through unchanged", () => {
    const edges = [straight("e", "a", "b", { packet: LONG })];
    const once = widenGaps([box("a", 0), box("b", 200)], edges);
    const twice = widenGaps(once, edges);
    expect(twice).toBe(once);
    expect(twice.map((n) => n.position.x)).toEqual(once.map((n) => n.position.x));
  });

  it("returns the same nodes when the gap already fits the label", () => {
    const nodes = [box("a", 0), box("b", BOX_W + labelGap(LONG) + 10)];
    expect(widenGaps(nodes, [straight("e", "a", "b", { packet: LONG })])).toBe(nodes);
  });

  it("moves the target and everything right of it; nodes left of the cut stay put", () => {
    const nodes = [box("a", 0), box("b", 200), box("c", 500)];
    const out = widenGaps(nodes, [straight("e", "a", "b", { packet: LONG })]);
    expect(out[0].position.x).toBe(0);
    const shift = out[1].position.x - 200;
    expect(shift).toBeGreaterThan(0);
    expect(out[2].position.x).toBeCloseTo(500 + shift, 5);
  });

  it("ignores loop edges and labels that need no gap", () => {
    const nodes = [box("a", 0), box("b", 200)];
    expect(widenGaps(nodes, [straight("l", "a", "b", { route: "loop", packet: LONG })])).toBe(nodes);
    expect(widenGaps(nodes, [straight("e", "a", "b")])).toBe(nodes);
  });
});

describe("equalLanes", () => {
  // Two boxes on one centre line, one taller (three body lines), one auto-height.
  const tall = { lines: ["first line", "second line", "third line"] };
  const lane = () => [box("a", 0, 13.5), box("b", 300, 0, tall)];

  it("auto-height boxes on one centre line take the tallest height and keep the centre", () => {
    // Pair within EQUAL_SLACK (24px): two-line box takes the three-line box's height, centre kept.
    const near = { lines: ["first line", "second line"] };
    const H = boxSize(box("b", 300, 0, tall)).h;
    const h2 = boxSize(box("a", 0, 0, near)).h;
    expect(H).toBeGreaterThan(h2);
    expect(H - h2).toBeLessThanOrEqual(24);
    const nodes = [box("a", 0, 45.5 - h2 / 2, near), box("b", 300, 45.5 - H / 2, tall)];
    const out = equalLanes(nodes);
    expect(out[0].height).toBe(H);
    expect(out[1].height).toBe(H);
    for (const n of out) expect(n.position.y + H / 2).toBeCloseTo(45.5, 5);
  });

  it("a far-taller neighbour is not stretched: a box more than EQUAL_SLACK shorter keeps its size and nobody changes", () => {
    const H = boxSize(box("b", 300, 0, tall)).h;
    const short = box("a", 0, 13.5);
    expect(H - boxSize(short).h).toBeGreaterThan(24);
    const nodes = [short, box("b", 300, 0, tall)];
    const out = equalLanes(nodes);
    expect(out).toBe(nodes);
    expect(out[0].height).toBeUndefined();
    expect(out[1].height).toBeUndefined();
  });

  it("a far-taller box keeps its own height while the boxes near it in the lane still level up", () => {
    const near = { lines: ["first line", "second line"] };
    const H = boxSize(box("b", 300, 0, tall)).h;
    const h2 = boxSize(box("c", 0, 0, near)).h;
    const huge = { lines: Array.from({ length: 12 }, (_, i) => `line ${i}`) };
    const Hbig = boxSize(box("d", 600, 0, huge)).h;
    expect(Hbig - H).toBeGreaterThan(24);
    const nodes = [box("c", 0, (Hbig - h2) / 2, near), box("b", 300, (Hbig - H) / 2, tall), box("d", 600, 0, huge)];
    const out = equalLanes(nodes);
    expect(out[2]).toBe(nodes[2]);
    expect(out[2].height).toBeUndefined();
    expect(out[0].height).toBe(H);
    expect(out[1].height).toBe(H);
  });

  it("leaves a box with an authored height untouched", () => {
    const nodes = [box("a", 0, 13.5), box("b", 300, 0, { ...tall, height: 40 })];
    const out = equalLanes(nodes);
    expect(out[1]).toBe(nodes[1]);
    expect(out[1].height).toBe(40);
  });

  it("does not touch top-aligned rows (different centres)", () => {
    const nodes = [box("a", 0, 0), box("b", 300, 0, tall)];
    expect(equalLanes(nodes)).toBe(nodes);
  });

  it("equalises only within one part (a band cut): boxes of other parts keep their own height", () => {
    const nodes = [box("a", 0, 13.5, { band: 0 }), box("b", 300, 0, { ...tall, band: 1 })];
    expect(equalLanes(nodes, (n) => n.band)).toBe(nodes);
  });

  it("returns the same nodes when the lane is already level", () => {
    const nodes = [box("a", 0, 0), box("b", 300, 0)];
    expect(equalLanes(nodes)).toBe(nodes);
  });
});

describe("spreadArrivals", () => {
  it("two arrivals on one side are at least 16 px apart (LAND_STEP)", () => {
    const [x, y] = spreadArrivals([
      { key: "t|left", order: 1 },
      { key: "t|left", order: 2 },
    ]);
    expect(Math.abs(x - y)).toBeGreaterThanOrEqual(16);
  });

  it("two arrivals on one side are at least 12 px apart", () => {
    const [x, y] = spreadArrivals([
      { key: "t|left", order: 1 },
      { key: "t|left", order: 2 },
    ]);
    expect(x).toBeDefined();
    expect(y).toBeDefined();
    expect(Math.abs(x - y)).toBeGreaterThanOrEqual(12);
  });

  it("three arrivals on one side are pairwise 12 px or more apart", () => {
    const off = spreadArrivals([0, 1, 2].map((order) => ({ key: "t|top", order })));
    for (let i = 0; i < 3; i += 1) for (let j = i + 1; j < 3; j += 1) expect(Math.abs(off[i] - off[j])).toBeGreaterThanOrEqual(12);
  });

  it("a lone arrival, or arrivals on different sides, are not moved", () => {
    expect(spreadArrivals([{ key: "t|left", order: 0 }])).toEqual([undefined]);
    expect(
      spreadArrivals([
        { key: "t|left", order: 0 },
        { key: "t|top", order: 1 },
      ]),
    ).toEqual([undefined, undefined]);
  });

  it("a fixed offset (band wrap) is kept and the free arrival steps clear of it", () => {
    const [free] = spreadArrivals([
      { key: "t|left", order: 1 },
      { key: "t|left", order: 0, fixed: 0 },
    ]);
    expect(Math.abs(free - 0)).toBeGreaterThanOrEqual(12);
  });
});

describe("spreadLandings: loop, skip and in-band straight edges sharing a side", () => {
  const byId = new Map([
    ["s", { x: 0, y: 0, w: 160, h: 64 }],
    ["u", { x: 0, y: 200, w: 160, h: 64 }],
    ["t", { x: 300, y: 100, w: 160, h: 64 }],
  ]);
  const edges = [
    straight("st", "s", "t"), // in-band straight into the left side
    straight("sk", "u", "t", { route: "skip", toSide: "left" }),
    straight("lp", "s", "t", { route: "loop", toSide: "left" }),
  ];

  it("gives each arrowhead on the left side of t its own offset, 12 px or more apart", () => {
    const out = spreadLandings(edges, byId);
    const offs = out.map((e) => e.landOff);
    expect(offs.every((o) => o !== undefined)).toBe(true);
    for (let i = 0; i < offs.length; i += 1) for (let j = i + 1; j < offs.length; j += 1) expect(Math.abs(offs[i] - offs[j])).toBeGreaterThanOrEqual(12);
  });

  it("the drawn endpoints of the shared side are 12 px or more apart in the laid-out figure", () => {
    const nodes = [box("s", 0, 0), box("u", 0, 200), box("t", 300, 100)];
    const out = layout(nodes, edges);
    const ys = out.shapes.map((g) => g.ty);
    for (let i = 0; i < ys.length; i += 1) for (let j = i + 1; j < ys.length; j += 1) expect(Math.abs(ys[i] - ys[j])).toBeGreaterThanOrEqual(12);
  });
});

describe("label slot: layout is the same at every step", () => {
  // The chip shows a short packet on early steps and the long one later; slot is the widest text, so the layout never moves.
  const nodesFor = () => [box("a", 0), box("b", 200), box("c", 480)];
  const edgesFor = (packet) => [
    { id: "e", source: "a", target: "b", packet, slot: LONG },
    { id: "f", source: "b", target: "c", packet: "[2]", slot: ["[2]", LONG] },
  ];
  const snapshot = (out) => ({
    width: out.width,
    height: out.height,
    boxes: [...out.byId].map(([id, b]) => [id, b.x, b.y, b.w, b.h]),
    shapes: out.shapes.map((g) => [g.sx, g.sy, g.tx, g.ty, g.mx, g.my, g.side]),
  });

  it("a short packet and a long packet lay out identically when both carry the slot", () => {
    const short = layout(nodesFor(), edgesFor("[1]"));
    const long = layout(nodesFor(), edgesFor(LONG));
    const none = layout(nodesFor(), edgesFor(undefined));
    expect(snapshot(short)).toEqual(snapshot(long));
    expect(snapshot(none)).toEqual(snapshot(long));
  });

  it("labelText is the widest of the slot list and the packet", () => {
    expect(labelText({ slot: ["[2]", LONG], packet: "[9]" })).toBe(LONG);
    expect(labelText({ packet: "[9]" })).toBe("[9]");
    expect(labelText({})).toBe("");
  });

  it("without a slot the gap follows the packet, so the layout does move (the control)", () => {
    const plain = (packet) => layout(nodesFor(), [{ id: "e", source: "a", target: "b", packet }]);
    expect(plain("[1]").byId.get("b").x).not.toBe(plain(LONG).byId.get("b").x);
  });
});

describe("boxSize, the lane's centre line", () => {
  it("a plain box is BOX_W by BOX_H", () => {
    expect(boxSize({ id: "x" })).toEqual({ w: BOX_W, h: BOX_H });
  });
});

describe("wrapBands lane pitch", () => {
  // Five stages in a row, 220 apart, avail 700: one wrap cut. back, x and e2 each leave the bottom channel on their own lane.
  const stage = (id, x) => ({ id, label: id, position: { x, y: 0 } });
  const nodes = [0, 1, 2, 3, 4].map((i) => stage(`n${i}`, i * 220));
  const edges = [
    ...[0, 1, 2, 3].map((i) => ({ id: `e${i}`, source: `n${i}`, target: `n${i + 1}` })),
    { id: "back", source: "n0", target: "n4" },
    { id: "x", source: "n1", target: "n3" },
  ];
  // Lane y of the three wrap edges, read from their corner points.
  const lanes = (pitch) => {
    const fit = wrapBands(nodes, edges, [], 700, pitch);
    const lay = layout(fit.nodes, fit.edges, []);
    const y = {};
    lay.shapes.forEach((g, i) => {
      if (fit.edges[i].route === "wrap") y[fit.edges[i].id] = g.pts[2].y; // corner 2: the horizontal run in the channel below the band
    });
    return y;
  };

  it("the default pitch spaces the wrap lanes 12 px apart (PITCH)", () => {
    const y = lanes(undefined);
    expect(y.x - y.back).toBe(12);
    expect(y.e2 - y.x).toBe(12);
  });

  it("MAP_PITCH (16) spaces the same lanes 16 px apart", () => {
    const y = lanes(MAP_PITCH);
    expect(y.x - y.back).toBe(16);
    expect(y.e2 - y.x).toBe(16);
  });
});

describe("hopsOf", () => {
  const h = (x1, x2, y) => [
    { x: x1, y },
    { x: x2, y },
  ];
  const v = (x, y1, y2) => [
    { x, y: y1 },
    { x, y: y2 },
  ];

  it("finds a crossing of a horizontal run with another line, at the x where they cross", () => {
    const out = hopsOf([h(0, 100, 50), v(50, 0, 100)]);
    expect([...out[0].entries()]).toEqual([[0, [50]]]);
    expect(out[1].size).toBe(0);
  });

  it("finds none at corners: a line that only ends on the run, or starts at its end, is a junction, not a crossing", () => {
    const run = [
      { x: 0, y: 50 },
      { x: 100, y: 50 },
    ];
    const meets = [
      { x: 100, y: 0 },
      { x: 100, y: 50 },
    ];
    const ends = [
      { x: 0, y: 0 },
      { x: 0, y: 50 },
    ];
    expect(hopsOf([run, meets])[0].size).toBe(0);
    expect(hopsOf([run, ends])[0].size).toBe(0);
  });
});

describe("hopPath", () => {
  // A run from (0,50) to (200,50), then down to (200,150). HOP 3, BUMP 4: a hop at x=100 is L97 50 Q100 42 103 50.
  const pts = [
    { x: 0, y: 50 },
    { x: 200, y: 50 },
    { x: 200, y: 150 },
  ];

  it("cuts a bump of half-width HOP and height 2 x BUMP into the run at the crossing", () => {
    const d = hopPath(pts, new Map([[0, [100]]]));
    expect(d).toContain("L97 50 Q100 42 103 50");
    expect(d.startsWith("M0 50")).toBe(true);
  });

  it("keeps a hop and the corner when a duplicate point sits ahead of the run: same path as without the duplicate", () => {
    const dup = [
      { x: 0, y: 0 },
      { x: 0, y: 50 },
      { x: 0, y: 50 },
      { x: 200, y: 50 },
      { x: 200, y: 150 },
    ];
    const clean = dup.filter((_, i) => i !== 2);
    const d = hopPath(dup, new Map([[2, [100]]])); // segment 2 = the run after the duplicate
    expect(d).toContain("L97 50 Q100 42 103 50");
    expect(d).toBe(hopPath(clean, new Map([[1, [100]]])));
  });

  it("keeps a hop and the corner when the duplicate sits at the end of the run", () => {
    const dup = [...pts.slice(0, 2), pts[1], pts[2]];
    const d = hopPath(dup, new Map([[0, [100]]]));
    expect(d).toContain("L97 50 Q100 42 103 50");
    expect(d).toBe(hopPath(pts, new Map([[0, [100]]])));
  });

  it("equals the plain path when there are no hops", () => {
    const plain = hopPath(pts, undefined);
    expect(hopPath(pts, new Map())).toBe(plain);
    expect(plain).not.toContain("Q100 42");
  });
});

describe("spreadArrivals: slanted lines (lean)", () => {
  it("a steep line from above does not land its arrowhead base on a wrap's head: bases 12 px apart or more", () => {
    const [, free] = spreadArrivals([
      { key: "t|left", order: 0, fixed: -16, lean: 0 },
      { key: "t|left", order: 1, lean: -8.3 },
    ]);
    expect(Math.abs(-16 - (free - 8.3))).toBeGreaterThanOrEqual(12);
    expect(Math.abs(-16 - free)).toBeGreaterThanOrEqual(16);
  });

  it("a line from above steps up, one from below steps down, around a level edge that keeps its row", () => {
    const [, up] = spreadArrivals([{ key: "t|left", order: 0, fixed: 0, lean: 0 }, { key: "t|left", order: 1, lean: -9 }]);
    const [, down] = spreadArrivals([{ key: "t|left", order: 0, fixed: 0, lean: 0 }, { key: "t|left", order: 1, lean: 9 }]);
    expect(up).toBe(-16);
    expect(down).toBe(16);
  });

  it("a line from above and one from below take +-16 around a level edge, so none crosses it", () => {
    const off = spreadArrivals([
      { key: "t|left", order: 0, fixed: 0, lean: 0 },
      { key: "t|left", order: -9, lean: -9 },
      { key: "t|left", order: 9, lean: 9 },
    ]);
    expect(off).toEqual([undefined, -16, 16]);
  });

  it("two lines from below both land below a level edge, never above it", () => {
    const off = spreadArrivals([
      { key: "t|left", order: 0, fixed: 0, lean: 0 },
      { key: "t|left", order: 3, lean: 3 },
      { key: "t|left", order: 9.5, lean: 9.5 },
    ]);
    expect(off[1]).toBeGreaterThan(0);
    expect(off[2]).toBeGreaterThan(off[1] + 15);
  });

  it("without lean it is unchanged: the free arrival takes the first clear slot below", () => {
    const [, free] = spreadArrivals([{ key: "t|left", order: 0, fixed: 0 }, { key: "t|left", order: 1 }]);
    expect(free).toBe(16);
  });
});

describe("map landings", () => {
  const rect = (x, y) => ({ x, y, w: 184, h: 76 });
  const byId = new Map([
    ["a", rect(0, 100)],
    ["b", rect(256, 0)],
    ["c", rect(512, 100)],
  ]);
  const edges = [
    { id: "a>c", source: "a", target: "c" },
    { id: "b>c", source: "b", target: "c" },
  ];

  it("a level edge is drawn exactly level and the slanted one steps up, off its row", () => {
    const off = mapLandOffsets(edges, byId);
    const g = mapGeometry(edges[0], byId, off[0]);
    expect(g.y2).toBe(g.y1);
    expect(off[1]).toBeLessThanOrEqual(-16);
  });

  describe("level edges that crowd another fixed arrowhead", () => {
    const target = rect(512, 100);
    const ends = (edgesIn, nodes) => {
      const ids = new Map([["c", target], ...nodes]);
      const off = mapLandOffsets(edgesIn, ids);
      return edgesIn.map((e, i) => (e.route === "wrap" ? ids.get(e.target).y + 38 + (e.dy ?? 0) : mapGeometry(e, ids, off[i]).y2));
    };

    it("two level edges whose sources sit 6 px apart land at least 16 px apart", () => {
      const y = ends(
        [{ id: "a>c", source: "a", target: "c" }, { id: "b>c", source: "b", target: "c" }],
        [["a", rect(0, 100)], ["b", rect(0, 106)]],
      );
      expect(Math.abs(y[0] - y[1])).toBeGreaterThanOrEqual(16);
    });

    it("a level edge 10 px off a wrap's offset 0 steps off it by 16 px or more", () => {
      const y = ends(
        [{ id: "w>c", source: "w", target: "c", route: "wrap", land: "l", dy: 0 }, { id: "a>c", source: "a", target: "c" }],
        [["w", rect(0, 300)], ["a", rect(0, 110)]],
      );
      expect(Math.abs(y[0] - y[1])).toBeGreaterThanOrEqual(16);
    });

    it("a level edge with no other fixed arrowhead near keeps its row, drawn exactly level", () => {
      const ids = new Map([["c", target], ["a", rect(0, 106)], ["w", rect(0, 300)]]);
      const es = [{ id: "w>c", source: "w", target: "c", route: "wrap", land: "l", dy: -32 }, { id: "a>c", source: "a", target: "c" }];
      const off = mapLandOffsets(es, ids);
      const g = mapGeometry(es[1], ids, off[1]);
      expect(g.y2).toBe(g.y1);
    });

    it("boxes that touch (no run) and a purely vertical lean give finite offsets, not NaN", () => {
      const ids = new Map([["c", target], ["a", rect(328, 100)], ["b", rect(328, 110)], ["d", rect(0, 100)]]);
      const es = ["a", "b", "d"].map((s) => ({ id: `${s}>c`, source: s, target: "c" }));
      const off = mapLandOffsets(es, ids);
      expect(off.every(Number.isFinite)).toBe(true);
    });
  });

  it("every arrowhead centre on one side is 16 px or more from the next, on every unit map at the six column widths", () => {
    for (const { nodes, edges: es } of Object.values(unitMaps)) {
      for (const avail of [902, 988, 1062, 1118, 1204, 1278]) {
        const sized = nodes.map((n) => ({ ...n, width: 184, height: 76 }));
        const fit = wrapBands(sized, es, [], avail, MAP_PITCH) ?? { nodes: sized, edges: es };
        const ids = new Map(fit.nodes.map((n) => [n.id, { x: n.position.x + 8, y: n.position.y + 8, w: n.width, h: n.height }]));
        const off = mapLandOffsets(fit.edges, ids);
        const heads = new Map();
        fit.edges.forEach((e, i) => {
          const p = e.route === "wrap" ? edgeShape(e, ids).pts : (({ x1, y1, x2, y2 }) => [{ x: x1, y: y1 }, { x: x2, y: y2 }])(mapGeometry(e, ids, off[i]));
          const [a, z] = [p[p.length - 2], p[p.length - 1]];
          const len = Math.hypot(z.x - a.x, z.y - a.y) || 1;
          const side = Math.abs(z.x - a.x) > Math.abs(z.y - a.y) ? (z.x > a.x ? "l" : "r") : z.y > a.y ? "t" : "b";
          const k = `${e.target}${side}`;
          heads.set(k, [...(heads.get(k) ?? []), { x: z.x - ((z.x - a.x) / len) * 5, y: z.y - ((z.y - a.y) / len) * 5 }]);
        });
        for (const l of heads.values()) for (let i = 0; i < l.length; i += 1) for (let j = i + 1; j < l.length; j += 1) expect(Math.hypot(l[i].x - l[j].x, l[i].y - l[j].y)).toBeGreaterThanOrEqual(15.9);
      }
    }
  });
});

describe("wrapBands lane offset: Flow default is untouched by the map hop", () => {
  const lanesOf = (pitch) => {
    const { nodes, edges } = unitMaps.u2;
    const fit = wrapBands(nodes.map((n) => ({ ...n, width: 184, height: 76 })), edges, [], 1204, pitch);
    return fit.edges.filter((e) => e.route === "wrap" && e.land === "l").map((e) => e.inn);
  };

  it("at the default pitch every left lane sits exactly 12 + 12 x rank off its box, never 28", () => {
    const inn = lanesOf(undefined);
    expect(inn.length).toBeGreaterThan(0);
    for (const v of inn) expect((v - 12) % 12).toBe(0);
    expect(inn).not.toContain(28);
  });

  it("MAP_PITCH puts a mid-band left lane 28 px off its box", () => {
    expect(lanesOf(MAP_PITCH)).toContain(28);
  });
});

describe("wrapBands on a map: lanes clear of boxes that take a hop", () => {
  const fit = () => {
    const { nodes, edges } = unitMaps.u3;
    return wrapBands(nodes.map((n) => ({ ...n, width: 184, height: 76 })), edges, [], 902, MAP_PITCH);
  };

  it("the left lane of a mid-band column runs 28 px off its boxes, so a hop clears the arrowhead (10)", () => {
    const e = fit().edges.find((x) => x.id === "u3-4-1>u3-4-2");
    expect(e.land).toBe("l");
    expect(e.inn).toBeGreaterThanOrEqual(28);
  });

  it("a lane that lands where a slanted edge comes from above lands below it, so the edge crosses its stem, not its corner", () => {
    const e = fit().edges.find((x) => x.id === "u3-4-1>u3-4-2");
    expect(e.dy).toBeGreaterThan(0);
  });
});
