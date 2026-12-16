// Shared unrolled-chain figure: helpers, packets that go from symbol to live value, the In -> Out strip, step clamping.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Unrolled, livePackets, perStep, sub } from "./unrolled.jsx";

const stages = [
  { id: "a", label: "Cell 1", at: 0, col: 0, body: { lines: ["h = {{h.0}}"] } },
  { id: "b", label: "Cell 2", at: 1, col: 1, body: { lines: ["h = {{h.1}}"] } },
];
const edges = [{ id: "ab", source: "a", target: "b", at: 1, idle: "h₁", live: "h₁ = {{h.0}}" }, { id: "loop", source: "b", target: "b", at: 1, idle: "back", live: "back", route: "loop" }];
const lit = [["a"], ["ab", "b"]];
const strip = [(v) => ({ input: [{ name: "x", value: v.h[0] }], output: [{ name: "h", value: v.h[1] }] }), undefined];
const values = { h: ["0.5000", "0.7500"] };
const show = (step, extra = {}) => render(<Unrolled stages={stages} edges={edges} lit={lit} strip={strip} step={step} values={values} animate={false} label="Chain" {...extra} />);
const list = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);

describe("pure helpers", () => {
  it("sub turns digits into subscripts and leaves other characters", () => {
    expect(sub(1)).toBe("₁");
    expect(sub(10)).toBe("₁₀");
    expect(sub("t2")).toBe("t₂");
  });

  it("perStep makes one stage per step with consecutive columns from col0", () => {
    const out = perStep(3, (t) => ({ id: `s${t}` }), 2);
    expect(out).toEqual([{ col: 2, id: "s0" }, { col: 3, id: "s1" }, { col: 4, id: "s2" }]);
  });

  it("livePackets gives the symbol before the step and the live text from it on, and drops the helper fields", () => {
    const out = livePackets(edges, 0);
    expect(out[0]).toEqual({ id: "ab", source: "a", target: "b", packet: "h₁" });
    expect(livePackets(edges, 1)[0].packet).toBe("h₁ = {{h.0}}");
    expect(livePackets(edges, 1)[1]).toEqual({ id: "loop", source: "b", target: "b", route: "loop", packet: "back" });
  });
});

describe("Unrolled", () => {
  it("is a named Flow group; a box shows its numbers once reached; the edge goes from symbol to value", () => {
    const { container, rerender } = show(0);
    expect(screen.getByRole("group", { name: "Chain" })).toBeInTheDocument();
    expect(container.querySelector('[data-node="a"]')).toHaveTextContent("h = 0.5000");
    expect(container.querySelector('[data-node="b"] .flow-line')).toBeNull();
    expect(list()).toContain("Cell 1 to Cell 2: h₁");
    rerender(<Unrolled stages={stages} edges={edges} lit={lit} strip={strip} step={1} values={values} animate={false} label="Chain" />);
    expect(container.querySelector('[data-node="b"]')).toHaveTextContent("h = 0.7500");
    expect(list()).toContain("Cell 1 to Cell 2: h₁ = 0.5000");
    expect(list()).toContain("from Cell 2 back to Cell 2: back");
  });

  it("lights the ids of the step: the box is current and the edge is active", () => {
    const { container } = show(1);
    expect(container.querySelector('[data-node="b"]')).toHaveAttribute("aria-current", "step");
    expect(container.querySelector('[data-node="a"]')).not.toHaveAttribute("aria-current");
    expect(container.querySelectorAll(".flow-edge[data-active]")).toHaveLength(1);
  });

  it("prints the In -> Out strip for the step, and nothing for a step without one", () => {
    const { container, rerender } = show(0);
    const group = screen.getByRole("group", { name: "Data at this step" });
    expect(group).toHaveTextContent("x = 0.5000");
    expect(group).toHaveTextContent("h = 0.7500");
    rerender(<Unrolled stages={stages} edges={edges} lit={lit} strip={strip} step={1} values={values} animate={false} label="Chain" />);
    expect(container.querySelector(".stepdata")).toBeNull();
  });

  it("clamps a step outside the lit list to the nearest step", () => {
    const { container, rerender } = show(9);
    expect(container.querySelector('[data-node="b"]')).toHaveAttribute("aria-current", "step");
    rerender(<Unrolled stages={stages} edges={edges} lit={lit} strip={strip} step={-3} values={values} animate={false} label="Chain" />);
    expect(container.querySelector('[data-node="a"]')).toHaveAttribute("aria-current", "step");
  });

  it("passes groups through to the Flow and works with no strip at all", () => {
    const { container } = show(0, { strip: undefined, groups: [{ id: "g", label: "Chain frame", nodeIds: ["a", "b"] }] });
    expect(container.querySelector(".flow-group-badge")).toHaveTextContent("Chain frame");
    expect(container.querySelector(".stepdata")).toBeNull();
  });

  it("a missing value throws like fill everywhere else", () => {
    expect(() => show(0, { values: { h: ["0.5"] } })).toThrow(/missing value/);
  });
});
