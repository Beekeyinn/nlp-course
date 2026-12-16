// 3.3.3 comparison table through its real component, with the real bind() output.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u3/text/u3-3-3.js";
import { bind } from "../../subjects/u3-3-3.js";
import { BLANK_TEXT } from "../../test/figure-numbers.js";
import Compare333 from "./u3-3-3-compare.jsx";
import Intuition333 from "./u3-3-3-intuition.jsx";

const { values } = bind(subject);
afterEach(cleanup);

const cell = (table, row, col) => {
  const r = within(table).getByRole("row", { name: new RegExp(`^${row}`) });
  return within(r).getAllByRole("cell")[col].textContent;
};

describe("comparison table", () => {
  it("is a real table with a caption, four named columns and six criteria", () => {
    render(<Compare333 values={values} />);
    const table = screen.getByRole("table", { name: "RNN, LSTM, GRU and Transformer compared" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent.trim())).toEqual(["Criterion", "RNN", "LSTM", "GRU", "Transformer"]);
    expect(within(table).getAllByRole("row")).toHaveLength(7);
  });

  it("prints the bound counts: 4,800 / 19,200 / 14,400 and an attention block of 16,384", () => {
    render(<Compare333 values={values} />);
    const table = screen.getByRole("table");
    expect([0, 1, 2, 3].map((j) => cell(table, "Parameters per layer", j))).toEqual(["4,800", "19,200", "14,400", "16,384, attention only"]);
  });

  it("sequential steps are n for the recurrent cells and 1 for the Transformer; the path is n - 1 against 1", () => {
    render(<Compare333 values={values} />);
    const table = screen.getByRole("table");
    expect([0, 1, 2, 3].map((j) => cell(table, "Steps one after another", j))).toEqual(["50", "50", "50", "1, all positions at once"]);
    expect([0, 1, 2, 3].map((j) => cell(table, "Path from first to last token", j))).toEqual(["49 steps", "49 steps", "49 steps", "1 step"]);
  });

  it("the row labels use real subscripts, not raw underscores, and print no broken value", () => {
    const { container } = render(<Compare333 values={values} />);
    expect(container.textContent).toContain("nₓ = 10, nₕ = 64; d = 64");
    expect(container.textContent).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(/n_x|n_h/);
  });

  it("sits under the update-gate dial in the 3.3.3 Intuition figure", () => {
    render(<Intuition333 values={values} />);
    expect(screen.getByRole("table", { name: "RNN, LSTM, GRU and Transformer compared" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider").length).toBeGreaterThan(0);
  });
});
