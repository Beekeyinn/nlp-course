// 4.3.3 comparison panel: padding-masked, causal and cross attention, through the real Matrix.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { bind } from "../../subjects/u4-3-3.js";
import { subject } from "../../../../js/units/u4/text/u4-3-3.js";
import { BLANK_TEXT, numberProblems } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition433 from "./u4-3-3-intuition.jsx";
import Compare433 from "./u4-3-3-compare.jsx";

const { values } = bind(subject);
const NAME = "Masked, causal and cross attention compared";
const cellsOf = (label) => {
  const row = screen.getByRole("rowheader", { name: label }).closest("tr");
  return within(row).getAllByRole("cell").map((c) => c.textContent);
};

describe("Compare433", () => {
  it("is a named group around a real table with the three attention kinds as columns", () => {
    render(<Compare433 values={values} />);
    const g = screen.getByRole("group", { name: NAME });
    expect(within(g).getByRole("table", { name: NAME })).toBeInTheDocument();
    expect(within(g).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Criterion", "Padding-masked", "Causal self-attention", "Cross-attention"]);
  });

  it("names where Q, K and V come from for each kind", () => {
    render(<Compare433 values={values} />);
    expect(cellsOf("Q comes from")).toEqual(["The same sequence", "The decoder's own tokens", "The decoder"]);
    expect(cellsOf("K and V come from")[2]).toBe("The encoder output");
  });

  it("prints the table shape for the 5 by 7 example from the bound values: square for self-attention, 5 by 7 for cross", () => {
    render(<Compare433 values={values} />);
    expect(cellsOf("Weight table (5 decoder tokens, 7 source tokens)")).toEqual(["5 by 5", "5 by 5", "5 by 7"]);
  });

  it("open pairs come from js/core: causal 15 of 25, cross 35 of 35", () => {
    render(<Compare433 values={values} />);
    expect(cellsOf("Open pairs")).toEqual(["All but the pad keys", "15 of 25", "35 of 35"]);
  });

  it("names the mask of each kind in words and where each is used", () => {
    render(<Compare433 values={values} />);
    expect(cellsOf("Mask")).toEqual(["Minus infinity on the pad keys", "Minus infinity above the diagonal", "None; padding only"]);
    expect(cellsOf("Where used")).toHaveLength(3);
  });

  it("prints no blank or broken text, no class-material wording, and renders nothing without data", () => {
    const { container } = render(<Compare433 values={values} />);
    expect(container.textContent).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(numberProblems(container)).toEqual([]);
    const empty = render(<Compare433 values={{}} />);
    expect(empty.container.firstChild).toBeNull();
  });

  it("sits inside the Intuition figure", () => {
    render(<Intuition433 values={values} />);
    expect(screen.getByRole("group", { name: NAME })).toBeInTheDocument();
  });
});
