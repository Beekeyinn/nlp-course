// WCAG 1.4.10 reflow at 320 px + chart label clearance. jsdom has no layout: CSS-reading pins, real-browser proof was a 51-page sweep (scrollWidth <= innerWidth at 320 and 375).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { subject } from "../../../js/units/u3/text/u3-3-1.js";
import { bind as bind132 } from "../subjects/u1-3-2.js";
import { bind as bind331 } from "../subjects/u3-3-1.js";
import Intuition132 from "./u1/u1-3-2-intuition.jsx";
import Intuition331 from "./u3/u3-3-1-intuition.jsx";

const css = (rel) => readFileSync(join(process.cwd(), "app/src/figures", rel), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const body = (src, selector) => {
  const esc = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return src.match(new RegExp(`(?:^|[}\\s])${esc}\\s*\\{([^}]*)\\}`))?.[1] ?? "";
};

describe("figure grids never force a column wider than the box (320 px)", () => {
  it("u1-2-2 panels: minmax(min(18rem, 100%), 1fr), not a bare 18rem floor", () => {
    expect(body(css("u1/u1-2-2-intuition.css"), ".u122-panels")).toMatch(/minmax\(min\(18rem, 100%\), 1fr\)/);
  });

  it("u2-5-2 lists: minmax(min(17rem, 100%), 1fr)", () => {
    expect(body(css("u2/u2-5-2-intuition.css"), ".u252-lists")).toMatch(/minmax\(min\(17rem, 100%\), 1fr\)/);
  });

  it("u3-4-1 word cards: minmax(min(16rem, 100%), 1fr)", () => {
    expect(body(css("u3/u3-4-1-intuition.css"), ".u341-words")).toMatch(/minmax\(min\(16rem, 100%\), 1fr\)/);
  });

  it("u1-4-2 select wrapper: one shrinkable column, capped at the picks row", () => {
    const rule = body(css("u1/u1-4-2-intuition.css"), ".u142-pick");
    expect(rule).toMatch(/grid-template-columns:\s*minmax\(0, 1fr\)/);
    expect(rule).toMatch(/max-width:\s*100%/);
  });

  it("u3-4-1 summary rows wrap: term and value stack when the row is narrow (value had 0 to 49 px at 320 and 375)", () => {
    const src = css("u3/u3-4-1-intuition.css");
    expect(body(src, ".u341-srow")).toMatch(/display:\s*flex/);
    expect(body(src, ".u341-srow")).toMatch(/flex-wrap:\s*wrap/);
    expect(body(src, ".u341-srow dt")).toMatch(/min-width:\s*0/);
    expect(body(src, ".u341-srow dd")).toMatch(/min-width:\s*0/);
  });
});

describe("u3-3-1 chart: labels sit in a gutter, text is at least 10 px", () => {
  const src = css("u3/u3-3-1-intuition.css");
  const px = (rule) => Number(rule.match(/font-size:\s*([\d.]+)px/)?.[1]);

  it("tick and axis text are >= 10 px (viewBox width = measured box, so 1 unit = 1 px)", () => {
    expect(px(body(src, ".u331-tick"))).toBeGreaterThanOrEqual(10);
    expect(px(body(src, ".u331-axis"))).toBeGreaterThanOrEqual(10);
  });

  it("the threshold and start labels start right of the plot, clear of the end dots, and never over the curves", () => {
    const { values } = bind331(subject);
    const { container } = render(<Intuition331 values={values} />);
    const plotRight = Number(container.querySelector(".u331-line").getAttribute("x2"));
    const dotRight = Number(container.querySelector(".u331-dot-rnn").getAttribute("cx")) + 5;
    for (const sel of [".u331-gutter-line", ".u331-gutter-start"]) {
      const text = container.querySelector(sel);
      expect(Number(text.getAttribute("x"))).toBeGreaterThanOrEqual(plotRight + 8);
      expect(Number(text.getAttribute("x"))).toBeGreaterThan(dotRight);
    }
    // Printed from the bound threshold, not a literal.
    expect(container.querySelector(".u331-gutter-line").textContent).toBe(`${values.threshold}line`);
    const viewW = Number(container.querySelector("svg.u331-svg").getAttribute("viewBox").split(" ")[2]);
    expect(viewW).toBeGreaterThanOrEqual(200);
    // Labels fit inside the viewBox: gutter start + ~7 px per char of the widest word (5 chars).
    expect(Number(container.querySelector(".u331-gutter-line").getAttribute("x")) + 5 * 7).toBeLessThanOrEqual(viewW + 2);
  });

  it("the two gutter blocks do not overlap at any factor: start stands above its line, the threshold hangs below its own", () => {
    const { values } = bind331(subject);
    const { container } = render(<Intuition331 values={values} />);
    const startY = Number(container.querySelector(".u331-gutter-start").getAttribute("y"));
    const lineY = Number(container.querySelector(".u331-gutter-line").getAttribute("y"));
    const startLineY = Number(container.querySelector(".u331-start").getAttribute("y1"));
    const thresholdLineY = Number(container.querySelector(".u331-line").getAttribute("y1"));
    expect(startY).toBeLessThan(startLineY);
    expect(lineY).toBeGreaterThan(thresholdLineY);
    // Last baseline of the start block (y) is above the first of the threshold block (y) by more than a text line.
    expect(lineY - startY).toBeGreaterThan(11);
    fireEvent.change(screen.getByRole("spinbutton", { name: "Factor as a number" }), { target: { value: "1.4" } });
    expect(container.querySelector(".u331-gutter-line").textContent).toBe(`${values.threshold}line`);
  });
});

describe("u1-3-2 chart: y tick clears the T = 1 marker", () => {
  it("the end-anchored tick sits at least 4 px (plus the 1.5 px half stroke) left of the marker at T = 1", () => {
    const { container } = render(<Intuition132 values={bind132().values} />);
    fireEvent.change(screen.getByRole("spinbutton", { name: "Sentence length as a number" }), { target: { value: "1" } });
    const marker = container.querySelector("rect.u132-dot-steps[data-on]");
    const markerLeft = Number(marker.getAttribute("x"));
    const ticks = [...container.querySelectorAll("text.u132-tick[text-anchor='end']")];
    expect(ticks.length).toBeGreaterThan(0);
    for (const t of ticks) expect(markerLeft - Number(t.getAttribute("x"))).toBeGreaterThanOrEqual(4 + 1.5);
  });
});
