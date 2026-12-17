// 4.2.1 Blend strip (Mix): the table twin for token 2 (weights, value rows, weighted rows, their sum), the motion bars beside it,
// hidden until the Blend step, and a FigureBoundary of its own inside See421.
import { act, render, screen, waitFor } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { subject } from "../../../../js/units/u4/text/u4-2-1.js";
import { attention, matmul, roundTo, transpose } from "../../../../js/core/attention.js";
import { bind } from "../../subjects/u4-2-1.js";
import { NUMBER, numberProblems } from "../../test/figure-numbers.js";
import Mix from "./u4-2-1-mix.jsx";
import See421 from "./u4-2-1-see.jsx";

const QUERY = "(prefers-reduced-motion: reduce)";
const root = document.documentElement;
const { values } = bind(subject);
const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "u4-2-1-mix.css"), "utf8");

// Motion tokens read from the computed style of <html>: set them inline, as the theme CSS would (see u4-2-5-bars.test.jsx).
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

// Independent recompute with the core attention functions: Q, K, V from X and the weights, then token 2's weights, parts and sum.
const { qkv } = subject.data.examples;
const Q = matmul(qkv.X, qkv.Wq);
const K = matmul(qkv.X, qkv.Wk);
const V = matmul(qkv.X, qkv.Wv);
const att = attention(Q, K, V);
const W2 = att.weights[1].map((w) => roundTo(w, 4));
const PARTS = W2.map((w, j) => V[j].map((v) => roundTo(w * v, 4)));
const SUM = PARTS[0].map((_, d) => roundTo(PARTS.reduce((a, r) => a + r[d], 0), 4));
const VMAX = Math.max(...V.flat());

const fillOf = (el) => el.querySelector(".u421m-fill");
// The fill grows by scaleX; motion may write it as a style transform or as the SVG transform attribute.
const scaleOf = (node) => {
  const m = /scaleX\(([-\d.e]+)\)/.exec(`${node.style.transform} ${node.getAttribute("transform") ?? ""}`);
  return m ? Number(m[1]) : null;
};
const block = (c) => c.querySelector(".u421m");
const table = (c) => c.querySelector(".u421m-table");
const dataRows = (c) => [...table(c).querySelectorAll("tbody tr")];
const bars = (c) => [...c.querySelectorAll(".u421m-bars .u421m-row")];

// Cells the table prints: a bare number, or a bracketed vector of plain numbers ([1, 0] or [0.1956, 0.0000]).
const VECTOR = /^\[-?\d+(?:\.\d+)?(?:, -?\d+(?:\.\d+)?)*\]$/;
const isCell = (text) => NUMBER.test(text) || VECTOR.test(text);

