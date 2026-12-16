// 4.3.1 mask-sum panel: causal + padding = combined, built from js/core.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { bind } from "../../subjects/u4-3-1.js";
import { subject } from "../../../../js/units/u4/text/u4-3-1.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition431 from "./u4-3-1-intuition.jsx";
import Sum431 from "./u4-3-1-sum.jsx";

const { values } = bind(subject);
const panel = () => screen.getByRole("group", { name: "Causal mask plus padding mask" });
const grid = (title) => within(panel()).getByRole("table", { name: new RegExp(`^${title}:`) });
const cellsOf = (title) => [...grid(title).querySelectorAll("tbody td")].map((c) => c.textContent);

describe("Sum431", () => {
  it("shows three grids with their open-pair counts: causal 6, padding 6, combined 5 of 9", () => {
    render(<Sum431 values={values} />);
    expect(grid("Causal").querySelector("caption").textContent).toBe("Causal: 6 of 9 pairs open");
    expect(grid("Padding").querySelector("caption").textContent).toBe("Padding: 6 of 9 pairs open");
    expect(grid("Combined").querySelector("caption").textContent).toBe("Combined: 5 of 9 pairs open");
  });

  it("causal blocks the upper triangle, padding blocks the third key, combined blocks both", () => {
    render(<Sum431 values={values} />);
    const D = "−∞";
    expect(cellsOf("Causal")).toEqual(["0", D, D, "0", "0", D, "0", "0", "0"]);
    expect(cellsOf("Padding")).toEqual(["0", "0", D, "0", "0", D, "0", "0", D]);
    expect(cellsOf("Combined")).toEqual(["0", D, D, "0", "0", D, "0", "0", D]);
  });

  it("a blocked cell is hatched through its class and also prints its value", () => {
    const { container } = render(<Sum431 values={values} />);
    const blocked = [...container.querySelectorAll(".u431s-off")];
    expect(blocked).toHaveLength(3 + 3 + 4); // causal 3, padding 3, combined 4
    for (const td of blocked) expect(td.textContent).toBe("−∞");
  });

  it("has real headers: a Query corner, Key columns and Query rows", () => {
    render(<Sum431 values={values} />);
    const t = grid("Combined");
    expect([...t.querySelectorAll("thead th")].map((h) => h.textContent)).toEqual(["Query", "Key 1", "Key 2", "Key 3"]);
    expect([...t.querySelectorAll("tbody th")].map((h) => h.textContent)).toEqual(["Query 1", "Query 2", "Query 3"]);
  });

  it("prints nothing blank, no class-material wording, and renders nothing without data", () => {
    const { container } = render(<Sum431 values={values} />);
    expect(container.textContent).not.toMatch(/NaN|undefined|\{\{|Infinity/);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    const empty = render(<Sum431 values={{}} />);
    expect(empty.container.firstChild).toBeNull();
  });

  it("sits inside the Intuition figure", () => {
    render(<Intuition431 values={values} />);
    expect(panel()).toBeInTheDocument();
  });
});
