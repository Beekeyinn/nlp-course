// 4.2.3 extra panel: two heads joined and mixed by W_O, query token chosen by radios.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { bind } from "../../subjects/u4-2-3.js";
import { subject } from "../../../../js/units/u4/text/u4-2-3.js";
import { badNames, BLANK_TEXT, numberProblems } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Mixing423 from "./u4-2-3-extra.jsx";
import Intuition423 from "./u4-2-3-intuition.jsx";

const { values } = bind(subject);
const panel = () => screen.getByRole("group", { name: "Two heads joined and mixed by the output matrix" });
const nums = (cls) => [...panel().querySelectorAll(cls)].map((el) => el.textContent);

describe("Mixing423", () => {
  it("starts on the query token of the worked example with its joined row and layer output", () => {
    render(<Mixing423 values={values} />);
    expect(screen.getByRole("radio", { name: "Token 2" })).toBeChecked();
    expect(nums(".u423x-val")).toEqual(["0.8808", "0.1192", "0.7311", "0.2689"]);
    expect(nums(".u423x-out .u423x-num")).toEqual(["1.2384", "1.7311"]);
    const rows = [...panel().querySelectorAll(".u423x-row")].map((el) => el.textContent);
    expect(rows).toEqual(["Joined row [1.2384, 1.7311]", "Layer output [2.9695, 3.4621]"]);
  });

  it("prints the W_O matrix as a real table with a caption", () => {
    render(<Mixing423 values={values} />);
    const table = within(panel()).getByRole("table");
    expect(table.querySelector("caption").textContent).toContain("2 by 2");
    expect([...table.querySelectorAll("td")].map((c) => c.textContent)).toEqual(["1", "0", "1", "2"]);
  });

  it("choosing token 1 recomputes weights, heads, joined row and output from js/core", async () => {
    const user = userEvent.setup();
    render(<Mixing423 values={values} />);
    await user.click(screen.getByRole("radio", { name: "Token 1" }));
    // Token 1 as query: head 1 q = 1, keys [2, 1] -> scores [2, 1]; head 2 q = 1, keys [1, 0] -> scores [1, 0].
    const s1 = 1 / (1 + Math.exp(-1)); // softmax([2, 1])[0] = sigmoid(1)
    const s2 = 1 / (1 + Math.exp(-1)); // softmax([1, 0])[0] = sigmoid(1)
    const o1 = s1 * 1 + (1 - s1) * 3;
    const o2 = s2 * 2 + (1 - s2) * 1;
    expect(nums(".u423x-val")[0]).toBe(s1.toFixed(4));
    expect(nums(".u423x-val")[2]).toBe(s2.toFixed(4));
    expect(nums(".u423x-out .u423x-num")).toEqual([o1.toFixed(4), o2.toFixed(4)]);
    const rows = [...panel().querySelectorAll(".u423x-row")].map((el) => el.textContent);
    expect(rows[1]).toBe(`Layer output [${(o1 + o2).toFixed(4)}, ${(2 * o2).toFixed(4)}]`);
  });

  it("the live region speaks the chosen token and its output", async () => {
    const user = userEvent.setup();
    render(<Mixing423 values={values} />);
    const live = () => panel().querySelector('[aria-live="polite"]').textContent;
    expect(live()).toContain("Query token 2");
    await user.click(screen.getByRole("radio", { name: "Token 1" }));
    expect(live()).toMatch(/^Query token 1\./);
    expect(live()).toContain("Layer output [");
  });

  it("every printed number is real, names are plain, and no class-material wording appears", () => {
    const { container } = render(<Mixing423 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(badNames(container)).toEqual([]);
    expect(container.textContent).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(SLIDE_REF);
  });

  it("renders nothing without the matrix values", () => {
    const { container } = render(<Mixing423 values={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it("sits inside the Intuition figure, after the token controls", () => {
    render(<Intuition423 values={values} />);
    expect(panel()).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: /Token/ })).toBeInTheDocument();
  });
});
