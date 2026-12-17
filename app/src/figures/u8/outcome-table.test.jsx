// OutcomeTable: printed counts, cell names, sr-only text, mark word, tnLabel, greyscale-only fill, bad props, tokens only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FigureBoundary } from "../FigureBoundary.jsx";
import { numberProblems } from "../../test/figure-numbers.js";
import OutcomeTable from "./outcome-table.jsx";

const css = readFileSync(join(__dirname, "outcome-table.css"), "utf8");
const COUNTS = { tp: 6, fp: 2, fn: 4, tn: 8 };
const BASE = { caption: "Tagger outcomes", counts: COUNTS };
const cells = (c) => [...c.querySelectorAll("tbody td")];

describe("OutcomeTable: printed text", () => {
  it("every cell prints its name and count in table order", () => {
    const { container } = render(<OutcomeTable {...BASE} />);
    const [tp, fn, fp, tn] = cells(container);
    expect(tp.querySelector(".otable-name").textContent).toBe("TP");
    expect(tp.querySelector(".otable-count").textContent).toBe("6");
    expect(fn.querySelector(".otable-name").textContent).toBe("FN");
    expect(fn.querySelector(".otable-count").textContent).toBe("4");
    expect(fp.querySelector(".otable-count").textContent).toBe("2");
    expect(tn.querySelector(".otable-count").textContent).toBe("8");
  });

  it("caption and default and custom labels are printed", () => {
    const { container, rerender } = render(<OutcomeTable {...BASE} />);
    expect(screen.getByRole("table", { name: "Tagger outcomes" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Predicted positive" })).toBeInTheDocument();
    expect(screen.getByRole("rowheader", { name: "Truly negative" })).toBeInTheDocument();
    rerender(<OutcomeTable {...BASE} rowLabels={["Group A", "Group B"]} colLabels={["Approved", "Denied"]} />);
    expect(screen.getByRole("rowheader", { name: "Group B" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Denied" })).toBeInTheDocument();
    expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
  });

  it("printed counts follow new props on rerender", () => {
    const { container, rerender } = render(<OutcomeTable {...BASE} />);
    rerender(<OutcomeTable {...BASE} counts={{ tp: 0, fp: 10, fn: 0, tn: 3 }} />);
    expect(cells(container).map((td) => td.querySelector(".otable-count").textContent)).toEqual(["0", "0", "10", "3"]);
  });

  it("sr-only text names each cell", () => {
    const { container } = render(<OutcomeTable {...BASE} />);
    const sr = cells(container).map((td) => td.querySelector(".sr-only").textContent);
    expect(sr).toEqual([", true positives", ", false negatives", ", false positives", ", true negatives"]);
  });

  it("numberProblems is clean, zeros included", () => {
    const { container } = render(<OutcomeTable {...BASE} counts={{ tp: 0, fp: 0, fn: 0, tn: 0 }} />);
    expect(numberProblems(container)).toEqual([]);
  });
});

describe("OutcomeTable: mark and tnLabel", () => {
  it.each([["tp", 0], ["fn", 1], ["fp", 2], ["tn", 3]])("mark %s prints the Marked word on that cell only", (k, idx) => {
    const { container } = render(<OutcomeTable {...BASE} mark={k} />);
    const tds = cells(container);
    tds.forEach((td, i) => {
      expect(td.hasAttribute("data-highlight")).toBe(i === idx);
      expect(td.querySelector(".matrix-mark") !== null).toBe(i === idx);
    });
  });

  it("no mark means no Marked word", () => {
    const { container } = render(<OutcomeTable {...BASE} />);
    expect(container.querySelector(".matrix-mark")).toBeNull();
  });

  it("the mark is a printed word on one cell and leaves that cell's ink unchanged", () => {
    const { container } = render(<OutcomeTable {...BASE} mark="fp" />);
    const marked = container.querySelectorAll("[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0]).toHaveTextContent("FP");
    expect(marked[0].querySelector(".matrix-mark").textContent).toBe("Marked");
    expect(marked[0].style.getPropertyValue("--fill-concept")).toBe("var(--ink)");
  });

  it("tnLabel replaces the TN count with words and leaves TN off the fill scale", () => {
    const { container } = render(<OutcomeTable {...BASE} tnLabel="not counted" />);
    const tn = cells(container)[3];
    expect(tn.querySelector(".otable-count")).toBeNull();
    expect(tn.querySelector(".otable-note").textContent).toBe("not counted");
    expect(tn.querySelector(".sr-only").textContent).toBe(", true negatives");
    expect(tn.style.getPropertyValue("--fill-mix")).toBe("0%");
  });
});

describe("OutcomeTable: stable height, null mark, tnLabel without tn", () => {
  it("every cell has exactly one chip-sized box, real or hidden, with or without a mark", () => {
    const boxes = (c) => cells(c).map((td) => td.querySelectorAll(".matrix-mark, .otable-pad").length);
    expect(boxes(render(<OutcomeTable {...BASE} mark={null} />).container)).toEqual([1, 1, 1, 1]);
    expect(boxes(render(<OutcomeTable {...BASE} mark="fp" />).container)).toEqual([1, 1, 1, 1]);
  });

  it("with no mark prop at all, no box is reserved", () => {
    const { container } = render(<OutcomeTable {...BASE} />);
    expect(container.querySelectorAll(".otable-pad")).toHaveLength(0);
    expect(container.querySelectorAll(".matrix-mark")).toHaveLength(0);
  });

  it("the reserved box is hidden from assistive tech and invisible", () => {
    const { container } = render(<OutcomeTable {...BASE} mark={null} />);
    const pad = container.querySelector(".otable-pad");
    expect(pad).toHaveAttribute("aria-hidden", "true");
    expect(css).toMatch(/\.otable-pad\s*\{[^}]*visibility: hidden/);
  });

  it("name and count are separated by a literal space", () => {
    const { container } = render(<OutcomeTable {...BASE} />);
    expect(cells(container)[0].querySelector(".otable-cell").textContent).toMatch(/^TP 6/);
  });

  it("mark null behaves like no mark", () => {
    const { container } = render(<OutcomeTable {...BASE} mark={null} />);
    expect(container.querySelector(".matrix-mark")).toBeNull();
  });

  it("tnLabel makes counts.tn optional", () => {
    const { container } = render(<OutcomeTable {...BASE} counts={{ tp: 1, fp: 2, fn: 3 }} tnLabel="not counted" />);
    expect(cells(container)[3].querySelector(".otable-note").textContent).toBe("not counted");
  });
});

describe("OutcomeTable: no hue carries meaning", () => {
  it("fills are ink only and grow with the count", () => {
    const { container } = render(<OutcomeTable {...BASE} />);
    const tds = cells(container);
    tds.forEach((td) => expect(td.style.getPropertyValue("--fill-concept")).toBe("var(--ink)"));
    const mix = (td) => parseFloat(td.style.getPropertyValue("--fill-mix"));
    expect(mix(tds[0])).toBeGreaterThan(mix(tds[1])); // TP 6 over FN 4
    expect(mix(tds[1])).toBeGreaterThan(mix(tds[2])); // FN 4 over FP 2
  });

  it("no colour literals, concept colours or motion in the stylesheet", () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab)\(/i);
    expect(css).not.toMatch(/--c-(?:q|k|v|w)\b|--gate/);
    expect(css).not.toMatch(/transition|animation|@keyframes/);
  });
});

describe("OutcomeTable: bad props", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ["no caption", { caption: undefined }, /caption must be a non-empty string/],
    ["no counts", { counts: undefined }, /counts must be an object/],
    ["negative count", { counts: { ...COUNTS, fp: -1 } }, /counts\.fp must be a whole number/],
    ["fractional count", { counts: { ...COUNTS, tp: 1.5 } }, /counts\.tp must be a whole number/],
    ["missing count", { counts: { tp: 1, fp: 1, fn: 1 } }, /counts\.tn must be a whole number/],
    ["one row label", { rowLabels: ["A"] }, /rowLabels must be two/],
    ["empty col label", { colLabels: ["A", ""] }, /colLabels must be two/],
    ["bad mark", { mark: "xx" }, /mark must be tp, fp, fn or tn/],
    ["empty tnLabel", { tnLabel: "" }, /tnLabel must be a non-empty string/],
    ["null counts", { counts: null }, /counts must be an object/],
    ["string count", { counts: { ...COUNTS, tp: "6" } }, /counts\.tp must be a whole number/],
    ["NaN count", { counts: { ...COUNTS, fn: NaN } }, /counts\.fn must be a whole number/],
    ["non-array row labels", { rowLabels: "Yes / No" }, /rowLabels must be two/],
  ])("%s", (_, override, msg) => {
    expect(() => render(<OutcomeTable {...BASE} {...override} />)).toThrow(msg);
  });

  it("a bad prop shows the figure error with the retry control", () => {
    render(
      <FigureBoundary label="Outcomes">
        <OutcomeTable {...BASE} counts={{ ...COUNTS, tn: -2 }} />
      </FigureBoundary>,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("The figure could not be drawn.");
    expect(within(alert).getByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
