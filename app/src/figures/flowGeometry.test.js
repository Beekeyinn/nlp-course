// Geometry: gap widening, lane heights, arrowhead spread, and the label slot (layout step-stable).
import { describe, expect, it } from "vitest";
import { BOX_H, BOX_W, boxSize, equalLanes, labelGap, labelText, labelWidth, layout, spreadArrivals, spreadLandings, widenGaps } from "./flowGeometry.js";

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
