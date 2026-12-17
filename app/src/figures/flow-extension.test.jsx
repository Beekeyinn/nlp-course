import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Flow } from "./Flow.jsx";
import { StageFlow, stageFlowProps } from "./StageFlow.jsx";
import { StepData } from "./StepData.jsx";
import { BOX_H, BOX_W, boxSize, edgeShape, gridText, layout } from "./flowGeometry.js";

const css = readFileSync(join(__dirname, "figures.css"), "utf8");
const at = (x, y = 0, extra = {}) => ({ position: { x, y }, ...extra });
const row = [
  { id: "a", label: "Embed", ...at(0) },
  { id: "b", label: "Attend", ...at(290) },
  { id: "c", label: "Feed forward", ...at(580) },
];
const list = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
const shape = (edge, nodes = row) => {
  const L = layout(nodes, [edge]);
  return { s: L.shapes[0], L };
};

describe("Flow: simple boxes keep today's look", () => {
  it("a plain box is BOX_W by BOX_H and a straight edge is still a <line>", () => {
    expect(boxSize({ label: "x", sub: "y" })).toEqual({ w: BOX_W, h: BOX_H });
    expect(BOX_H).toBe(64);
    const { container } = render(<Flow nodes={row} edges={[{ id: "e", source: "a", target: "b" }]} label="Plain" />);
    expect(container.querySelector("line.flow-edge")).not.toBeNull();
    expect(container.querySelector("path.flow-edge")).toBeNull();
    expect(container.querySelector(".flow-dot-path")).toBeNull();
  });

  it("with no overhang the canvas is exactly the boxes plus padding (no shift)", () => {
    const L = layout(row, [{ id: "e", source: "a", target: "b" }]);
    expect(L.byId.get("a")).toMatchObject({ x: 8, y: 8, w: 160, h: 64 });
    expect(L.width).toBe(580 + 8 + 160 + 8);
    expect(L.height).toBe(8 + 64 + 8);
  });

  it("unknown edge or group nodes still throw", () => {
    expect(() => render(<Flow nodes={row} edges={[{ id: "bad", source: "a", target: "zz", route: "loop" }]} label="x" />)).toThrow(/Flow edge "bad": unknown node "zz"/);
    expect(() => render(<Flow nodes={row} groups={[{ id: "g", label: "x2", nodeIds: ["a", "nope"] }]} label="x" />)).toThrow(/Flow group "g": unknown node "nope"/);
  });
});

