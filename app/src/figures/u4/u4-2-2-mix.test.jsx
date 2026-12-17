// 4.2.2 Blend strip (Mix, exam Q1): the table twin for the one query (weights rounded to 4 dp, weighted rows, paper sum and exact sum), the motion bars beside it,
// hidden until the Aggregate step, and a FigureBoundary of its own inside See422.
import { act, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subject } from "../../../../js/units/u4/text/u4-2-2.js";
import { attention, roundTo } from "../../../../js/core/attention.js";
import { c422 } from "../../../../js/units/u4/calc.js";
import { bind } from "../../subjects/u4-2-2.js";
import { NUMBER, numberProblems } from "../../test/figure-numbers.js";
import Mix from "./u4-2-2-mix.jsx";
import See422 from "./u4-2-2-see.jsx";

const QUERY = "(prefers-reduced-motion: reduce)";
const root = document.documentElement;
const { values } = bind(subject);
const here = dirname(fileURLToPath(import.meta.url));
const css = readFileSync(join(here, "u4-2-2-mix.css"), "utf8");
const jsx = readFileSync(join(here, "u4-2-2-mix.jsx"), "utf8");

// Motion tokens read from the computed style of <html>: set them inline, as the theme CSS would (see u4-2-1-mix.test.jsx).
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

// Independent recompute with the core attention function: Q=[2,1], K=I, V from the exam example.
const { q1 } = subject.data.examples;
const V = q1.V;
const att = attention(q1.Q, q1.K, q1.V); // exact weights and exact output
const exactW = att.weights; // [0.669761, 0.330239]
const W = exactW.map((w) => roundTo(w, 4)); // paper weights [0.6698, 0.3302]
const PARTS = W.map((w, j) => V[j].map((v) => roundTo(w * v, 4)));
const SUM = PARTS[0].map((_, d) => roundTo(PARTS.reduce((a, r) => a + r[d], 0), 4));
const HAND = attention(q1.Q, q1.K, q1.V, { roundDigits: 4 }).output; // the exam's hand method: [2.3396, 2.6604]
const VMAX = Math.max(...V.flat());
// The bound numbers this component reads (the c422 golden set): exact output and the hand output.
const c = c422(subject.data.examples);
const EXACT_PARTS = exactW.map((w, j) => V[j].map((v) => w * v));

// One rule per vector, as bind's text() prints it: all whole numbers plain, otherwise every entry at 4 dp.
function vecText(row) {
  const whole = row.every(Number.isInteger);
  return `[${row.map((x) => (whole ? String(x) : x.toFixed(4))).join(", ")}]`;
}

const fillOf = (el) => el.querySelector(".u422m-fill");
// The fill grows by scaleX; motion may write it as a style transform or as the SVG transform attribute.
const scaleOf = (node) => {
  const m = /scaleX\(([-\d.e]+)\)/.exec(`${node.style.transform} ${node.getAttribute("transform") ?? ""}`);
  return m ? Number(m[1]) : null;
};
const block = (c) => c.querySelector(".u422m");
const table = (c) => c.querySelector(".u422m-table");
const dataRows = (c) => [...table(c).querySelectorAll("tbody tr")];
const footRows = (c) => [...table(c).querySelectorAll("tfoot tr")];
const bars = (c) => [...c.querySelectorAll(".u422m-bars .u422m-row")];
const weightFills = (c) => [...c.querySelectorAll(".u422m-fill-w")];

// Cells the table prints: a bare number, or a bracketed vector of plain numbers ([3, 2] or [2.0094, 1.3396]).
const VECTOR = /^\[-?\d+(?:\.\d+)?(?:, -?\d+(?:\.\d+)?)*\]$/;
const isCell = (text) => NUMBER.test(text) || VECTOR.test(text);
// Reads a printed vector back into numbers, for the value checks.
const parseVec = (text) => text.slice(1, -1).split(", ").map(Number);

