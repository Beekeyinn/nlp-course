// Shared 4.4.1 drawing: placeholder rows, lit sets, box sizes, encoder and decoder specs.
import { describe, expect, it } from "vitest";
import { fill } from "../../../../js/shared/fill.js";
import { subject } from "../../../../js/units/u4/text/u4-4-1.js";
import { bind } from "../../subjects/u4-4-1.js";
import { decoderSpec, encoderSpec, GAP, lit, sizeOf, vec } from "./transformer-block.jsx";

const { values } = bind(subject);

describe("vec", () => {
  it("builds a placeholder row that fill() turns into a list", () => {
    expect(vec("a", 3)).toBe("[{{a.0}}, {{a.1}}, {{a.2}}]");
    expect(fill(vec("a", 3), { a: [1, 2, 3] })).toBe("[1, 2, 3]");
  });
});

describe("lit", () => {
  const stages = [{ id: "a", at: 0 }, { id: "b", at: 1 }, { id: "c", at: 1, lit: [1, 2] }];
  const edges = [{ id: "e", at: 2 }];
  it("lists, per step, the stages and edges whose lit set holds the step (default: its own at)", () => {
    expect(lit(stages, edges, 3)).toEqual([["a"], ["b", "c"], ["c", "e"]]);
  });
});

describe("sizeOf", () => {
  it("grows with a grid body and honours an explicit width", () => {
    const plain = sizeOf({ label: "Box", width: 250 }, {});
    const grid = sizeOf({ label: "Box", width: 250, body: { grid: [[1, 2, 3, 4], [5, 6, 7, 8]] } }, {});
    expect(plain.w).toBe(250);
    expect(grid.h).toBeGreaterThan(plain.h);
  });
});

describe("encoderSpec", () => {
  const { base, edges, groups } = encoderSpec(values);
  const ids = base.map((s) => s.id);

  it("boxes come in data-flow order, with the two head lanes stacked in one column", () => {
    expect(ids).toEqual(["enc-in", "enc-h1", "enc-h2", "enc-cat", "enc-an1", "enc-w", "enc-n", "enc-an2"]);
    expect(base.find((s) => s.id === "enc-h2").stack).toBe(true);
    expect(base.map((s) => s.at)).toEqual([0, 1, 1, 2, 3, 4, 5, 6]);
  });

  it("has skip edges around self-attention and around the feed-forward part, lifted clear of the frame", () => {
    const skips = edges.filter((e) => e.route === "skip");
    expect(skips.map((e) => [e.source, e.target])).toEqual([["enc-in", "enc-an1"], ["enc-an1", "enc-an2"]]);
    for (const e of skips) expect(e.lift).toBeGreaterThan(0);
  });

  it("repeats: one group holds every box but the token row, badge text is x N layers", () => {
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe("× N layers");
    expect(groups[0].nodeIds).toEqual(ids.slice(1));
  });

  it("every edge joins boxes that exist", () => {
    for (const e of edges) {
      expect(ids).toContain(e.source);
      expect(ids).toContain(e.target);
    }
  });
});

describe("decoderSpec", () => {
  const { base, memory, edges, groups } = decoderSpec(values);
  const ids = base.map((s) => s.id);

  it("masked self-attention, cross-attention and the feed-forward part in order, with three Add & Norm boxes", () => {
    expect(ids).toEqual(["dec-in", "dec-ms", "dec-an1", "dec-xa", "dec-an2", "dec-w", "dec-n", "dec-an3"]);
    expect(base.filter((s) => /^Add & Norm/.test(s.label))).toHaveLength(3);
  });

  it("the encoder output feeds K and V of cross-attention, the first Add & Norm feeds Q", () => {
    const into = edges.filter((e) => e.target === "dec-xa").map((e) => [e.source, e.packet]);
    expect(into).toContainEqual([memory.id, "K, V: {{toyN}}×{{toyD}}"]);
    expect(into).toContainEqual(["dec-an1", "Q: 1×{{toyD}}"]);
  });

  it("has three skip edges and one repeat group", () => {
    expect(edges.filter((e) => e.route === "skip")).toHaveLength(3);
    expect(groups[0].label).toBe("× N layers");
  });
});

describe("GAP", () => {
  it("is a positive number", () => {
    expect(GAP).toBeGreaterThan(0);
  });
});
