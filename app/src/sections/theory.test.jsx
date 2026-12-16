import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Theory } from "./Theory.jsx";

const base = { label: "L", points: ["p"], formula: "a=b", inWords: "a equals b" };
const show = (item, values = {}) => render(<Theory items={[item]} values={values} />);

describe("Theory symbols", () => {
  it("renders Where: list with a term and meaning per symbol, filled", () => {
    const { container } = show(
      { ...base, symbols: [{ sym: "$d_k$", means: "size of each key" }, { sym: "$n$", means: "tokens, here {{n}} rows" }] },
      { n: 3 },
    );
    const list = container.querySelector("dl");
    expect(document.getElementById(list.getAttribute("aria-labelledby"))).toHaveTextContent("Where:");
    expect(container.querySelectorAll(".symbols-row")).toHaveLength(2);
    expect(within(list).getByText(/size of each key/)).toBeInTheDocument();
    expect(within(list).getByText(/tokens, here 3 rows/)).toBeInTheDocument();
    expect(list.querySelector("dt .katex")).not.toBeNull();
  });

  it("renders nothing without symbols or with an empty list", () => {
    for (const item of [base, { ...base, symbols: [] }]) {
      const { container, unmount } = show(item);
      expect(container.querySelector(".symbols")).toBeNull();
      expect(screen.queryByText("Where:")).toBeNull();
      unmount();
    }
  });

  it("throws on a missing placeholder, like every other field", () => {
    expect(() => show({ ...base, symbols: [{ sym: "$x$", means: "{{missing}}" }] })).toThrow();
  });
});

describe("Theory table", () => {
  const table = {
    caption: "Two methods, {{n}} columns",
    cols: ["Method", "Cost"],
    rows: [
      ["Plain", "low"],
      ["Fancy $d_k$", "high"],
    ],
  };

  it("renders a captioned table with column headers inside a focusable named scroller", () => {
    const { container } = show({ ...base, table }, { n: 2 });
    const region = screen.getByRole("region", { name: "Two methods, 2 columns, scrolls sideways" });
    expect(region).toHaveAttribute("tabindex", "0");
    const tbl = within(region).getByRole("table");
    expect(tbl.querySelector("caption")).toHaveTextContent("Two methods, 2 columns");
    const heads = [...tbl.querySelectorAll("thead th")];
    expect(heads.map((h) => h.textContent)).toEqual(["Method", "Cost"]);
    expect(heads.every((h) => h.getAttribute("scope") === "col")).toBe(true);
    expect(tbl.querySelectorAll("tbody tr")).toHaveLength(2);
    expect(tbl.querySelector("tbody td .katex")).not.toBeNull();
    expect(container.querySelectorAll("td:empty")).toHaveLength(0);
  });

  it("renders no table without the field", () => {
    show(base);
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("throws on a missing placeholder in a cell", () => {
    expect(() => show({ ...base, table: { ...table, rows: [["{{missing}}", "x"]] } }, { n: 2 })).toThrow();
  });
});