describe("Blend strip: the table for the query", () => {
  it("is a caption-named table: 'Weighted values for the query', with the four column headers", () => {
    const { container } = render(<Mix values={values} on />);
    expect(table(container).querySelector("caption")).toHaveTextContent("Weighted values for the query");
    const heads = [...table(container).querySelectorAll("thead th")].map((th) => th.textContent);
    expect(heads).toEqual(["Key", "Weight, rounded to four places", "Value row", "Weight times value row"]);
  });

  it("has one row per key with a row header (Key 1, Key 2), then the two sum rows, each labelled", () => {
    const { container } = render(<Mix values={values} on />);
    const rows = dataRows(container);
    expect(rows).toHaveLength(2);
    rows.forEach((tr, j) => expect(tr.querySelector("th[scope='row']")).toHaveTextContent(`Key ${j + 1}`));
    expect(footRows(container)).toHaveLength(2);
    expect([...table(container).querySelectorAll("tfoot th")].map((th) => th.textContent)).toEqual([
      "Sum with the weights rounded to four places, as on paper",
      "Sum with the exact weights",
    ]);
  });

  it("every td is a bare number or a [a, b] vector of plain numbers, and no cell is blank, NaN or undefined", () => {
    const { container } = render(<Mix values={values} on />);
    const cells = [...table(container).querySelectorAll("td")];
    expect(cells).toHaveLength(2 * 3 + 2); // two key rows of three cells, and one cell in each of the two sum rows
    for (const td of cells) expect(isCell(td.textContent), td.outerHTML).toBe(true);
    expect(numberProblems(table(container))).toEqual([]);
  });

  it("each vector cell holds exactly two entries (the query has two dimensions)", () => {
    const { container } = render(<Mix values={values} on />);
    const vecs = [...table(container).querySelectorAll("td")].filter((td) => td.textContent.startsWith("["));
    expect(vecs).toHaveLength(2 * 2 + 2); // value rows, weighted rows, and the two sum cells
    for (const td of vecs) expect(parseVec(td.textContent)).toHaveLength(2);
  });

  it("the printed weights are the core weights rounded to four places, the value rows are V, and the weighted rows are the parts", () => {
    const { container } = render(<Mix values={values} on />);
    const body = dataRows(container);
    expect(body.map((tr) => tr.querySelectorAll("td")[0].textContent)).toEqual(["0.6698", "0.3302"]);
    expect(body.map((tr) => tr.querySelectorAll("td")[1].textContent)).toEqual(["[3, 2]", "[1, 4]"]);
    expect(body.map((tr) => tr.querySelectorAll("td")[2].textContent)).toEqual(["[2.0094, 1.3396]", "[0.3302, 1.3208]"]);
    expect(body.map((tr) => tr.querySelectorAll("td")[2].textContent)).toEqual(PARTS.map(vecText));
  });

  it("the paper foot row prints the sum of the rounded weighted rows, [2.3396, 2.6604], and it equals the golden hand value", () => {
    const { container } = render(<Mix values={values} on />);
    const paper = footRows(container)[0].querySelector("td").textContent;
    expect(paper).toBe("[2.3396, 2.6604]");
    expect(paper).toBe(vecText(SUM));
    // Golden hand value (tests/golden.test.js Q1 roundDigits 4), compared at 1e-3, and to the c422 hand output.
    parseVec(paper).forEach((x, d) => {
      expect(Math.abs(x - HAND[d])).toBeLessThan(1e-3);
      expect(Math.abs(x - c.q1OutputHand[d])).toBeLessThan(1e-3);
    });
  });

  it("the exact foot row prints the unrounded sum to four places, [2.3395, 2.6605], from c.q1OutputExact", () => {
    const { container } = render(<Mix values={values} on />);
    const exact = footRows(container)[1].querySelector("td").textContent;
    expect(exact).toBe("[2.3395, 2.6605]");
    expect(exact).toBe(vecText(c.q1OutputExact.map((x) => roundTo(x, 4))));
    expect(exact).toBe(vecText(att.output.map((x) => roundTo(x, 4))));
    // Unrounded values are 2.33952 and 2.66048, which the 4 dp print turns into 2.3395 and 2.6605.
    parseVec(exact).forEach((x, d) => expect(Math.abs(x - c.q1OutputExact[d])).toBeLessThan(5e-5));
  });

  it("the two foot sums differ only by the rounding caveat: 2.3396 against 2.3395 is NOT equal, and nobody should make them match", () => {
    const { container } = render(<Mix values={values} on />);
    const paper = parseVec(footRows(container)[0].querySelector("td").textContent);
    const exact = parseVec(footRows(container)[1].querySelector("td").textContent);
    // Not equal at 4 dp on the first value: the paper method rounds the weights first, the exact one does not.
    expect(paper[0]).toBe(2.3396);
    expect(exact[0]).toBe(2.3395);
    expect(paper[0]).not.toBe(exact[0]);
    // Each entry differs by one unit in the fourth decimal at most, and no more.
    paper.forEach((x, d) => expect(Math.abs(x - exact[d])).toBeLessThanOrEqual(1e-4 + 1e-9));
  });

  it("the printed numbers equal the bound values, cell by cell", () => {
    const { container } = render(<Mix values={values} on />);
    const weights = dataRows(container).map((tr) => Number(tr.querySelectorAll("td")[0].textContent));
    weights.forEach((w, j) => expect(Math.abs(w - values.mix.weight[j])).toBeLessThan(5e-5));
    expect(values.mix.weight).toEqual(W);
    expect(values.m.mix.part).toEqual(PARTS.map(vecText));
    expect(values.m.mix.sum).toBe(vecText(SUM));
    expect(values.m.mix.exactSum).toBe(vecText(c.q1OutputExact.map((x) => roundTo(x, 4))));
  });
});

