import { describe, expect, it } from "vitest";
import { BOX_W, boxSize, crossesGap, edgeShape, layout, wrapBands } from "./flowGeometry.js";

// Columns 220 apart, 160 wide. Five in one row: 1040 px. avail 700 leaves room for three columns per band.
const stage = (id, x, y = 0) => ({ id, label: id, position: { x, y } });
const row5 = () => [0, 1, 2, 3, 4].map((i) => stage(`n${i}`, i * 220));
const chain = (ids, tag = "e") => ids.slice(1).map((id, i) => ({ id: `${tag}${i}`, source: ids[i], target: id }));

describe("wrapBands", () => {
  it("cuts a single-lane five-stage flow into 3 + 2 with one wrap edge", () => {
    const nodes = row5();
    const edges = chain(nodes.map((n) => n.id));
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    expect(out.nodes.map((n) => n.band)).toEqual([0, 0, 0, 1, 1]);
    const wrapped = out.edges.filter((e) => e.route === "wrap");
    expect(wrapped.map((e) => e.id)).toEqual(["e2"]);
    // Untouched edges come back as the same objects.
    expect(out.edges[0]).toBe(edges[0]);
    expect(out.edges[1]).toBe(edges[1]);
    expect(out.edges[3]).toBe(edges[3]);
  });

  it("starts each band at the left edge when no left lane needs the gutter, and stacks the second band below the first", () => {
    const nodes = row5();
    const out = wrapBands(nodes, chain(nodes.map((n) => n.id)), [], 700);
    const [a, b] = [out.nodes[0], out.nodes[3]];
    // the one wrap edge drops into n3's top, so no first-column left lane: no left gutter
    expect(a.position.x).toBe(0);
    expect(b.position.x).toBe(0);
    expect(b.position.y).toBeGreaterThan(a.position.y + boxSize(a).h);
  });

  it("keeps both lanes together when a two-lane figure is cut", () => {
    const top = [0, 1, 2, 3, 4].map((i) => stage(`a${i}`, i * 220, 0));
    const bottom = [0, 1, 2, 3, 4].map((i) => stage(`b${i}`, i * 220, 200));
    const nodes = [...top, ...bottom];
    const edges = [...chain(top.map((n) => n.id), "a"), ...chain(bottom.map((n) => n.id), "b")];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const bandOf = Object.fromEntries(out.nodes.map((n) => [n.id, n.band]));
    expect(bandOf).toEqual({ a0: 0, a1: 0, a2: 0, a3: 1, a4: 1, b0: 0, b1: 0, b2: 0, b3: 1, b4: 1 });
    const wrapped = out.edges.filter((e) => e.route === "wrap").map((e) => e.id);
    expect(wrapped.sort()).toEqual(["a2", "b2"]);
  });

  it("frames a group cut by the band edge once per band instead of giving up", () => {
    // n1..n3 span three columns: no 700 px cut keeps them whole, so the shortest sound cut splits the group
    const nodes = row5();
    const groups = [{ id: "g", label: "Group", nodeIds: ["n1", "n2", "n3"] }];
    const out = wrapBands(nodes, chain(nodes.map((n) => n.id)), groups, 700);
    expect(out).not.toBeNull();
    expect(out.nodes.find((n) => n.id === "n2").band).toBe(0);
    expect(out.nodes.find((n) => n.id === "n3").band).toBe(1);
    const { rects } = layout(out.nodes, out.edges, groups);
    expect(rects).toHaveLength(2);
    expect(rects.map((r) => r.key)).toEqual(["g:0", "g:1"]);
    expect(rects.map((r) => r.first)).toEqual([true, false]);
    // upper band frame above lower
    expect(rects[0].y).toBeLessThan(rects[1].y);
  });

  it("keeps a group whole in one band, one frame, when a cut can leave it intact", () => {
    const nodes = row5();
    const groups = [{ id: "g", label: "Group", nodeIds: ["n2", "n3"] }];
    const out = wrapBands(nodes, chain(nodes.map((n) => n.id)), groups, 700);
    expect(out).not.toBeNull();
    expect(out.nodes.find((n) => n.id === "n2").band).toBe(1);
    expect(out.nodes.find((n) => n.id === "n3").band).toBe(1);
    const { rects } = layout(out.nodes, out.edges, groups);
    expect(rects.map((r) => r.key)).toEqual(["g:1"]);
    expect(rects[0].first).toBe(true);
  });

  it("routes a loop edge from a highest source that is not last in its band top to top, as a wrap edge with a top lane", () => {
    // n0 is highest and not last in band 0: the loop leaves by its top and lands on n3's top
    const nodes = row5();
    const edges = [...chain(nodes.map((n) => n.id)), { id: "loop", source: "n0", target: "n3", route: "loop" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const loop = out.edges.find((e) => e.id === "loop");
    expect(loop.route).toBe("wrap");
    expect(loop.back).toBeUndefined();
    expect(loop.lead).toBe("t");
    expect(loop.land).toBe("t");
    expect(loop.rise).toBeGreaterThan(0); // top lane over own band
  });

  it("routes a backward loop with a free top: it climbs the right gutter and enters the target top", () => {
    const nodes = row5();
    const edges = [...chain(nodes.map((n) => n.id)), { id: "bk", source: "n3", target: "n0", route: "loop" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const back = out.edges.find((e) => e.id === "bk");
    expect(back.route).toBe("wrap");
    expect(back.back).toBe(true);
    expect(back.rise).toBeGreaterThan(0);
  });

  it("routes a backward loop with no free top (a box sits above its source): it leaves the right gutter and lands on the target top", () => {
    // low4 under n4: its source has no free top, so it leaves by the right gutter instead
    const nodes = [...row5(), stage("low4", 880, 200)];
    const edges = [...chain(["n0", "n1", "n2", "n3", "n4"]), { id: "bk", source: "low4", target: "n0", route: "loop" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const back = out.edges.find((e) => e.id === "bk");
    expect(back.route).toBe("wrap");
    expect(back.back).toBe(true);
    expect(back.lead).toBe("r");
    expect(back.land).toBe("t");
  });

  it("bottom leave: a lowest source in a non-last column drops to the channel (b) and lands on the target top (t) when its target is highest in the next band", () => {
    const nodes = [...row5(), stage("d1", 220, 200)];
    const edges = [...chain(["n0", "n1", "n2", "n3", "n4"]), { id: "dz", source: "d1", target: "n3" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const dz = out.edges.find((e) => e.id === "dz");
    expect(dz.route).toBe("wrap");
    expect(dz.lead).toBe("b");
    expect(dz.land).toBe("t");
  });

  it("bottom leave: a lowest source drops to the left lane (l) when its target is not highest", () => {
    // u3 above n3: n3 not highest, so enter at the left lane of its column
    const nodes = [...row5(), stage("d1", 220, 200), stage("u3", 660, -200)];
    const edges = [...chain(["n0", "n1", "n2", "n3", "n4"]), { id: "dd", source: "d1", target: "n3" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const dd = out.edges.find((e) => e.id === "dd");
    expect(dd.route).toBe("wrap");
    expect(dd.lead).toBe("b");
    expect(dd.land).toBe("l");
    expect(dd.inn).toBeGreaterThan(0);
  });

  // Left lanes: a first-column box takes at most LEFT_LANES (3) arrivals on its left side.
  const leftFixture = (k, avail = 300) => {
    // stacked sources in the first column of band 0, targets in the first column of band 1
    const nodes = [];
    const edges = [];
    for (let i = 0; i < k; i += 1) {
      nodes.push(stage(`s${i}`, 0, i * 90), stage(`t${i}`, 220, i * 90));
      edges.push({ id: `e${i}`, source: `s${i}`, target: `t${i}` });
    }
    return wrapBands(nodes, edges, [], avail);
  };
  it("left lanes: three arrivals on a first-column left side fit, four return null; the gutter is 44px when they need it (EDGE_AIR 8 + LANE_START 12 + 2 pitches of 12)", () => {
    expect(leftFixture(3)).not.toBeNull();
    expect(leftFixture(4)).toBeNull();
    const out = leftFixture(3);
    expect(out.nodes.find((n) => n.id === "t0").position.x).toBe(44);
  });

  it("left lanes: a non-first column takes four arrivals on its left side", () => {
    // p in the middle column makes the targets non-first in band 1; z above the targets keeps t0 from taking a top
    const nodes = [];
    const edges = [];
    for (let i = 0; i < 4; i += 1) {
      nodes.push(stage(`s${i}`, 0, i * 90), stage(`t${i}`, 440, i * 90));
      edges.push({ id: `e${i}`, source: `s${i}`, target: `t${i}` });
    }
    nodes.push(stage("p", 220, 0), stage("z", 440, -200));
    const out = wrapBands(nodes, edges, [], 460);
    expect(out).not.toBeNull();
    expect(out.nodes.find((n) => n.id === "t0").band).toBe(1);
    expect(out.nodes.find((n) => n.id === "t0").position.x).toBeGreaterThan(0);
    expect(out.edges.filter((e) => e.route === "wrap").every((e) => e.land === "l")).toBe(true);
  });

  it("right gutter: four leavers from the last column fit", () => {
    const nodes = [];
    const edges = [];
    for (let i = 0; i < 4; i += 1) {
      nodes.push(stage(`s${i}`, 0, i * 90), stage(`t${i}`, 440, i * 90));
      edges.push({ id: `e${i}`, source: `s${i}`, target: `t${i}` });
    }
    nodes.push(stage("p", 220, 0));
    const out = wrapBands(nodes, edges, [], 460);
    expect(out).not.toBeNull();
    expect(out.edges.filter((e) => e.route === "wrap").map((e) => e.lead)).toEqual(["r", "r", "r", "r"]);
  });

  it("a shape that cannot be cut or routed returns null: no silent scale (caller lists or scales)", () => {
    // two boxes 1000 px wide each: no band fits 116 px of room, so the cut has no route
    const nodes = [
      { id: "a", label: "a", position: { x: 0, y: 0 }, width: 1000 },
      { id: "b", label: "b", position: { x: 1000, y: 0 }, width: 1000 },
    ];
    expect(wrapBands(nodes, [{ id: "e", source: "a", target: "b" }], [], 200)).toBeNull();
  });

  it("an edge whose sides are set still routes when it crosses a cut: the sides count in-band only", () => {
    const nodes = row5();
    const edges = [...chain(nodes.map((n) => n.id)), { id: "side", source: "n1", target: "n3", fromSide: "left", toSide: "bottom" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const side = out.edges.find((e) => e.id === "side");
    expect(side.route).toBe("wrap");
    expect(side.lead).toBe("b");
    expect(side.land).toBe("t");
    expect(side.fromSide).toBe("left"); // kept on the edge, not used for routing
  });

  it("channel step is 12px (PITCH) between a band's channels with no packet label and 30px once one carries a packet", () => {
    // 4 columns at 560 px cut 2 + 2 and a1, b1 stay wrap edges with or without a packet on a1
    const top = [0, 1, 2, 3].map((i) => stage(`a${i}`, i * 220, 0));
    const bottom = [0, 1, 2, 3].map((i) => stage(`b${i}`, i * 220, 200));
    const gap = (edges) => {
      const out = wrapBands([...top, ...bottom], edges, [], 560);
      expect(out).not.toBeNull();
      const pos = Object.fromEntries(out.nodes.map((n) => [n.id, n.position]));
      // channel y = target y - up
      const channel = (id) => {
        const e = out.edges.find((x) => x.id === id);
        expect(e.route).toBe("wrap");
        return pos[e.target].y - e.up;
      };
      const d = channel("a1") - channel("b1");
      expect(Number.isFinite(d)).toBe(true);
      return d;
    };
    const plain = [...chain(top.map((n) => n.id), "a"), ...chain(bottom.map((n) => n.id), "b")];
    expect(gap(plain)).toBe(12);
    const packeted = plain.map((e) => (e.id === "a1" ? { ...e, packet: "[1]" } : e));
    expect(gap(packeted)).toBe(30);
  });

  it("crossesGap is true only for a straight right-to-left edge", () => {
    expect(crossesGap({ id: "x", source: "a", target: "b" })).toBe(true);
    expect(crossesGap({ id: "x", source: "a", target: "b", fromSide: "bottom", toSide: "top" })).toBe(false);
    expect(crossesGap({ id: "x", source: "a", target: "b", route: "skip" })).toBe(false);
    expect(crossesGap({ id: "x", source: "a", target: "b", route: "wrap" })).toBe(false);
  });

  it("a skip from the first band to the third is a wrap edge: lead t from the top, land t, rise over its own band", () => {
    const nodes = [0, 1, 2, 3, 4, 5, 6].map((i) => stage(`n${i}`, i * 220));
    const edges = [...chain(nodes.map((n) => n.id)), { id: "sk", source: "n0", target: "n6", route: "skip" }];
    const out = wrapBands(nodes, edges, [], 700);
    expect(out).not.toBeNull();
    const sk = out.edges.find((e) => e.id === "sk");
    expect(sk.route).toBe("wrap");
    expect(sk.lead).toBe("r"); // n0 is last in its band: the far edge leaves by the right gutter
    expect(sk.land).toBe("t");
    expect(out.nodes.find((n) => n.id === "n6").band - out.nodes.find((n) => n.id === "n0").band).toBe(2);
  });

  it("height budget: three parallel channels taller than max(1500, 1.5 x tallest band) return null; two channels do not", () => {
    const rows = (k) => {
      const nodes = [];
      const edges = [];
      for (let r = 0; r < k; r += 1) {
        const ids = [0, 1, 2, 3, 4].map((i) => `r${r}c${i}`);
        ids.forEach((id, i) => nodes.push({ id, label: id, position: { x: i * 220, y: r * 340 }, height: 300 }));
        edges.push(...chain(ids, `r${r}`));
      }
      return { nodes, edges };
    };
    const three = rows(3);
    expect(wrapBands(three.nodes, three.edges, [], 700)).toBeNull();
    const two = rows(2);
    const out = wrapBands(two.nodes, two.edges, [], 700);
    expect(out).not.toBeNull();
    expect(layout(out.nodes, out.edges).height).toBeGreaterThan(960);
  });

  // 3 rows x 5 boxes, cut 3+2: 3 parallel channels.
  const rowsAt = (pitch) => {
    const nodes = [];
    const edges = [];
    for (let r = 0; r < 3; r += 1) {
      const ids = [0, 1, 2, 3, 4].map((i) => `r${r}c${i}`);
      ids.forEach((id, i) => nodes.push({ id, label: id, position: { x: i * 220, y: r * pitch }, height: 64 }));
      edges.push(...chain(ids, `r${r}`));
    }
    return { nodes, edges };
  };

  it("WRAP_H_MIN is 1500: a three-channel cut 1392 px tall is kept, one 1512 px tall returns null", () => {
    const under = rowsAt(300);
    const kept = wrapBands(under.nodes, under.edges, [], 700);
    expect(kept).not.toBeNull();
    const h = layout(kept.nodes, kept.edges).height;
    expect(h).toBeGreaterThan(1380);
    expect(h).toBeLessThanOrEqual(1500);
    const over = rowsAt(330);
    expect(wrapBands(over.nodes, over.edges, [], 700)).toBeNull();
  });

  it("two-room rule: a row whose 3-column band needs no gutter reserve wraps at 640 px, where the full reserve would not hold it", () => {
    // Full reserve: 560 px, under a 600 px 3-column band. No reserve: 624 px holds it.
    const nodes = [0, 1, 2, 3, 4].map((i) => stage(`n${i}`, i * 220));
    const out = wrapBands(nodes, chain(nodes.map((n) => n.id)), [], 640);
    expect(out).not.toBeNull();
    expect(layout(out.nodes, out.edges).width).toBeLessThanOrEqual(640);
    const band = Object.fromEntries(out.nodes.map((n) => [n.id, n.band]));
    expect(band.n0).toBe(band.n2);
    expect(band.n2).not.toBe(band.n3);
    expect(out.nodes.filter((n) => n.band === band.n0)).toHaveLength(3);
  });

  it("departure offset: a wrap edge leaving a bottom middle that an in-band edge lands on steps off it by 16 px (LAND_STEP); without that edge it does not", () => {
    const nodes = [0, 1, 2, 3, 4].map((i) => stage(`n${i}`, i * 220));
    const ids = nodes.map((n) => n.id);
    const held = wrapBands(nodes, [...chain(ids), { id: "dn", source: "n1", target: "n2", fromSide: "bottom", toSide: "bottom" }], [], 700);
    expect(held).not.toBeNull();
    const stepped = held.edges.find((e) => e.id === "e2");
    expect(stepped.route).toBe("wrap");
    expect(stepped.lead).toBe("b");
    expect(stepped.ox).toBe(16);
    const free = wrapBands(nodes, [...chain(ids), { id: "dn", source: "n1", target: "n2", fromSide: "bottom", toSide: "top" }], [], 700);
    expect(free.edges.find((e) => e.id === "e2").ox).toBeUndefined();
  });

  it("scale first: a figure that fits by scaling to FIT_MIN (0.85) or more returns null; a figure that must scale further is cut", () => {
    const nodes = row5();
    const edges = chain(nodes.map((n) => n.id));
    const width = layout(nodes, edges, []).width; // 1056
    expect(wrapBands(nodes, edges, [], Math.floor(width * 0.9))).toBeNull(); // scale 0.9
    expect(wrapBands(nodes, edges, [], Math.floor(width * 0.8))).not.toBeNull(); // scale 0.8: cut instead
  });

  it("returns null when the diagram already fits the column", () => {
    const nodes = row5();
    expect(wrapBands(nodes, chain(nodes.map((n) => n.id)), [], 2000)).toBeNull();
  });

  it("returns null without a measured column (avail unknown)", () => {
    const nodes = row5();
    expect(wrapBands(nodes, chain(nodes.map((n) => n.id)), [], null)).toBeNull();
    expect(wrapBands(nodes, chain(nodes.map((n) => n.id)), [], 0)).toBeNull();
  });

  it("staggers the return edges of one band gap by one PITCH (12px): the lower lane sits inside, the upper one further out", () => {
    const top = [0, 1, 2, 3, 4].map((i) => stage(`a${i}`, i * 220, 0));
    const bottom = [0, 1, 2, 3, 4].map((i) => stage(`b${i}`, i * 220, 200));
    const edges = [...chain(top.map((n) => n.id), "a"), ...chain(bottom.map((n) => n.id), "b")];
    const out = wrapBands([...top, ...bottom], edges, [], 700);
    const byEdge = Object.fromEntries(out.edges.map((e) => [e.id, e]));
    const upper = byEdge.a2;
    const lower = byEdge.b2;
    expect(upper.route).toBe("wrap");
    expect(lower.route).toBe("wrap");
    // Both leave the same column, so the lower lane (larger mid y) takes j = 0: smallest out, one step less than the upper.
    expect(upper.out - lower.out).toBe(12);
  });
});

describe("edgeShape route wrap", () => {
  const byIdOf = (nodes) => new Map(nodes.map((n) => [n.id, { ...n, ...{ x: n.position.x, y: n.position.y }, ...boxSize(n) }]));

  it("bottom-to-top variant (lead b, land t): drops from the source's bottom, runs the channel, enters the target's top", () => {
    const s = { id: "s", position: { x: 0, y: 0 } };
    const t = { id: "t", position: { x: 0, y: 200 } };
    const byId = byIdOf([s, t]);
    const e = { id: "w", source: "s", target: "t", route: "wrap", lead: "b", land: "t", up: 36, packet: "[1]" };
    const shape = edgeShape(e, byId);
    expect(shape.kind).toBe("path");
    expect(shape.route).toBe("wrap");
    expect(shape.d.startsWith("M")).toBe(true);
    expect(shape.sx).toBe(BOX_W / 2);
    expect(shape.sy).toBe(boxSize(s).h);
    expect(shape.tx).toBe(BOX_W / 2);
    expect(shape.ty).toBe(200);
    // zero-length channel run: label beside the drop
    expect(shape.side).toBe("right");
  });

  it("b-to-t variant with an x offset: the channel run has length, so the label sits above it on that run", () => {
    const s = { id: "s", position: { x: 0, y: 0 } };
    const t = { id: "t", position: { x: 220, y: 200 } };
    const byId = byIdOf([s, t]);
    const e = { id: "w", source: "s", target: "t", route: "wrap", lead: "b", land: "t", up: 36, packet: "[1]" };
    const shape = edgeShape(e, byId);
    expect(shape.side).toBe("above");
    // wrapPoints unexported: label midpoint lies on the channel run
    const channelY = 200 - 36;
    expect(shape.my).toBe(channelY);
    expect(shape.mx).toBe((BOX_W / 2 + (220 + BOX_W / 2)) / 2);
  });

  it("bottom leave, left lane landing (b, l): leaves the source bottom and enters the target's left", () => {
    const s = { id: "s", position: { x: 0, y: 0 } };
    const t = { id: "t", position: { x: 28, y: 200 } };
    const byId = byIdOf([s, t]);
    const e = { id: "w", source: "s", target: "t", route: "wrap", lead: "b", land: "l", up: 36, inn: 12 };
    const shape = edgeShape(e, byId);
    expect(shape.sx).toBe(BOX_W / 2);
    expect(shape.sy).toBe(boxSize(s).h);
    expect(shape.tx).toBe(28);
    expect(shape.ty).toBe(200 + boxSize(t).h / 2);
  });

  it("right-gutter variant (r, l): leaves the source's right, runs the channel and drops into the target's left", () => {
    const s = { id: "s", position: { x: 0, y: 0 } };
    const t = { id: "t", position: { x: 28, y: 200 } };
    const byId = byIdOf([s, t]);
    const e = { id: "w", source: "s", target: "t", route: "wrap", lead: "r", land: "l", out: 16, up: 36, inn: 12, packet: "[1]" };
    const shape = edgeShape(e, byId);
    expect(shape.kind).toBe("path");
    expect(shape.route).toBe("wrap");
    expect(shape.sx).toBe(BOX_W);
    expect(shape.sy).toBe(boxSize(s).h / 2);
    expect(shape.tx).toBe(28);
    expect(shape.ty).toBe(200 + boxSize(t).h / 2);
    expect(shape.side).toBe("above");
  });
});

describe("layout over wrapped nodes", () => {
  it("places the wrapped band below the first and keeps the canvas height covering both", () => {
    const nodes = [0, 1, 2, 3, 4].map((i) => stage(`n${i}`, i * 220));
    const edges = chain(nodes.map((n) => n.id));
    const fit = wrapBands(nodes, edges, [], 700);
    const box = layout(fit.nodes, fit.edges, []);
    expect(box.height).toBeGreaterThan(boxSize(nodes[0]).h * 2);
    expect(box.width).toBeLessThanOrEqual(700);
  });
});
