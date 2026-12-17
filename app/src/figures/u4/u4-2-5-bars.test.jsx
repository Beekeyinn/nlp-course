// 4.2.5 weight bars (See it, motion pilot): hidden until the normalise step, one bar per token, printed weights from values.f, decoration only (aria-hidden), a visible floor, and motion tokens with reduced motion.
import { act, render, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { subject } from "../../../../js/units/u4/text/u4-2-5.js";
import { bind } from "../../subjects/u4-2-5.js";
import WeightBars from "./u4-2-5-bars.jsx";
import See425 from "./u4-2-5-see.jsx";

const QUERY = "(prefers-reduced-motion: reduce)";
const root = document.documentElement;
const { values } = bind(subject);

// Tokens are read from the computed style of <html>. Set them inline, as the theme CSS would (as motion.test.jsx does).
const setTokens = (dur, ease) => {
  root.style.setProperty("--dur-step", dur);
  root.style.setProperty("--ease-out", ease);
};

beforeEach(() => {
  setTokens("320ms", "cubic-bezier(0.2, 0.7, 0.2, 1)");
});
afterEach(() => {
  act(() => setMedia(QUERY, false));
  root.removeAttribute("data-motion");
  root.style.removeProperty("--dur-step");
  root.style.removeProperty("--ease-out");
});

const bars = (c) => c.querySelector(".u425-bars");
const rows = (c) => [...c.querySelectorAll(".u425-bar-row")];
const fillOf = (row) => row.querySelector(".u425-bar-fill");
// The fill grows by scaleX; motion may write it as a style transform or as the SVG transform attribute.
const scaleOf = (row) => {
  const f = fillOf(row);
  const m = /scaleX\(([-\d.e]+)\)/.exec(`${f.style.transform} ${f.getAttribute("transform") ?? ""}`);
  return m ? Number(m[1]) : null;
};
const W = values.row3Weights;

// Hidden is CSS, not an attribute: the bars carry data-on once the step is reached, and the stylesheet hides the strip until then.
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "u4-2-5-bars.css"), "utf8");

describe("weight bars: hidden until the normalise step", () => {
  it.each([
    [0, false],
    [1, false],
    [2, true],
    [3, true],
    [4, true],
  ])("at step %i the bars carry data-on %s, and no hidden attribute", (step, on) => {
    const { container, unmount } = render(<See425 step={step} values={values} animate={false} />);
    expect(bars(container).hasAttribute("data-on")).toBe(on);
    expect(bars(container)).not.toHaveAttribute("hidden");
    unmount();
  });

  it("the stylesheet hides the strip while it has no data-on, with visibility, not display", () => {
    expect(css).toMatch(/\.u425-bars:not\(\[data-on\]\)\s*\{\s*visibility:\s*hidden;?\s*\}/);
    expect(css).not.toMatch(/\.u425-bars[^{]*\{[^}]*display:\s*none/);
  });

  it("the text twin stays in the DOM while the bars are hidden", () => {
    const { container } = render(<See425 step={0} values={values} animate={false} />);
    expect(bars(container)).not.toHaveAttribute("data-on");
    expect(rows(container)).toHaveLength(values.tokens.length);
  });

  it("the reserved height is kept: the bar track has a fixed height and the strip takes its row's place in layout", () => {
    expect(css).toMatch(/\.u425-bar-svg\s*\{[^}]*height:\s*0\.75rem/);
    expect(css).toMatch(/\.u425-bars\s*\{[^}]*display:\s*grid/);
  });
});

describe("weight bars: the name, track and number columns", () => {
  it("the row grid is minmax(0,25%) minmax(0,1fr) auto, so a narrow phone shrinks the columns and never the page", () => {
    expect(css).toMatch(/grid-template-columns:\s*minmax\(0,\s*25%\)\s*minmax\(0,\s*1fr\)\s*auto\s*;/);
  });
});

describe("weight bars: one bar per token, printed weights from values.f", () => {
  it("has one bar row per token, in token order, and no more", () => {
    const { container } = render(<WeightBars values={values} on />);
    expect(rows(container)).toHaveLength(values.tokens.length);
    expect(rows(container).map((r) => r.querySelector(".u425-bar-name").textContent)).toEqual(values.tokens);
  });

  it("the printed weights are the formatted weights, and they equal the raw weights to four decimals", () => {
    const { container } = render(<WeightBars values={values} on />);
    const printed = rows(container).map((r) => r.querySelector(".u425-bar-weight").textContent);
    expect(printed).toEqual(values.f.row3Weights);
    printed.forEach((text, i) => {
      expect(text).toMatch(/^\d\.\d{4}$/);
      expect(Math.abs(Number(text) - W[i])).toBeLessThan(5e-5);
    });
  });

  it("the whole strip is aria-hidden and has no role that would read it a second time", () => {
    const { container } = render(<WeightBars values={values} on />);
    expect(bars(container)).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[role="img"]')).toBeNull();
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("focusable", "false");
  });
});

describe("weight bars: grow once, from zero, to each weight", () => {
  it("before the step every fill sits at scaleX(0); at the step they grow to the weights", async () => {
    const { container, rerender } = render(<WeightBars values={values} on={false} />);
    for (const row of rows(container)) expect(scaleOf(row)).toBe(0);
    rerender(<WeightBars values={values} on />);
    await waitFor(() => rows(container).forEach((row, i) => expect(scaleOf(row)).toBeCloseTo(W[i], 3)));
  });

  it("with motion allowed the grow takes the --dur-step token, so it has not landed 200 ms into a 5 s step", async () => {
    setTokens("5s", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    const { container, rerender } = render(<WeightBars values={values} on={false} />);
    rerender(<WeightBars values={values} on />);
    await new Promise((r) => setTimeout(r, 200));
    rows(container).forEach((row, i) => expect(scaleOf(row)).toBeLessThan(W[i] * 0.5));
  });

  it("under reduced motion the bars jump to their weights at once (duration 0)", async () => {
    setTokens("5s", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    act(() => setMedia(QUERY, true));
    const { container, rerender } = render(<WeightBars values={values} on={false} />);
    rerender(<WeightBars values={values} on />);
    await waitFor(() => rows(container).forEach((row, i) => expect(scaleOf(row)).toBeCloseTo(W[i], 3)), { timeout: 300 });
  });
});

describe("weight bars: visible floor", () => {
  it("a weight below 0.02 still draws a 0.02 sliver, and its printed number stays the true weight", async () => {
    const tiny = { tokens: ["a", "b"], row3Weights: [0.001, 0.999], f: { row3Weights: ["0.0010", "0.9990"] } };
    const { container, rerender } = render(<WeightBars values={tiny} on={false} />);
    rerender(<WeightBars values={tiny} on />);
    await waitFor(() => {
      expect(scaleOf(rows(container)[0])).toBeCloseTo(0.02, 3);
      expect(scaleOf(rows(container)[1])).toBeCloseTo(0.999, 3);
    });
    expect(rows(container)[0].querySelector(".u425-bar-weight").textContent).toBe("0.0010");
  });
});

describe("weight bars in the See it figure", () => {
  it("at step 2 the bars are shown and have grown to the row weights (the strip and the bars agree)", async () => {
    const { container } = render(<See425 step={2} values={values} animate={false} />);
    expect(bars(container)).not.toHaveAttribute("hidden");
    await waitFor(() => rows(container).forEach((row, i) => expect(scaleOf(row)).toBeCloseTo(W[i], 3)));
    const cells = [...container.querySelectorAll(".u425-strip tbody td")].map((td) => td.textContent);
    expect(cells).toEqual(values.f.row3Weights);
  });
});
