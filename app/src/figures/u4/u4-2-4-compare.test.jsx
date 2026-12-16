// 4.2.4 comparison panel: sinusoidal, learned and rotary side by side, through the real Matrix.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { bind } from "../../subjects/u4-2-4.js";
import { subject } from "../../../../js/units/u4/text/u4-2-4.js";
import { BLANK_TEXT, numberProblems } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Compare424 from "./u4-2-4-compare.jsx";
import Intuition424 from "./u4-2-4-intuition.jsx";

const { values } = bind(subject);
const cellsOf = (label) => {
  const row = screen.getByRole("rowheader", { name: label }).closest("tr");
  return within(row).getAllByRole("cell").map((c) => c.textContent);
};

describe("Compare424", () => {
  it("is a named group around a real table with a caption and column headers", () => {
    render(<Compare424 values={values} />);
    const g = screen.getByRole("group", { name: "Position methods compared" });
    expect(within(g).getByRole("table", { name: "Position methods compared" })).toBeInTheDocument();
    expect(within(g).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["Criterion", "Sinusoidal", "Learned", "Rotary (RoPE)"]);
  });

  it("prints the learned table size from js/core: 512 by 512 is 262,144, the others have none", () => {
    render(<Compare424 values={values} />);
    expect(cellsOf("Extra parameters (512 positions, width 512)")).toEqual(["0", "262,144", "0"]);
  });

  it("says which methods are absolute and which relative, and where each acts", () => {
    render(<Compare424 values={values} />);
    expect(cellsOf("Kind")).toEqual(["Absolute", "Absolute", "Relative"]);
    expect(cellsOf("Where it acts")[2]).toMatch(/q and k/);
    expect(cellsOf("Longer than training")[1]).toBe("No row past position 512");
  });

  it("every row has three cells, nothing is blank, and no class-material wording appears", () => {
    const { container } = render(<Compare424 values={values} />);
    for (const tr of container.querySelectorAll("tbody tr")) expect(tr.querySelectorAll("td")).toHaveLength(3);
    expect(container.textContent).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(numberProblems(container)).toEqual([]);
  });

  it("renders nothing without the learned-table numbers", () => {
    const { container } = render(<Compare424 values={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it("sits inside the Intuition figure", () => {
    render(<Intuition424 values={values} />);
    expect(screen.getByRole("group", { name: "Position methods compared" })).toBeInTheDocument();
  });
});