describe("Blend strip: the bars beside the table", () => {
  it("the bars are decoration only: aria-hidden, no image role, no sr-only list, and every svg is unfocusable", () => {
    const { container } = render(<Mix values={values} on />);
    expect(container.querySelector(".u422m-bars")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.querySelector("ul.sr-only")).toBeNull();
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("focusable", "false");
  });

  it("one bar row per key, then the rounded and the exact sum rows; the vector bars sit beside each weight bar", () => {
    const { container } = render(<Mix values={values} on />);
    const rows = bars(container);
    expect(rows.map((row) => row.querySelector(".u422m-name").textContent)).toEqual(["Key 1", "Key 2", "Sum, rounded", "Sum, exact"]);
    expect(rows[2]).toHaveAttribute("data-sum");
    expect(rows[3]).toHaveAttribute("data-sum");
    expect(rows[0]).not.toHaveAttribute("data-sum");
    for (const row of rows) expect(row.querySelectorAll(".u422m-svg-v")).toHaveLength(V[0].length);
  });

  it("the fills use only the weight and value tokens: --c-w for the weight bars, --c-v for the value bars, never --c-q or --c-k", () => {
    const { container } = render(<Mix values={values} on />);
    for (const f of container.querySelectorAll(".u422m-fill")) {
      expect(f.classList.contains("u422m-fill-w") || f.classList.contains("u422m-fill-v")).toBe(true);
    }
    expect(css).toMatch(/\.u422m-fill-w\s*\{\s*fill:\s*var\(--c-w\);?\s*\}/);
    expect(css).toMatch(/\.u422m-fill-v\s*\{\s*fill:\s*var\(--c-v\);?\s*\}/);
    expect(css).not.toMatch(/--c-q|--c-k/);
    expect(jsx).not.toMatch(/--c-q|--c-k/);
  });

  it("before the Aggregate step every fill sits at scale 0; at the step the weight bars grow to the exact shares and the sum bars to their totals", async () => {
    const { container, rerender } = render(<Mix values={values} on={false} />);
    for (const f of container.querySelectorAll(".u422m-fill")) expect(scaleOf(f)).toBe(0);
    rerender(<Mix values={values} on />);
    await waitFor(() => {
      const w = weightFills(container).map(scaleOf);
      expect(w[0]).toBeCloseTo(exactW[0], 3);
      expect(w[1]).toBeCloseTo(exactW[1], 3);
      expect(w[2]).toBeCloseTo(1, 3); // the rounded weights add to one
      expect(w[3]).toBeCloseTo(1, 3); // so do the exact weights
    });
    const valueFills = bars(container).map((row) => [...row.querySelectorAll(".u422m-fill-v")].map(scaleOf));
    // Key rows scale the exact weighted values by the largest value V (4); the sum rows scale their printed totals.
    EXACT_PARTS.forEach((row, j) => row.forEach((x, d) => expect(valueFills[j][d]).toBeCloseTo(x / VMAX, 3)));
    SUM.forEach((x, d) => expect(valueFills[2][d]).toBeCloseTo(x / VMAX, 3));
    c.q1OutputExact.forEach((x, d) => expect(valueFills[3][d]).toBeCloseTo(x / VMAX, 3));
  });

  it("with motion allowed the grow takes the --dur-step token: 200 ms into a 5 s step the weight bar has not landed", async () => {
    setTokens("5s", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    const { container, rerender } = render(<Mix values={values} on={false} />);
    rerender(<Mix values={values} on />);
    await new Promise((r) => setTimeout(r, 200));
    const w = weightFills(container).map(scaleOf);
    expect(w[1]).toBeLessThan(exactW[1] * 0.5);
  });

  it("under reduced motion the bars jump to their values at once, with no tween in between", async () => {
    setTokens("5s", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    act(() => setMedia(QUERY, true));
    const { container, rerender } = render(<Mix values={values} on={false} />);
    rerender(<Mix values={values} on />);
    await waitFor(() => expect(scaleOf(weightFills(container)[1])).toBeCloseTo(exactW[1], 3), { timeout: 300 });
    // Sampled over the step: no value lies strictly between the start (0) and the end (the share).
    const seen = [];
    for (let i = 0; i < 5; i += 1) {
      seen.push(scaleOf(weightFills(container)[1]));
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
    }
    for (const s of seen) expect(s === 0 || Math.abs(s - exactW[1]) < 1e-3).toBe(true);
  });
});

describe("Blend strip: hidden until the Aggregate step, its own boundary", () => {
  it.each([
    [0, false],
    [3, false],
    [4, true],
  ])("in See it at step %i the block is always in the DOM and carries data-on %s", (step, on) => {
    const { container, unmount } = render(<See422 step={step} values={values} animate={false} />);
    const b = block(container);
    expect(b).not.toBeNull();
    expect(b.hasAttribute("data-on")).toBe(on);
    expect(b).not.toHaveAttribute("hidden");
    expect(table(container)).not.toBeNull();
    expect(dataRows(container)).toHaveLength(2);
    unmount();
  });

  it("the stylesheet hides the block while it has no data-on, with visibility so its height is kept", () => {
    expect(css).toMatch(/\.u422m:not\(\[data-on\]\)\s*\{\s*visibility:\s*hidden;?\s*\}/);
    expect(css).not.toMatch(/\.u422m[^{]*\{[^}]*display:\s*none/);
  });

  it("a throwing Blend block shows its own boundary message and leaves the flow above it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = { ...values, mix: undefined };
    const { container } = render(<See422 step={4} values={broken} animate={false} />);
    // The five-stage Flow is still drawn: its group and its five box labels.
    expect(screen.getByRole("group", { name: "Scaled dot-product attention, five stages" })).toBeInTheDocument();
    expect([...container.querySelectorAll(".flow-label")].map((el) => el.textContent)).toEqual(["Project", "Compare", "Scale + mask", "Normalise", "Aggregate"]);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("The figure could not be drawn.");
    expect(container.querySelector(".u422m-table")).toBeNull();
    vi.restoreAllMocks();
  });
});
