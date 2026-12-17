// Flow wrap={false}: a figure never cuts into bands (it scales or scrolls). Also the lane badge corner.
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Flow } from "./Flow.jsx";

// Five columns 220 apart: 1056 px natural width, 160 px boxes.
const row = [0, 1, 2, 3, 4].map((i) => ({ id: `n${i}`, label: `N${i}`, position: { x: i * 220, y: 0 } }));
const edges = row.slice(1).map((n, i) => ({ id: `e${i}`, source: `n${i}`, target: n.id }));

// Column width the scroller reports (useWidth reads clientWidth on .flow-scroll).
let view = 700;
let scrollWidth = 0;
const restore = [];
function stubProp(key, getter) {
  const desc = Object.getOwnPropertyDescriptor(Element.prototype, key);
  restore.push(() => (desc ? Object.defineProperty(Element.prototype, key, desc) : delete Element.prototype[key]));
  Object.defineProperty(Element.prototype, key, { configurable: true, get: getter });
}
beforeEach(() => {
  stubProp("clientWidth", function clientWidth() {
    return this.classList?.contains("flow-scroll") ? view : 0;
  });
  stubProp("scrollWidth", function sw() {
    return this.classList?.contains("flow-scroll") ? scrollWidth : 0;
  });
});
afterEach(() => {
  while (restore.length) restore.pop()();
  view = 700;
  scrollWidth = 0;
});

const draw = (props = {}) => render(<Flow nodes={row} edges={edges} label="Row" activeIds={[]} step={0} {...props} />);
const wrapEdges = (c) => c.querySelectorAll('.flow-edge[data-route="wrap"]').length;
const canvasWidth = (c) => parseFloat(c.querySelector(".flow-canvas").style.width);

describe("Flow wrap option", () => {
  it("default: a row too wide for the column is cut into bands (wrap edges appear)", () => {
    view = 700;
    expect(wrapEdges(draw().container)).toBeGreaterThan(0);
  });

  it("wrap={false}: the same row is never cut; it stays one canonical line", () => {
    view = 700;
    const { container } = draw({ wrap: false });
    expect(wrapEdges(container)).toBe(0);
    expect(canvasWidth(container)).toBeCloseTo(1056, 0);
  });

  it("wrap={false} that does not fit at 0.85 or more scrolls, with the cue, and never cuts", () => {
    view = 700; // 700 / 1056 = 0.66, under FIT_MIN: scroll
    scrollWidth = 1056;
    const { container } = draw({ wrap: false });
    expect(wrapEdges(container)).toBe(0);
    const scroller = container.querySelector(".flow-scroll");
    expect(scroller).toHaveAttribute("data-over");
    expect(container.querySelector(".flow-canvas").style.transform).toBe("");
  });

  it("wrap={false} scales a row that fits at FIT_MIN or more, and does not scroll", () => {
    view = 920; // 920 / 1056 = 0.871
    scrollWidth = 0;
    const { container } = draw({ wrap: false });
    expect(wrapEdges(container)).toBe(0);
    expect(container.querySelector(".flow-canvas").style.transform).toBe("scale(0.871)");
    expect(container.querySelector(".flow-scroll")).not.toHaveAttribute("data-over");
  });
});

describe("Flow lane badge corner", () => {
  // Two boxes in one column in a frame; a line that runs through the badge's right corner moves it left.
  const framed = (extra = []) => [
    { id: "a", label: "A", position: { x: 0, y: 0 } },
    { id: "b", label: "B", position: { x: 0, y: 200 } },
    ...extra,
  ];

  it("a lane badge with nothing crossing its corner sits at the right (data-corner=right)", () => {
    const { container } = render(<Flow nodes={framed()} edges={[]} groups={[{ id: "g", label: "Lane", nodeIds: ["a", "b"] }]} label="F" activeIds={[]} step={0} />);
    expect(container.querySelector(".flow-group-badge")).toHaveAttribute("data-corner", "right");
  });

  it("a line through the right corner moves the badge to the left (data-corner=left)", () => {
    const nodes = framed([{ id: "c", label: "C", position: { x: 280, y: -120 } }]);
    const edges = [{ id: "x", source: "c", target: "a", fromSide: "bottom", toSide: "top" }];
    const { container } = render(<Flow nodes={nodes} edges={edges} groups={[{ id: "g", label: "Lane", nodeIds: ["a", "b"] }]} label="F" activeIds={[]} step={0} />);
    expect(container.querySelector(".flow-group-badge")).toHaveAttribute("data-corner", "left");
  });
});