describe("Flow: edge routing", () => {
  it("loop: a rounded path over the boxes, from top to top, arrow-capped like other edges", () => {
    const { container } = render(<Flow nodes={row} edges={[{ id: "loop", source: "c", target: "a", route: "loop" }]} label="Loop" />);
    const p = container.querySelector("path.flow-edge");
    expect(p).toHaveAttribute("data-route", "loop");
    expect(p.getAttribute("d")).toMatch(/^M[\d. ]+ L[\d. ]+ Q/);
    expect(p).toHaveAttribute("marker-end");
  });

  it("loop arcs above the highest box between its ends, and the canvas grows (shifts) so nothing clips", () => {
    const { s, L } = shape({ id: "e", source: "c", target: "a", route: "loop" });
    expect(s.kind).toBe("path");
    // Layout shifted down by the overhang: the arc starts at the canvas padding and every box sits below it.
    expect(s.bbox.minY).toBe(8);
    expect(L.byId.get("a").y).toBeGreaterThan(8);
    const arcTop = Math.min(...[...s.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => Number(m[2])));
    expect(arcTop).toBeGreaterThanOrEqual(0);
  });

  it("loop on the bottom: both ends on the bottom side arc below, label sits below", () => {
    const { s, L } = shape({ id: "e", source: "c", target: "a", route: "loop", fromSide: "bottom", toSide: "bottom", packet: "h" });
    const bottom = Math.max(...[...L.byId.values()].map((b) => b.y + b.h));
    expect(s.bbox.maxY).toBeGreaterThan(bottom);
    expect(s.side).toBe("below");
    expect(L.height).toBeGreaterThan(bottom + 8);
  });

  it("self loop: leaves the right of the top edge and re-enters its left (two distinct points)", () => {
    const { s, L } = shape({ id: "e", source: "b", target: "b", route: "loop" });
    const b = L.byId.get("b");
    expect(s.sx).toBeCloseTo(b.x + b.w * 0.7);
    expect(s.tx).toBeCloseTo(b.x + b.w * 0.3);
    expect(s.sy).toBe(b.y);
    expect(s.ty).toBe(b.y);
  });

  it("skip: arcs over the box it passes, dashed, from a to c", () => {
    const { container } = render(<Flow nodes={row} edges={[{ id: "skip", source: "a", target: "c", route: "skip" }]} label="Skip" />);
    const p = container.querySelector("path.flow-edge");
    expect(p).toHaveAttribute("data-route", "skip");
    expect(css).toMatch(/\.flow-edge\[data-route="skip"\]\s*\{[^}]*stroke-dasharray/);
    const L = layout(row, [{ id: "skip", source: "a", target: "c", route: "skip" }]);
    const mid = L.byId.get("b");
    expect(L.shapes[0].bbox.minY).toBeLessThan(mid.y);
  });

  it("an arc clears a taller box in its way", () => {
    const tall = [row[0], { ...row[1], position: { x: 290, y: 0 }, height: 140 }, row[2]];
    const L = layout(tall, [{ id: "s", source: "a", target: "c", route: "skip" }]);
    expect(L.shapes[0].bbox.minY).toBeLessThan(L.byId.get("b").y);
  });

  it("stacked boxes: a straight edge from bottom to top is vertical and its label sits right", () => {
    const stack = [{ id: "t", label: "Top", ...at(0, 0) }, { id: "u", label: "Under", ...at(0, 120) }];
    const { s, L } = shape({ id: "v", source: "t", target: "u", fromSide: "bottom", toSide: "top", packet: "[1]" }, stack);
    const t = L.byId.get("t");
    expect(s.kind).toBe("line");
    expect(s.sx).toBe(t.x + t.w / 2);
    expect(s.sx).toBe(s.tx);
    expect(s.sy).toBe(t.y + t.h);
    expect(s.side).toBe("right");
  });

  it("mixed sides make an elbow, same-axis opposite sides stay direct", () => {
    const stack = [{ id: "t", label: "Top", ...at(0, 0) }, { id: "u", label: "Under", ...at(300, 120) }];
    const elbow = shape({ id: "e", source: "t", target: "u", route: "skip", fromSide: "bottom", toSide: "left" }, stack).s;
    expect(elbow.d.match(/Q/g)).toHaveLength(1);
    const direct = shape({ id: "d", source: "t", target: "u", route: "skip", fromSide: "right", toSide: "left" }, stack).s;
    expect(direct.d).not.toMatch(/Q/);
  });

  it("horizontal same-side arcs go around the right edge of the boxes", () => {
    const { s, L } = shape({ id: "e", source: "c", target: "c", route: "loop", fromSide: "right", toSide: "right" });
    const c = L.byId.get("c");
    expect(s.bbox.maxX).toBeGreaterThan(c.x + c.w);
    expect(L.width).toBeGreaterThan(c.x + c.w + 8);
  });

  it("the dot of a curved edge carries the path and the rest distance as custom properties; straight dots keep left/top", () => {
    const { container } = render(
      <Flow
        nodes={row}
        edges={[
          { id: "loop", source: "c", target: "a", route: "loop" },
          { id: "e", source: "a", target: "b" },
        ]}
        activeIds={["loop", "e"]}
        step={1}
        label="Dots"
      />,
    );
    const [curved, straight] = container.querySelectorAll(".flow-dot");
    expect(curved).toHaveClass("flow-dot-path");
    expect(curved.style.getPropertyValue("--op")).toMatch(/^path\("M[\d. ]+/);
    expect(Number.parseFloat(curved.style.getPropertyValue("--rest"))).toBeGreaterThan(0);
    expect(straight).not.toHaveClass("flow-dot-path");
    expect(straight.style.left).not.toBe("");
  });

  it("a curved dot moves only on a forward step with animate; otherwise it rests static", () => {
    const edges = [{ id: "loop", source: "c", target: "a", route: "loop" }];
    const props = { nodes: row, edges, activeIds: ["loop"], label: "Dot" };
    const { container, rerender } = render(<Flow {...props} step={0} animate />);
    rerender(<Flow {...props} step={1} animate />);
    expect(container.querySelector(".flow-dot-path")).toHaveClass("flow-dot-move");
    rerender(<Flow {...props} step={2} animate={false} />);
    expect(container.querySelector(".flow-dot-path")).not.toHaveClass("flow-dot-move");
  });

  it("CSS: offset-path only under @supports, with a static fallback and no layout properties animated", () => {
    expect(css).toMatch(/@supports \(offset-path: path\("M0 0L1 1"\)\)/);
    expect(css).toMatch(/\.flow-dot-path \{ left: var\(--lx\); top: var\(--ly\); \}/);
    expect(css).toMatch(/@keyframes flow-dot-path \{ from \{ offset-distance: 0px; \} \}/);
  });

  it("the packet label of a curved edge is visible text in the aria-hidden overlay", () => {
    const { container } = render(<Flow nodes={row} edges={[{ id: "e", source: "c", target: "a", route: "loop", packet: "h_t" }]} label="Label" />);
    const lab = screen.getByText("h_t");
    expect(lab.closest(".flow-overlay")).toHaveAttribute("aria-hidden", "true");
    expect(lab).toHaveAttribute("data-side", "above");
    expect(container.querySelectorAll(".flow-packet")).toHaveLength(1);
  });

  it("the hidden list names loop and skip edges", () => {
    render(
      <Flow
        nodes={row}
        edges={[
          { id: "e1", source: "a", target: "b" },
          { id: "e2", source: "a", target: "c", route: "skip", packet: "x" },
          { id: "e3", source: "b", target: "b", route: "loop" },
          { id: "e4", source: "c", target: "a", route: "loop" },
        ]}
        label="List"
      />,
    );
    expect(list()).toEqual(["Embed to Attend", "Embed skips to Feed forward: x", "from Attend back to Attend", "from Feed forward back to Embed"]);
  });

  it("elbow: perpendicular sides give one bend; same-axis opposite sides give none", () => {
    const stack = [{ id: "t", label: "Top", ...at(0, 0) }, { id: "u", label: "Under", ...at(300, 120) }];
    const bent = shape({ id: "e", source: "t", target: "u", route: "elbow", fromSide: "right", toSide: "top" }, stack).s;
    expect(bent.kind).toBe("path");
    expect(bent.d.match(/Q/g)).toHaveLength(1);
    const direct = shape({ id: "d", source: "t", target: "u", route: "elbow", fromSide: "right", toSide: "left" }, stack).s;
    expect(direct.d).not.toMatch(/Q/);
  });

  it("elbow: the hidden list reads 'A to B' (not 'from A back to B'), and the edge is not dashed", () => {
    const { container } = render(<Flow nodes={row} edges={[{ id: "el", source: "a", target: "c", route: "elbow", fromSide: "right", toSide: "top" }]} label="Elbow" />);
    expect(list()).toEqual(["Embed to Feed forward"]);
    const path = container.querySelector('.flow-edge[data-edge="el"]');
    expect(path.tagName.toLowerCase()).toBe("path");
    expect(path).toHaveAttribute("data-route", "elbow");
    expect(path).not.toHaveAttribute("data-route", "skip");
    expect(path).not.toHaveAttribute("stroke-dasharray");
    expect(css).not.toMatch(/data-route="elbow"[^}]*dasharray/);
  });
});

describe("Flow: box body (lines and grid)", () => {
  const body = {
    id: "s",
    label: "Scores",
    sub: "Q K^T",
    ...at(0),
    lines: ["d_k = 2", "scale 1.4142"],
    grid: [
      [2, 1],
      [0.5, -0.4161],
    ],
    hi: { row: 1, col: 1 },
    digits: 2,
    gridLabel: "Scores",
  };

  it("grows in height with its lines and rows; width stays BOX_W for a narrow grid", () => {
    const { w, h } = boxSize(body);
    expect(w).toBe(BOX_W);
    expect(h).toBeGreaterThan(BOX_H);
    const more = boxSize({ ...body, grid: [...body.grid, [1, 2], [3, 4]] });
    expect(more.h).toBeGreaterThan(h);
  });

  it("a wide grid widens the box; explicit width and height win", () => {
    const wide = boxSize({ label: "W", grid: [[1, 2, 3, 4, 5, 6, 7]], digits: 4 });
    expect(wide.w).toBeGreaterThan(BOX_W);
    expect(boxSize({ ...body, width: 200, height: 150 })).toEqual({ w: 200, h: 150 });
  });

  it("prints lines and cells with fmt and the node's digits", () => {
    const { container } = render(<Flow nodes={[body]} label="Body" />);
    expect([...container.querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["d_k = 2", "scale 1.4142"]);
    expect([...container.querySelectorAll(".flow-cell")].map((l) => l.textContent)).toEqual(["2.00", "1.00", "0.50", "-0.42"]);
  });

  it("marks the highlighted cell with data-hi (a cell, a row or a column)", () => {
    const marked = (hi) => {
      const { container, unmount } = render(<Flow nodes={[{ ...body, hi }]} label="Hi" />);
      const out = [...container.querySelectorAll(".flow-cell")].map((c) => c.hasAttribute("data-hi"));
      unmount();
      return out;
    };
    expect(marked({ row: 1, col: 1 })).toEqual([false, false, false, true]);
    expect(marked({ row: 0 })).toEqual([true, true, false, false]);
    expect(marked({ col: 0 })).toEqual([true, false, true, false]);
    expect(marked(undefined)).toEqual([false, false, false, false]);
  });

  it("the grid picture is aria-hidden; sr-only text gives the same numbers and the mark, not a table", () => {
    const { container } = render(<Flow nodes={[body]} label="Body" />);
    expect(container.querySelector(".flow-grid")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("table, [role='table'], [role='grid'], [role='cell']")).toBeNull();
    const sr = container.querySelector(".flow-box .sr-only");
    expect(sr.textContent).toBe("Scores, 2 by 2. row 1: 2.00, 1.00. row 2: 0.50, -0.42. marked: row 2, column 2.");
    expect(gridText({ grid: [[1]], hi: { col: 0 } })).toBe("Values, 1 by 1. row 1: 1.0000. marked: column 1.");
  });

  it("a box with a body and maths is still one button whose name starts with its label", () => {
    render(<Flow nodes={[{ ...body, math: { title: "Scores", content: <p>m</p> } }]} label="Body" />);
    const btn = screen.getByRole("button", { name: /^Scores/ });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveAccessibleName(expect.stringContaining("d_k = 2"));
  });

  it("canvas and the ReactFlow node take the grown height, so the next box clears it", () => {
    const L = layout([body], []);
    expect(L.byId.get("s").h).toBe(boxSize(body).h);
    expect(L.height).toBe(8 + boxSize(body).h + 8);
  });

  it("text colours inside the body are tokens (ink on the cell surface), never a literal", () => {
    for (const sel of [".flow-line", ".flow-cell", ".flow-cell[data-hi]", ".flow-group-badge"]) {
      const block = new RegExp(`${sel.replace(/[.[\]]/g, "\\$&")}\\s*\\{([^}]*)\\}`).exec(css)[1];
      expect(block).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(/i);
    }
    expect(/\.flow-cell\s*\{([^}]*)\}/.exec(css)[1]).toMatch(/color: var\(--ink\)/);
    expect(/\.flow-cell\s*\{([^}]*)\}/.exec(css)[1]).toMatch(/background: var\(--surface\)/);
  });
});