describe("Blend strip: the table for token 2", () => {
  it("is a caption-named table: 'Weighted values for token 2', with the four column headers", () => {
    const { container } = render(<Mix values={values} on />);
    expect(table(container).querySelector("caption")).toHaveTextContent("Weighted values for token 2");
    const heads = [...table(container).querySelectorAll("thead th")].map((th) => th.textContent);
    expect(heads).toEqual(["Token", "Weight", "Value row", "Weight times value row"]);
  });

  it("has one row per token with a row header, and a sum row that names token 2", () => {
    const { container } = render(<Mix values={values} on />);
    const rows = dataRows(container);
    expect(rows).toHaveLength(values.mix.weight.length);
    rows.forEach((tr, j) => expect(tr.querySelector("th[scope='row']")).toHaveTextContent(`Token ${j + 1}`));
    expect(table(container).querySelector("tfoot th")).toHaveTextContent("Sum, the new vector of token 2");
  });

  it("every cell is a bare number or a [a, b] vector of plain numbers, and no cell is blank, NaN or undefined", () => {
    const { container } = render(<Mix values={values} on />);
    const cells = [...table(container).querySelectorAll("td")];
    expect(cells).toHaveLength(2 * 3 + 1); // two token rows of three cells, and the sum cell
    for (const td of cells) expect(isCell(td.textContent), td.outerHTML).toBe(true);
    expect(numberProblems(table(container))).toEqual([]);
  });

  it("the printed weights are token 2's weights to four decimals, the value rows are V, and the parts and sum are the weighted rows", () => {
    const { container } = render(<Mix values={values} on />);
    const body = dataRows(container);
    expect(body.map((tr) => tr.querySelectorAll("td")[0].textContent)).toEqual(W2.map((w) => w.toFixed(4)));
    expect(body.map((tr) => tr.querySelectorAll("td")[1].textContent)).toEqual(V.map((row) => `[${row.join(", ")}]`));
    expect(body.map((tr) => tr.querySelectorAll("td")[2].textContent)).toEqual(PARTS.map(vecText));
    expect(table(container).querySelector("tfoot td").textContent).toBe(vecText(SUM));
  });

  it("the printed numbers equal the bound values, token by token", () => {
    const { container } = render(<Mix values={values} on />);
    const weights = dataRows(container).map((tr) => Number(tr.querySelectorAll("td")[0].textContent));
    weights.forEach((w, j) => expect(Math.abs(w - values.mix.weight[j])).toBeLessThan(5e-5));
    expect(values.mix.weight).toEqual(W2);
    expect(values.mix.part).toEqual(PARTS);
    expect(values.mix.sum).toEqual(SUM);
    expect(values.m.mix.part[1]).toBe(vecText(PARTS[1]));
  });

  it("the sum of the weights is one, and the weighted rows add up to the output row for token 2 at four decimals", () => {
    expect(roundTo(W2[0] + W2[1], 4)).toBe(1);
    expect(SUM).toEqual(att.output[1].map((x) => roundTo(x, 4)));
  });
});

