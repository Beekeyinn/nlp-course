// 3.3.2 stack panel through its real component, with the real bind() output.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u3/text/u3-3-2.js";
import { bind } from "../../subjects/u3-3-2.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { BLANK_TEXT, PLAIN_NAME } from "../../test/figure-numbers.js";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import Intuition332 from "./u3-3-2-intuition.jsx";
import Stack332 from "./u3-3-2-stack.jsx";

const { values } = bind(subject);
const layers = (c) => [...c.querySelectorAll(".u332s-layer")].map((li) => [...li.children].map((n) => n.textContent.replace(/\s+/g, " ").trim()).join(" | "));
const totals = (c) => [...c.querySelectorAll(".u332s-total div")].map((d) => `${d.querySelector("dt").textContent}: ${d.querySelector("dd").textContent}`);
const live = (c) => c.querySelector('[aria-live="polite"]').textContent;

afterEach(cleanup);

describe("stack panel", () => {
  it("starts at the exam example: n_x = 4, n_h = 3, two layers, 96 and 84, total 180, output 3", () => {
    const { container } = render(<Stack332 values={values} />);
    expect(layers(container)).toEqual(["Layer 1 | reads 4, makes 3 | 96", "Layer 2 | reads 3, makes 3 | 84"]);
    expect(totals(container)).toEqual(["Total parameters: 180", "Output size per position: 3"]);
  });

  it("bidirectional doubles each layer, the second layer reads 6, and the output is 6 wide: 192 + 240 = 432", () => {
    const { container } = render(<Stack332 values={values} />);
    fireEvent.click(screen.getByRole("checkbox", { name: "Bidirectional" }));
    expect(layers(container)).toEqual([
      "Layer 1 | Forward: reads 4, makes 3Backward: reads 4, makes 3 | 192",
      "Layer 2 | Forward: reads 6, makes 3Backward: reads 6, makes 3 | 240",
    ]);
    expect(totals(container)).toEqual(["Total parameters: 432", "Output size per position: 6"]);
  });

  it("each slider and number box changes a printed value", () => {
    const { container } = render(<Stack332 values={values} />);
    const before = totals(container)[0];
    fireEvent.change(screen.getByRole("slider", { name: "Layers" }), { target: { value: "3" } });
    expect(container.querySelectorAll(".u332s-layer")).toHaveLength(3);
    expect(totals(container)[0]).not.toBe(before);
    fireEvent.change(screen.getByRole("spinbutton", { name: "Hidden size as a number" }), { target: { value: "2" } });
    expect(totals(container)[1]).toBe("Output size per position: 2");
    fireEvent.change(screen.getByRole("slider", { name: "Input size" }), { target: { value: "1" } });
    expect(layers(container)[0]).toBe("Layer 1 | reads 1, makes 2 | 32");
  });

  it("one layer, one input and one hidden unit: 4 * (1 * 2 + 1) = 12 numbers", () => {
    const { container } = render(<Stack332 values={values} />);
    fireEvent.change(screen.getByRole("slider", { name: "Layers" }), { target: { value: "1" } });
    fireEvent.change(screen.getByRole("slider", { name: "Hidden size" }), { target: { value: "1" } });
    fireEvent.change(screen.getByRole("slider", { name: "Input size" }), { target: { value: "1" } });
    expect(totals(container)[0]).toBe("Total parameters: 12");
    expect(container.textContent).not.toMatch(BLANK_TEXT);
  });

  it("controls have plain accessible names", () => {
    render(<Stack332 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton"), screen.getByRole("checkbox")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("the live summary reads every layer, the total and the output size", () => {
    const { container } = render(<Stack332 values={values} />);
    expect(live(container)).toBe("Input size 4, hidden size 3, 2 layers, one direction. layer 1 96 numbers, layer 2 84 numbers. Total 180, output size 3.");
  });

  it("falls back to 4, 3 and 2 when the values carry no stack data", () => {
    const { container } = render(<Stack332 values={{}} />);
    expect(totals(container)[0]).toBe("Total parameters: 180");
  });

  it("is part of the 3.3.2 Intuition figure, below the gates", () => {
    const { container } = render(<Intuition332 values={values} />);
    const groups = [...container.querySelectorAll('[role="group"]')].map((g) => g.getAttribute("aria-label"));
    expect(groups).toContain("Sizing a stacked LSTM");
  });
});

pointerAnnounceSuite(() => render(<Stack332 values={values} />));
emptyDraftSuite(() => render(<Stack332 values={values} />));