describe("Flow: box state", () => {
  const stateful = row.map((n, i) => ({ ...n, reachedAt: i, op: "waits", out: `result ${i}` }));
  const state = (container, id) => container.querySelector(`[data-node="${id}"]`).getAttribute("data-state");

  it("idle before, active at, done after: computed from step, with op before and out once reached", () => {
    const { container } = render(<Flow nodes={stateful} activeIds={["b"]} step={1} label="State" />);
    expect(["a", "b", "c"].map((id) => state(container, id))).toEqual(["done", "active", "idle"]);
    expect([...container.querySelectorAll(".flow-sub")].map((s) => s.textContent)).toEqual(["result 0", "result 1", "waits"]);
    expect(container.querySelector('[data-node="b"]')).toHaveAttribute("aria-current", "step");
  });

  it("done differs from idle without colour: a check mark (aria-hidden) and a solid vs dashed border", () => {
    const { container } = render(<Flow nodes={stateful} activeIds={["b"]} step={1} label="State" />);
    expect(container.querySelector('[data-node="a"] .flow-done')).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[data-node="c"] .flow-done')).toBeNull();
    expect(css).toMatch(/\.flow-box\[data-state="idle"\]\s*\{\s*border-style: dashed/);
    expect(css).toMatch(/\.flow-box\[data-state="done"\]\s*\{\s*border-style: solid/);
  });

  it("assistive tech hears done on done boxes only", () => {
    render(<Flow nodes={stateful} activeIds={["b"]} step={1} label="State" />);
    expect(screen.getByText("Embed").closest(".flow-box")).toHaveTextContent("(done)");
    expect(screen.getByText("Feed forward").closest(".flow-box")).not.toHaveTextContent("(done)");
  });

  it("without reachedAt nothing gets a state, except an active box (activeIds API unchanged)", () => {
    const { container } = render(<Flow nodes={row} activeIds={["a"]} step={0} label="Old" />);
    expect(container.querySelector('[data-node="a"]')).toHaveAttribute("data-state", "active");
    expect(container.querySelector('[data-node="b"]')).not.toHaveAttribute("data-state");
  });

  it("an explicit state wins", () => {
    const { container } = render(<Flow nodes={[{ ...row[0], state: "done" }]} label="Explicit" />);
    expect(state(container, "a")).toBe("done");
  });

  it("bodyOnReach shows lines only once reached, while the height stays reserved", () => {
    const n = { ...row[0], reachedAt: 1, lines: ["v = 3", "w = 4", "z = 5"], bodyOnReach: true };
    const { container, rerender } = render(<Flow nodes={[n]} step={0} label="Body" />);
    expect(container.querySelector(".flow-line")).toBeNull();
    const idleHeight = layout([n], []).byId.get("a").h;
    rerender(<Flow nodes={[n]} step={1} activeIds={["a"]} label="Body" />);
    expect(container.querySelector(".flow-line")).toHaveTextContent("v = 3");
    expect(layout([n], []).byId.get("a").h).toBe(idleHeight);
    expect(idleHeight).toBeGreaterThan(BOX_H);
  });
});

describe("Flow: groups", () => {
  it("draws a dashed frame with the badge behind the member boxes, aria-hidden, sized from them", () => {
    const groups = [{ id: "g", label: "x6 layers", nodeIds: ["a", "b"] }];
    const { container } = render(<Flow nodes={row} groups={groups} label="Group" />);
    const frame = container.querySelector(".flow-group");
    expect(frame.closest(".flow-groups")).toHaveAttribute("aria-hidden", "true");
    expect(frame).toHaveTextContent("x6 layers");
    const L = layout(row, [], groups);
    expect(L.rects[0].w).toBeGreaterThan(290 + 160);
    expect(css).toMatch(/\.flow-group\s*\{[^}]*border: 1px dashed/);
    // Frame comes before the xyflow canvas, so boxes paint over it.
    expect(frame.closest(".flow-groups").nextElementSibling).toHaveClass("react-flow");
  });

  it("the hidden list names the group and its members; its head room is inside the canvas", () => {
    const groups = [{ id: "g", label: "x6 layers", nodeIds: ["a", "b"] }];
    render(<Flow nodes={row} groups={groups} label="Group" />);
    expect(list()).toEqual(["x6 layers: Embed, Attend"]);
    expect(layout(row, [], groups).rects[0].y).toBeGreaterThanOrEqual(0);
  });
});

// Wrapped Flow: five boxes in one row cut into bands by a narrow column (stubbed clientWidth on the scroller).
describe("Flow: wrapped bands", () => {
  const row5 = [0, 1, 2, 3, 4].map((i) => ({ id: `n${i}`, label: `Stage ${i}`, position: { x: i * 220, y: 0 } }));
  const chainEdges = [0, 1, 2, 3].map((i) => ({ id: `c${i}`, source: `n${i}`, target: `n${i + 1}` }));
  let restoreWidth;
  let restoreRect;
  let scrollIntoView;
  let scrolled;
  let styleEl;

  // Real scroller width as useWidth reads it on mount. Only .flow-scroll reports it.
  function stubColumn(width) {
    const orig = Object.getOwnPropertyDescriptor(Element.prototype, "clientWidth");
    Object.defineProperty(Element.prototype, "clientWidth", {
      configurable: true,
      get() {
        return this.classList?.contains("flow-scroll") ? width : 0;
      },
    });
    restoreWidth = () => (orig ? Object.defineProperty(Element.prototype, "clientWidth", orig) : delete Element.prototype.clientWidth);
  }

  // Viewport geometry: the scroller is on screen; the lit box sits at litTop in the viewport.
  function stubRects(litId, litTop) {
    const orig = HTMLElement.prototype.getBoundingClientRect;
    const at = (top, h) => ({ top, bottom: top + h, left: 0, right: 0, width: 0, height: h, x: 0, y: top, toJSON() {} });
    HTMLElement.prototype.getBoundingClientRect = function rect() {
      if (this.classList?.contains("flow-scroll")) return at(0, 600);
      if (this.dataset?.node === litId) return at(litTop, 64);
      return at(0, 0);
    };
    return () => {
      HTMLElement.prototype.getBoundingClientRect = orig;
    };
  }

  // Vitest skips CSS imports: inject figures.css so the dash rule is computed.
  beforeAll(() => {
    styleEl = document.createElement("style");
    styleEl.textContent = css;
    document.head.appendChild(styleEl);
  });
  afterAll(() => styleEl.remove());
  beforeEach(() => {
    scrolled = [];
    scrollIntoView = vi.fn(function scrollIntoViewSpy() {
      scrolled.push(this);
    });
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterEach(() => {
    restoreWidth?.();
    restoreRect?.();
    restoreWidth = undefined;
    restoreRect = undefined;
    delete Element.prototype.scrollIntoView;
    vi.restoreAllMocks();
  });

  it("draws one frame per band a group touches; the badge rides the first frame only", () => {
    stubColumn(700);
    // n1..n3 span three columns: no 700 px cut keeps them whole, so the group splits across the band edge
    const groups = [{ id: "g", label: "Pair", nodeIds: ["n1", "n2", "n3"] }];
    const { container } = render(<Flow nodes={row5} edges={chainEdges} groups={groups} label="Cut" />);
    const frames = [...container.querySelectorAll(".flow-group")];
    expect(frames).toHaveLength(2);
    expect(frames[0].style.top).not.toBe(frames[1].style.top);
    expect(frames[0].querySelector(".flow-group-badge")).toHaveTextContent("Pair");
    expect(frames[1].querySelector(".flow-group-badge")).toBeNull();
  });

  it("a skip edge cut by the band stays dashed: its path carries data-route skip", () => {
    stubColumn(700);
    const edges = [...chainEdges, { id: "sk", source: "n1", target: "n3", route: "skip" }];
    const { container } = render(<Flow nodes={row5} edges={edges} label="Skip" />);
    const path = container.querySelector('.flow-edge[data-route="skip"]');
    expect(path).not.toBeNull();
    expect(path.tagName.toLowerCase()).toBe("path");
    expect(getComputedStyle(path).strokeDasharray).toBe("6 4");
  });

  it("a step that lights a box below the fold scrolls that box into view, block nearest, and never the page", () => {
    stubColumn(300);
    const { container, rerender } = render(<Flow nodes={row5} edges={chainEdges} activeIds={[]} step={0} label="Wrapped" />);
    expect(container.querySelectorAll(".flow-group").length).toBe(0);
    restoreRect = stubRects("n4", 900);
    rerender(<Flow nodes={row5} edges={chainEdges} activeIds={["n4"]} step={1} label="Wrapped" />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: "nearest" }));
    expect(scrolled[0]).toBe(container.querySelector('[data-node="n4"]'));
  });

  it("does not scroll a lit box that is already inside the viewport", () => {
    stubColumn(300);
    const { rerender } = render(<Flow nodes={row5} edges={chainEdges} activeIds={[]} step={0} label="Wrapped" />);
    restoreRect = stubRects("n4", 120);
    rerender(<Flow nodes={row5} edges={chainEdges} activeIds={["n4"]} step={1} label="Wrapped" />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("does not scroll on mount, and not again on a re-render at the same step", () => {
    stubColumn(300);
    restoreRect = stubRects("n4", 900);
    const { rerender } = render(<Flow nodes={row5} edges={chainEdges} activeIds={["n4"]} step={1} label="Wrapped" />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    rerender(<Flow nodes={row5} edges={chainEdges} activeIds={["n4"]} step={1} label="Wrapped" />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("does not scroll the page when the diagram is not wrapped, even for a box below the fold", () => {
    stubColumn(2000);
    restoreRect = stubRects("n4", 900);
    const { rerender } = render(<Flow nodes={row5} edges={chainEdges} activeIds={[]} step={0} label="Flat" />);
    rerender(<Flow nodes={row5} edges={chainEdges} activeIds={["n4"]} step={1} label="Flat" />);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});

describe("Flow: attribution and licences", () => {
  it("hideAttribution: no xyflow link anywhere in a rendered Flow or Network", async () => {
    const { Network } = await import("./Network.jsx");
    const a = render(<Flow nodes={row} edges={[{ id: "e", source: "a", target: "b" }]} label="Flow" />);
    const b = render(<Network nodes={[{ id: "n", label: "N", href: "#/n", position: { x: 0, y: 0 } }]} label="Map" />);
    for (const { container } of [a, b]) {
      expect(container.querySelector(".react-flow__attribution")).toBeNull();
      expect(container.querySelector('a[href^="https://reactflow.dev"], a[href*="xyflow"]')).toBeNull();
    }
  });

  it("the licence notice for the hidden attribution ships at the repo root", () => {
    const text = readFileSync(join(process.cwd(), "THIRD-PARTY-LICENSES.md"), "utf8");
    expect(text).toMatch(/@xyflow\/react/);
    expect(text).toMatch(/MIT License/);
    expect(text).toMatch(/Copyright \(c\) 2019-2025 webkid GmbH/);
  });
});

describe("StageFlow", () => {
  const stages = [
    { id: "in", label: "Input", op: "tokens", out: "{{n}} tokens", lines: ["$n$ = {{n}}"], title: "Input" },
    {
      id: "emb",
      label: "Embed",
      op: "lookup",
      out: "done",
      body: (v) => ({ grid: [[v.n, 1]], digits: 0, gridLabel: "Vectors" }),
    },
    { id: "out", label: "Output", op: "softmax", out: "p = {{p}}", row: 1, col: 1, body: { lines: ["p = {{p}}"] } },
  ];
  const values = { n: 3, p: 0.5 };
  const props = (step, extra = {}) => stageFlowProps({ stages, packets: ["{{n}} ids", "vectors"], step, values, ...extra });

  it("turns stages into nodes, a chain of edges and lit ids (stage plus the edges into it)", () => {
    const f = props(1);
    expect(f.nodes.map((n) => n.id)).toEqual(["in", "emb", "out"]);
    expect(f.edges).toEqual([
      { id: "e0", source: "in", target: "emb", packet: "3 ids" },
      { id: "e1", source: "emb", target: "out", packet: "vectors" },
    ]);
    expect(f.activeIds).toEqual(["e0", "emb"]);
    expect(props(0).activeIds).toEqual(["in"]);
    expect(props(99).activeIds).toEqual(["e1", "out"]);
  });

  it("step is not clamped to the stage count: more steps than boxes keep the real step and light per step via active", () => {
    expect(props(99).step).toBe(99);
    expect(props(5).step).toBe(5);
    const active = [["in"], ["in"], ["emb"], ["emb"], ["out"], ["out"]];
    expect(props(3, { active }).activeIds).toEqual(["emb"]);
    expect(props(3, { active }).step).toBe(3);
    expect(props(5, { active }).activeIds).toEqual(["out"]);
  });

  it("reachedAt = stage index, op/out are filled from values, a negative step is 0", () => {
    const f = props(0);
    expect(f.nodes.map((n) => n.reachedAt)).toEqual([0, 1, 2]);
    expect(f.nodes[0]).toMatchObject({ op: "tokens", out: "3 tokens", bodyOnReach: true });
    expect(props(-4).step).toBe(0);
  });

  it("lays out columns by index and lanes by row with default size, and grows lanes with a body", () => {
    const f = props(0);
    expect(f.nodes[0].position).toEqual({ x: 0, y: 0 });
    expect(f.nodes[1].position.x).toBe(BOX_W + 130);
    expect(f.nodes[2].position.y).toBeGreaterThan(BOX_H);
    const plain = stageFlowProps({ stages: stages.map((s) => ({ id: s.id, label: s.label, row: s.row, col: s.col })), step: 0 });
    expect(plain.nodes[2].position.y).toBe(64 + 32);
  });

  it("explicit edges (branch, merge, loop) and an active override are honoured", () => {
    const edges = [
      { source: "in", target: "emb" },
      { id: "back", source: "out", target: "emb", route: "loop", packet: "{{n}} fed back" },
    ];
    const f = props(2, { edges, active: [["in"], ["emb"], ["back", "out"]] });
    expect(f.edges.map((e) => e.id)).toEqual(["e0", "back"]);
    expect(f.edges[1]).toMatchObject({ route: "loop", packet: "3 fed back" });
    expect(f.activeIds).toEqual(["back", "out"]);
  });

  it("a loop edge lights with the stage it leaves, a forward edge with the stage it feeds, and at overrides", () => {
    const edges = [
      { id: "fwd", source: "in", target: "emb" },
      { id: "back", source: "out", target: "in", route: "loop" },
      { id: "late", source: "in", target: "out", route: "skip", at: 1 },
    ];
    expect(props(0, { edges }).activeIds).toEqual(["in"]);
    expect(props(1, { edges }).activeIds).toEqual(["fwd", "late", "emb"]);
    expect(props(2, { edges }).activeIds).toEqual(["back", "out"]);
    expect(props(1, { edges }).edges.every((e) => !("at" in e))).toBe(true);
  });

  it("dialog maths comes from lines (templates filled); no lines, no dialog", () => {
    const f = props(0);
    expect(f.nodes[0].math.title).toBe("Input");
    expect(f.nodes[1].math).toBeUndefined();
  });

  it("a missing value throws, like fill everywhere else", () => {
    expect(() => stageFlowProps({ stages, packets: ["{{missing}}", "x"], step: 0, values })).toThrow(/missing value/);
  });

  it("renders: boxes by state, body numbers once reached, a group and the extra Flow props", () => {
    const { container, rerender } = render(<StageFlow stages={stages} packets={["a", "b"]} step={0} values={values} label="Pipeline" groups={[{ id: "g", label: "x2", nodeIds: ["emb", "out"] }]} />);
    expect(screen.getByRole("group", { name: "Pipeline" })).toBeInTheDocument();
    expect(container.querySelector(".flow-cell")).toBeNull();
    rerender(<StageFlow stages={stages} packets={["a", "b"]} step={1} values={values} label="Pipeline" />);
    expect(container.querySelector(".flow-cell")).toHaveTextContent("3");
    expect(container.querySelector('[data-node="in"]')).toHaveAttribute("data-state", "done");
    expect(container.querySelector('[data-node="emb"]')).toHaveAttribute("aria-current", "step");
    expect(container.querySelector('[data-node="out"]')).toHaveAttribute("data-state", "idle");
  });
});

describe("StepData", () => {
  it("shows In and Out with printed values, named, with a decorative arrow", () => {
    const { container } = render(
      <StepData
        label="Softmax"
        input={[{ name: "scores", value: [2, 1] }]}
        output={[{ name: "weights", value: [0.66982, 0.33018] }, { value: "sums to 1" }]}
      />,
    );
    const group = screen.getByRole("group", { name: "Softmax" });
    expect(within(group).getByText("In")).toBeInTheDocument();
    expect(group).toHaveTextContent("scores = [2.0000, 1.0000]");
    expect(group).toHaveTextContent("weights = [0.6698, 0.3302]");
    expect(group).toHaveTextContent("sums to 1");
    expect(container.querySelector(".stepdata-arrow")).toHaveAttribute("aria-hidden", "true");
  });

  it("digits applies to scalars and matrices; one side alone has no arrow; nothing renders nothing", () => {
    const { container, rerender } = render(<StepData input={[{ value: 1.23456 }, { value: [[1, 2]] }]} digits={2} />);
    expect(container).toHaveTextContent("1.23");
    expect(container).toHaveTextContent("[[1.00, 2.00]]");
    expect(container.querySelector(".stepdata-arrow")).toBeNull();
    rerender(<StepData />);
    expect(container.querySelector(".stepdata")).toBeNull();
  });

  it("wraps: the strip is a wrapping flex row, so 320 px never scrolls it sideways", () => {
    expect(/\.stepdata\s*\{([^}]*)\}/.exec(css)[1]).toMatch(/flex-wrap: wrap/);
    expect(/\.stepdata-side dd\s*\{([^}]*)\}/.exec(css)[1]).toMatch(/overflow-wrap: anywhere/);
  });

  it("the arrow rides with Out: arrow and Out sit in one .stepdata-to, so a wrap never strands the arrow at a line end", () => {
    const { container } = render(<StepData input={[{ name: "x", value: 1 }]} output={[{ name: "y", value: 2 }]} />);
    const to = container.querySelector(".stepdata-to");
    expect(to).not.toBeNull();
    expect(to.querySelector(".stepdata-arrow")).not.toBeNull();
    expect(to.querySelector(".stepdata-side")).toHaveTextContent("Out");
    expect(container.querySelector(".stepdata-side")).toHaveTextContent("In");
    expect(container.querySelector(".stepdata-side").closest(".stepdata-to")).toBeNull();
  });
});

describe("reflow at 320 px", () => {
  it("a tall or wide body box stays inside the Flow's own scroller (no page overflow): only .flow-scroll scrolls", () => {
    expect(/\.flow-scroll\s*\{([^}]*)\}/.exec(css)[1]).toMatch(/max-width: 100%;\s*overflow-x: auto/);
    expect(/\.flow\s*\{([^}]*)\}/.exec(css)[1]).toMatch(/min-width: 0/);
    const wide = { id: "w", label: "Wide", ...at(0), grid: [[1, 2, 3, 4, 5, 6, 7, 8]] };
    const { container } = render(<Flow nodes={[wide]} label="Wide" />);
    expect(container.querySelector(".flow-scroll")).not.toBeNull();
    expect(Number.parseFloat(container.querySelector(".flow-canvas").style.width)).toBeGreaterThan(320);
  });
});

describe("edgeShape numbers", () => {
  it("straight default equals the old geometry: right-middle to left-middle, dot rests DOT_BACK before the tip", () => {
    const L = layout(row, [{ id: "e", source: "a", target: "b" }]);
    const s = L.shapes[0];
    expect(s).toMatchObject({ sx: 168, sy: 40, tx: 298, ty: 40, ex: 282, ey: 40, mx: 233, my: 40, side: "above" });
    expect(edgeShape({ id: "e", source: "a", target: "b" }, L.byId).kind).toBe("line");
  });
});

describe("Flow: edge identity and paint order", () => {
  const edges = [
    { id: "x", source: "a", target: "b" },
    { id: "y", source: "b", target: "c" },
  ];

  it("every edge element carries data-edge, and the lit edge is painted after every unlit one", () => {
    const { container } = render(<Flow nodes={row} edges={edges} activeIds={["x"]} step={0} animate={false} label="Paint" />);
    const els = [...container.querySelectorAll(".flow-edge")];
    expect(els.map((el) => el.getAttribute("data-edge"))).toEqual(["y", "x"]);
    expect(els.map((el) => el.hasAttribute("data-active"))).toEqual([false, true]);
  });

  it("a lit edge is found by its data-edge id, whatever its place in the edge list", () => {
    const { container } = render(<Flow nodes={row} edges={edges} activeIds={["y"]} step={0} animate={false} label="Find" />);
    expect(container.querySelector('.flow-edge[data-edge="y"]')).toHaveAttribute("data-active");
    expect(container.querySelector('.flow-edge[data-edge="x"]')).not.toHaveAttribute("data-active");
  });
});

describe("StageFlow: the gap grows to the widest straight-edge packet label", () => {
  const stages = [
    { id: "a", label: "A" },
    { id: "b", label: "B" },
  ];
  const x1 = (props) => props.nodes[1].position.x;

  it("a long packet label widens the gap to label width + 24 (7.3 px a char + 8 chip, then 2 arrowheads of 10 + 4 air)", () => {
    const long = "[0.1234, 0.5678, 0.9012]"; // 24 chars
    const f = stageFlowProps({ stages, packets: [long], step: 0 });
    expect(x1(f)).toBeCloseTo(BOX_W + 24 * 7.3 + 8 + 24, 5);
  });

  it("a short label keeps the 130 px floor", () => {
    expect(x1(stageFlowProps({ stages, packets: ["[1]"], step: 0 }))).toBe(BOX_W + 130);
  });

  it("a loop edge's label does not widen the gap (only straight edges take part)", () => {
    const edges = [{ id: "l", source: "a", target: "b", route: "loop", packet: "[0.1234, 0.5678, 0.9012]" }];
    expect(x1(stageFlowProps({ stages, edges, step: 0 }))).toBe(BOX_W + 130);
  });
});
