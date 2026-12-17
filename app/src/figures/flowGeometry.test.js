// Geometry: gap widening, lane heights, arrowhead spread, and the label slot (layout step-stable).
import { describe, expect, it } from "vitest";
import { BOX_H, BOX_W, boxSize, equalLanes, hopPath, hopsOf, labelGap, labelText, labelWidth, layout, MAP_PITCH, spreadArrivals, spreadLandings, widenGaps, wrapBands } from "./flowGeometry.js";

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