describe("Blend strip: the bars beside the table", () => {
  it("the bars are decoration only: aria-hidden, no image role, and no sr-only list repeats the table", () => {
    const { container } = render(<Mix values={values} on />);
    expect(container.querySelector(".u421m-bars")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.querySelector("ul.sr-only")).toBeNull();
    for (const svg of container.querySelectorAll("svg")) expect(svg).toHaveAttribute("focusable", "false");
  });

  it("one bar row per token plus the sum row, and the vector bars sit beside each weight bar", () => {
    const { container } = render(<Mix values={values} on />);
    const rows = bars(container);
    expect(rows).toHaveLength(values.mix.weight.length + 1);
    expect(rows.at(-1)).toHaveAttribute("data-sum");
    rows.forEach((row, k) => {
      expect(row.querySelector(".u421m-name").textContent).toBe(k < values.mix.weight.length ? `Token ${k + 1}` : "Sum");
      expect(row.querySelectorAll(".u421m-svg-v")).toHaveLength(V[0].length);
    });
  });

  it("the fills use only the weight and value tokens: --c-w for the weight bars, --c-v for the value bars, never --c-q or --c-k", () => {
    const { container } = render(<Mix values={values} on />);
    for (const f of container.querySelectorAll(".u421m-fill")) {
      expect(f.classList.contains("u421m-fill-w") || f.classList.contains("u421m-fill-v")).toBe(true);
    }
    expect(css).toMatch(/\.u421m-fill-w\s*\{\s*fill:\s*var\(--c-w\);?\s*\}/);
    expect(css).toMatch(/\.u421m-fill-v\s*\{\s*fill:\s*var\(--c-v\);?\s*\}/);
    expect(css).not.toMatch(/--c-q|--c-k/);
  });

  it("before the Blend step every fill sits at scale 0; at the step they grow to the share of the largest value", async () => {
    const { container, rerender } = render(<Mix values={values} on={false} />);
    for (const f of container.querySelectorAll(".u421m-fill")) expect(scaleOf(f)).toBe(0);
    rerender(<Mix values={values} on />);
    await waitFor(() => {
      const weightFills = [...container.querySelectorAll(".u421m-fill-w")].map(scaleOf);
      expect(weightFills[0]).toBeCloseTo(W2[0], 3);
      expect(weightFills[1]).toBeCloseTo(W2[1], 3);
      expect(weightFills.at(-1)).toBeCloseTo(1, 3); // the sum of the weights
    });
    const valueFills = bars(container).map((row) => [...row.querySelectorAll(".u421m-fill-v")].map(scaleOf));
    // Token 2's second part is [1.6088, 0.8044]: scaled by the largest value (2) it is [0.8044, 0.4022].
    expect(valueFills[1][0]).toBeCloseTo(PARTS[1][0] / VMAX, 3);
    expect(valueFills[1][1]).toBeCloseTo(PARTS[1][1] / VMAX, 3);
    // A zero part draws nothing at all (the floor applies only to a non-zero share).
    expect(valueFills[0][1]).toBe(0);
  });

  it("with motion allowed the grow takes the --dur-step token, so it has not landed 200 ms into a 5 s step", async () => {
    setTokens("5s", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    const { container, rerender } = render(<Mix values={values} on={false} />);
    rerender(<Mix values={values} on />);
    await new Promise((r) => setTimeout(r, 200));
    const w = [...container.querySelectorAll(".u421m-fill-w")].map(scaleOf);
    expect(w[1]).toBeLessThan(W2[1] * 0.5);
  });

  it("under reduced motion the bars jump to their values at once, with no tween in between", async () => {
    setTokens("5s", "cubic-bezier(0.2, 0.7, 0.2, 1)");
    act(() => setMedia(QUERY, true));
    const { container, rerender } = render(<Mix values={values} on={false} />);
    rerender(<Mix values={values} on />);
    await waitFor(() => expect(scaleOf([...container.querySelectorAll(".u421m-fill-w")][1])).toBeCloseTo(W2[1], 3), { timeout: 300 });
    // Sampled over the step: no value lies strictly between the start (0) and the end (the weight).
    const seen = [];
    for (let i = 0; i < 5; i += 1) {
      seen.push(scaleOf([...container.querySelectorAll(".u421m-fill-w")][1]));
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
    }
    for (const s of seen) expect(s === 0 || Math.abs(s - W2[1]) < 1e-3).toBe(true);
  });
});

describe("Blend strip: hidden until the Blend step, its own boundary", () => {
  it.each([
    [0, false],
    [3, false],
    [4, true],
  ])("in See it at step %i the block carries data-on %s, and the table is in the DOM either way", (step, on) => {
    const { container, unmount } = render(<See421 step={step} values={values} animate={false} />);
    expect(block(container).hasAttribute("data-on")).toBe(on);
    expect(table(container)).not.toBeNull();
    expect(dataRows(container)).toHaveLength(values.mix.weight.length);
    unmount();
  });

  it("the stylesheet hides the block while it has no data-on, with visibility so its height is kept", () => {
    expect(css).toMatch(/\.u421m:not\(\[data-on\]\)\s*\{\s*visibility:\s*hidden;?\s*\}/);
    expect(css).not.toMatch(/\.u421m[^{]*\{[^}]*display:\s*none/);
  });

  it("a failing Blend block shows its own boundary message and leaves the flow above it", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = { ...values, mix: undefined };
    const { container } = render(<See421 step={4} values={broken} animate={false} />);
    expect(screen.getByRole("group", { name: "Self-attention, five stages (boxes show the result for token 2)" })).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("The figure could not be drawn.");
    expect(container.querySelector(".u421m-table")).toBeNull();
    vi.restoreAllMocks();
  });
});

// One rule per vector, as bind's text() prints it: all whole numbers plain, otherwise every entry at 4 dp.
function vecText(row) {
  const whole = row.every(Number.isInteger);
  return `[${row.map((x) => (whole ? String(x) : x.toFixed(4))).join(", ")}]`;
}
