// GatedCell: spec -> Flow plus In -> Out strip. A tiny two-box spec pins the shared rules the 3.3.x figures rely on.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GatedCell } from "./gated-cell.jsx";

const css = readFileSync(join(__dirname, "gated-cell.css"), "utf8");
const values = { a: "0.5000", b: "1.0000", f: { out: "0.7500" } };
const SPEC = {
  stages: [
    { id: "p", label: "Input", x: 0, y: 0, on: [0], body: { lines: ["a = {{a}}"] }, title: "Input", lines: ["a is {{a}}"] },
    { id: "q", label: "Gate", x: 290, y: 0, on: [1], body: (v, step) => ({ lines: [`out = {{f.out}}`, `step ${step}`] }), title: "Gate", lines: ["out is {{f.out}}"] },
    { id: "r", label: "Late", x: 580, y: 0, on: [], at: 1, body: { lines: ["b = {{b}}"] } },
  ],
  edges: [
    { id: "pq", source: "p", target: "q", on: [1], packet: "out = {{f.out}}" },
    { id: "qr", source: "q", target: "r", on: [1], packet: "{{b}}" },
  ],
  groups: [{ id: "g", label: "Frame", nodeIds: ["p", "q"] }],
  data: [
    { input: [{ name: "a", value: "{{a}}" }], output: [{ name: "b", value: "{{b}}" }] },
    { input: [{ name: "b", value: "{{b}}" }], output: [{ name: "out", value: "{{f.out}}" }] },
  ],
};
const draw = (step) => render(<GatedCell spec={SPEC} step={step} values={values} animate={false} label="Test cell" />);
const lit = (c) => [...c.querySelectorAll('[aria-current="step"] .flow-label')].map((n) => n.textContent);
const packets = (c) => [...c.querySelectorAll(".flow-packet")].map((n) => n.textContent);

describe("GatedCell", () => {
  it("draws a named group with the boxes in spec order and one framed group", () => {
    const { container } = draw(0);
    expect(screen.getByRole("group", { name: "Test cell" })).toBeInTheDocument();
    expect([...container.querySelectorAll(".flow-label")].map((n) => n.textContent)).toEqual(["Input", "Gate", "Late"]);
    expect(container.querySelectorAll(".flow-group")).toHaveLength(1);
  });

  it("a box is active only at its `on` steps; `at` sets when it appears without lighting it", () => {
    const first = draw(0);
    expect(lit(first.container)).toEqual(["Input"]);
    first.unmount();
    const second = draw(1);
    expect(lit(second.container)).toEqual(["Gate"]);
    expect(second.container.querySelector('[data-node="r"]')).toHaveAttribute("data-state", "done");
    expect(second.container.querySelectorAll(".flow-edge[data-active]")).toHaveLength(2);
  });

  it("a box with `at` later than the step stays idle with no numbers", () => {
    const { container } = draw(0);
    expect(container.querySelector('[data-node="r"]')).toHaveAttribute("data-state", "idle");
    expect(container.querySelector('[data-node="r"] .flow-line')).toBeNull();
  });

  it("body can be a function of values and step", () => {
    const { container } = draw(1);
    expect([...container.querySelectorAll('[data-node="q"] .flow-line')].map((n) => n.textContent)).toEqual(["out = 0.7500", "step 1"]);
  });

  it("before its step a packet shows only its name (or nothing when it has none); from its step it shows name = value", () => {
    const before = draw(0);
    expect(packets(before.container)).toEqual(["out"]);
    expect(before.container.textContent).not.toContain("0.7500");
    before.unmount();
    const after = draw(1);
    expect(packets(after.container)).toEqual(["out = 0.7500", "1.0000"]);
  });

  it("the In -> Out strip fills its templates from the values and follows the step", () => {
    const first = draw(0);
    expect([...screen.getByRole("group", { name: "Data at this step" }).querySelectorAll("dd")].map((d) => d.textContent)).toEqual(["a = 0.5000", "b = 1.0000"]);
    first.unmount();
    draw(1);
    expect([...screen.getByRole("group", { name: "Data at this step" }).querySelectorAll("dd")].map((d) => d.textContent)).toEqual(["b = 1.0000", "out = 0.7500"]);
  });

  it("a step past the end shows the last step", () => {
    const { container } = draw(9);
    expect(lit(container)).toEqual(["Gate"]);
  });

  it("the sr-only list names every arrow and the group", () => {
    const { container } = draw(1);
    const items = [...container.querySelectorAll('ul[aria-label="Data flow"] li')].map((li) => li.textContent);
    expect(items).toEqual(["Input to Gate: out = 0.7500", "Gate to Late: 1.0000", "Frame: Input, Gate"]);
  });

  it("an unknown value in a template fails loudly instead of printing a blank", () => {
    const bad = { ...SPEC, data: [{ input: [{ name: "x", value: "{{missing}}" }] }, SPEC.data[1]] };
    const quiet = () => {};
    const orig = console.error;
    console.error = quiet;
    try {
      expect(() => render(<GatedCell spec={bad} step={0} values={values} label="Bad" />)).toThrow(/missing value/);
    } finally {
      console.error = orig;
    }
  });

  it("the wrapper lets the strip wrap under the diagram: one column grid that may shrink (320 px reflow)", () => {
    expect(css).toMatch(/\.gated-cell\s*\{[^}]*display:\s*grid/);
    expect(css).toMatch(/\.gated-cell\s*\{[^}]*min-width:\s*0/);
  });
});
