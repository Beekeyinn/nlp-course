// 3.3.1 clipping panel through its real component, with the real bind() output.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u3/text/u3-3-1.js";
import { bind } from "../../subjects/u3-3-1.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { BLANK_TEXT } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Clip331 from "./u3-3-1-clip.jsx";
import Intuition331 from "./u3-3-1-intuition.jsx";

const { values } = bind(subject);
const rows = (c) => [...c.querySelectorAll(".u331c-read .u331c-row")].map((li) => [...li.querySelectorAll(":scope > span")].map((s) => s.textContent).join(" | "));
const live = (c) => c.querySelector('[aria-live="polite"]').textContent;

afterEach(cleanup);

describe("clipping panel", () => {
  it("starts at the worked example: g = [3, 4], threshold 1, length 5, scale 0.2, clipped [0.6000, 0.8000]", () => {
    const { container } = render(<Clip331 values={values} />);
    expect(rows(container)).toEqual([
      "Gradient g | [3, 4] | length 5",
      "Scale, τ over length | 0.2000 | clipped",
      "Clipped gradient | [0.6000, 0.8000] | length 1",
      "Cutting each entry instead | [1, 1] | direction changes",
    ]);
  });

  it("has three labelled sliders and number boxes with plain names", () => {
    render(<Clip331 values={values} />);
    for (const n of ["Gradient, first entry", "Gradient, second entry", "Threshold τ"]) expect(screen.getByRole("slider", { name: n })).toBeInTheDocument();
    for (const n of ["First entry as a number", "Second entry as a number", "Threshold as a number"]) expect(screen.getByRole("spinbutton", { name: n })).toBeInTheDocument();
  });

  it("raising the threshold above the length leaves the gradient alone: scale 1, not clipped", () => {
    const { container } = render(<Clip331 values={values} />);
    fireEvent.change(screen.getByRole("slider", { name: "Threshold τ" }), { target: { value: "6" } });
    expect(rows(container)[1]).toBe("Scale, τ over length | 1 | not clipped");
    expect(rows(container)[2]).toBe("Clipped gradient | [3, 4] | length 5");
    expect(live(container)).toContain("not above the threshold 6");
  });

  it("every control changes a printed reading", () => {
    const { container } = render(<Clip331 values={values} />);
    const before = rows(container).join("|");
    fireEvent.change(screen.getByRole("slider", { name: "Gradient, first entry" }), { target: { value: "0" } });
    expect(rows(container).join("|")).not.toBe(before);
    expect(rows(container)[0]).toBe("Gradient g | [0, 4] | length 4");
    expect(rows(container)[2]).toBe("Clipped gradient | [0, 1] | length 1");
    fireEvent.change(screen.getByRole("spinbutton", { name: "Second entry as a number" }), { target: { value: "-2" } });
    expect(rows(container)[0]).toBe("Gradient g | [0, -2] | length 2");
  });

  it("a zero gradient is not clipped and prints no broken value", () => {
    const { container } = render(<Clip331 values={values} />);
    fireEvent.change(screen.getByRole("slider", { name: "Gradient, first entry" }), { target: { value: "0" } });
    fireEvent.change(screen.getByRole("slider", { name: "Gradient, second entry" }), { target: { value: "0" } });
    expect(rows(container)[0]).toBe("Gradient g | [0, 0] | length 0");
    expect(rows(container)[1]).toBe("Scale, τ over length | 1 | not clipped");
    expect(container.textContent).not.toMatch(BLANK_TEXT);
  });

  it("draws the circle at radius tau and the clipped dot on it (20 px per unit)", () => {
    const { container } = render(<Clip331 values={values} />);
    expect(Number(container.querySelector(".u331c-circle").getAttribute("r"))).toBe(20);
    const dot = container.querySelector(".u331c-clip-dot");
    const dx = Number(dot.getAttribute("cx")) - 120;
    const dy = 120 - Number(dot.getAttribute("cy"));
    expect(Math.hypot(dx, dy)).toBeCloseTo(20, 6);
  });

  it("the live summary names the length, the scale and the clipped gradient", () => {
    const { container } = render(<Clip331 values={values} />);
    expect(live(container)).toBe("Gradient [3, 4] has length 5, above the threshold 1. Scale 0.2000, clipped gradient [0.6000, 0.8000].");
  });

  it("falls back to [3, 4] and 1 when the values carry no clip data", () => {
    const { container } = render(<Clip331 values={{}} />);
    expect(rows(container)[0]).toBe("Gradient g | [3, 4] | length 5");
  });

  it("is part of the 3.3.1 Intuition figure, below the decay chart", () => {
    const { container } = render(<Intuition331 values={values} />);
    const groups = [...container.querySelectorAll('[role="group"]')].map((g) => g.getAttribute("aria-label"));
    expect(groups).toContain("Gradient left against steps back");
    expect(groups).toContain("Clipping a gradient to a threshold");
    expect(container.textContent).not.toMatch(BLANK_TEXT);
  });
});

pointerAnnounceSuite(() => render(<Clip331 values={values} />));
emptyDraftSuite(() => render(<Clip331 values={values} />));
