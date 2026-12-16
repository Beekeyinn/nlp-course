// 4.3.2 KV cache panel: dot products per step with and without the cache, from js/core kvCache.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { bind } from "../../subjects/u4-3-2.js";
import { subject } from "../../../../js/units/u4/text/u4-3-2.js";
import { numberProblems } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition432 from "./u4-3-2-intuition.jsx";
import Cache432 from "./u4-3-2-cache.jsx";

const { values } = bind(subject);
const panel = () => screen.getByRole("group", { name: "KV cache work step by step" });
const rowCells = (step) => [...within(panel()).getByRole("rowheader", { name: String(step) }).closest("tr").querySelectorAll("td")].map((c) => c.textContent);

describe("Cache432", () => {
  it("is a named group around a real table with a caption and four column headers", () => {
    render(<Cache432 values={values} />);
    const t = within(panel()).getByRole("table");
    expect(t.querySelector("caption").textContent).toContain("d_k = 4");
    expect([...t.querySelectorAll("thead th")].map((h) => h.textContent)).toEqual(["Step", "With cache", "Recomputed", "Cached numbers"]);
  });

  it("prints t, t(t+1)/2 and 2 t d_k for every step", () => {
    render(<Cache432 values={values} />);
    for (let t = 1; t <= 6; t += 1) expect(rowCells(t)).toEqual([String(t), String((t * (t + 1)) / 2), String(2 * t * 4)]);
  });

  it("prints the totals 21 and 56 under the table", () => {
    render(<Cache432 values={values} />);
    expect(panel().querySelector(".u432c-total").textContent).toBe("Over all 6 steps: 21 dot products with the cache, 56 without it.");
  });

  it("every printed number is real, no class-material wording, and nothing renders without data", () => {
    const { container } = render(<Cache432 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    const empty = render(<Cache432 values={{}} />);
    expect(empty.container.firstChild).toBeNull();
  });

  it("sits inside the Intuition figure", () => {
    render(<Intuition432 values={values} />);
    expect(panel()).toBeInTheDocument();
  });
});
