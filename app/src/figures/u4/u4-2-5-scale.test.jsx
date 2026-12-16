// 4.2.5 scale panel: one row coloured on a fixed scale and on a fitted scale, through the real Matrix.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { bind } from "../../subjects/u4-2-5.js";
import { subject } from "../../../../js/units/u4/text/u4-2-5.js";
import { BLANK_TEXT, numberProblems } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition425 from "./u4-2-5-intuition.jsx";
import Scale425 from "./u4-2-5-scale.jsx";

const { values } = bind(subject);
const panel = () => screen.getByRole("group", { name: "One row on two colour scales" });
const rowOf = (name) => within(panel()).getByRole("rowheader", { name }).closest("tr");
const cells = (name) => within(rowOf(name)).getAllByRole("cell").map((c) => c.textContent);

describe("Scale425", () => {
  it("starts on the attention row: weights, fixed t equal to the weights, fitted t from the row's min and max", () => {
    render(<Scale425 values={values} />);
    expect(screen.getByRole("radio", { name: "Attention row" })).toBeChecked();
    expect(cells("Value")).toEqual(["0.5760", "0.1400", "0.2840"]);
    expect(cells("Fixed scale 0 to 1: t")).toEqual(["0.5760", "0.1400", "0.2840"]);
    expect(cells(/^Fitted scale/)).toEqual(["1.0000", "0.0000", "0.3302"]);
  });

  it("the correlation row gives the fixed t of (v + 1) / 2 and the fitted t of (v + 0.6) / 1.4", async () => {
    const user = userEvent.setup();
    render(<Scale425 values={values} />);
    await user.click(screen.getByRole("radio", { name: "Correlation row" }));
    expect(cells("Value")).toEqual(["-0.6000", "0.2000", "0.8000"]);
    expect(cells("Fixed scale -1 to 1: t")).toEqual(["0.2000", "0.6000", "0.9000"]);
    expect(cells(/^Fitted scale/)).toEqual(["0.0000", "0.5714", "1.0000"]);
  });

  it("tints every t cell through the shared heat scale and leaves the value row plain", () => {
    const { container } = render(<Scale425 values={values} />);
    const tinted = [...container.querySelectorAll("td[data-fill]")];
    expect(tinted).toHaveLength(6);
    for (const td of tinted) expect(td.getAttribute("style")).toMatch(/--fill-mix: \d+(\.\d+)?%/);
    expect(rowOf("Value").querySelectorAll("td[data-fill]")).toHaveLength(0);
  });

  it("the live region speaks the chosen row", async () => {
    const user = userEvent.setup();
    render(<Scale425 values={values} />);
    const live = () => panel().querySelector('[aria-live="polite"]').textContent;
    expect(live()).toMatch(/^Attention row\. Fixed scale t: 0\.5760/);
    await user.click(screen.getByRole("radio", { name: "Correlation row" }));
    expect(live()).toMatch(/^Correlation row\./);
  });

  it("prints real numbers only, names are plain, no class-material wording, and renders nothing without data", () => {
    const { container } = render(<Scale425 values={values} />);
    expect(numberProblems(container)).toEqual([]);
    expect(container.textContent).not.toMatch(BLANK_TEXT);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    const empty = render(<Scale425 values={{}} />);
    expect(empty.container.firstChild).toBeNull();
  });

  it("sits inside the Intuition figure, after the attention map", () => {
    render(<Intuition425 values={values} />);
    expect(panel()).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Attention map reader" })).toBeInTheDocument();
  });
});
