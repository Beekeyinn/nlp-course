// 5.3.3 figures through their real components: Intuition (parameter slider on a log scale, experts and experts-used sliders, live region) and See (two-lane Flow in SeeIt, eight steps).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { BLANK_TEXT, badNames, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u5-3-3.js";
import { subject } from "../../../../js/units/u5/text/u5-3-3.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";
import Intuition533 from "./u5-3-3-intuition.jsx";
import See533 from "./u5-3-3-see.jsx";

const { values } = bind(subject);
const slider = (name) => screen.getByRole("slider", { name });
const box = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const paramSlider = () => slider("Parameters in billions");
const paramBox = () => box("Parameters in billions");
const expBox = () => box("Experts");
const usedSlider = () => slider("Experts used for each token");
const usedBox = () => box("Experts used");
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const dds = (c) => [...c.querySelectorAll(".u533-facts dd")];
const N_TEXT = (c) => dds(c)[0].textContent;
const D_TEXT = (c) => dds(c)[1].textContent;
const SHARE = (c) => dds(c)[3].textContent;
// Operations cell: mantissa from the aria-hidden span, exponent from the sup.
const OPS = (c) => {
  const dd = dds(c)[2];
  return { mant: dd.querySelector('span[aria-hidden="true"]').textContent.split("×")[0].trim(), exp: dd.querySelector("sup").textContent };
};
const valsText = (c) => [N_TEXT(c), D_TEXT(c), JSON.stringify(OPS(c)), SHARE(c), barVals(c).join(" ")].join(" | ");
const barVals = (c) => [...c.querySelectorAll(".u533-val")].map((el) => el.textContent);
const GOLDEN_LIVE = "Parameters 7 billion, tokens 140,000,000,000, operations 5.88 times 10 to the power 21. With 8 experts and the top 2 used, 25% of the expert weights run and all 8 stay in memory.";

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: controls and printed outputs", () => {
  it("renders with the bound values and no console errors", () => {
    render(<Intuition533 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("is a labelled group with three sliders and three number boxes, each named in plain words", () => {
    const { container } = render(<Intuition533 values={values} />);
    expect(screen.getByRole("group", { name: "Training budget and mixture of experts share" })).toBeInTheDocument();
    expect(screen.getAllByRole("slider")).toHaveLength(3);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(3);
    expect(container.querySelector('[role="img"]')).toBeNull();
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
    expect(badNames(container)).toEqual([]);
  });

  it("starts at the golden numbers: 7,000,000,000 parameters, 140,000,000,000 tokens, 5.88 x 10^21, 25% and the bars 2 of 8 and 8 of 8", () => {
    const { container } = render(<Intuition533 values={values} />);
    expect(paramSlider()).toHaveValue(String(Math.log10(7)));
    expect(paramBox()).toHaveValue(7);
    expect(expBox()).toHaveValue(8);
    expect(usedBox()).toHaveValue(2);
    expect(N_TEXT(container)).toBe("7,000,000,000");
    expect(D_TEXT(container)).toBe("140,000,000,000");
    expect(OPS(container)).toEqual({ mant: "5.88", exp: "21" });
    expect(SHARE(container)).toBe("25%");
    expect(barVals(container)).toEqual(["8 of 8", "2 of 8"]);
  });

  it("the training row names its factor: 6 × N × D, and the tokens row names 20 per parameter", () => {
    const { container } = render(<Intuition533 values={values} />);
    const labels = [...container.querySelectorAll(".u533-facts dt")].map((d) => d.textContent);
    expect(labels).toEqual(["Parameters N", "Training tokens D, 20 per parameter", "Training operations C, about 6 × N × D", "Share of the expert weights that run"]);
  });

  it("the live region starts with the golden sentence, a polite atomic region that is sr-only", () => {
    const { container } = render(<Intuition533 values={values} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live).toHaveClass("sr-only");
    expect(liveText()).toBe(GOLDEN_LIVE);
  });

  it("the typed parameter count 8.9 gives 8,900,000,000 parameters, 178,000,000,000 tokens and 9.51 x 10^21 (two decimals of 9.5052)", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(paramBox(), { target: { value: "8.9" } });
    expect(paramSlider()).toHaveValue(String(Math.log10(8.9)));
    expect(N_TEXT(container)).toBe("8,900,000,000");
    expect(D_TEXT(container)).toBe("178,000,000,000");
    expect(OPS(container)).toEqual({ mant: "9.51", exp: "21" });
    expect(6 * 8.9e9 * 1.78e11 / 1e21).toBeCloseTo(9.5052, 4);
  });

  it("every control changes at least one printed value (parameter box, experts, experts used)", () => {
    const { container } = render(<Intuition533 values={values} />);
    const start = valsText(container);
    fireEvent.change(paramBox(), { target: { value: "8.9" } });
    const afterParams = valsText(container);
    expect(afterParams).not.toBe(start);
    fireEvent.change(expBox(), { target: { value: "16" } });
    const afterExperts = valsText(container);
    expect(afterExperts).not.toBe(afterParams);
    expect(SHARE(container)).toBe("12.5%");
    expect(barVals(container)).toEqual(["16 of 16", "2 of 16"]);
    fireEvent.change(usedBox(), { target: { value: "1" } });
    expect(valsText(container)).not.toBe(afterExperts);
    expect(SHARE(container)).toBe("6.25%");
  });

  it("the parameter slider keys: Arrow takes about a quarter, Shift or Page takes a decade, Home and End are the ends", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.keyDown(paramSlider(), { key: "ArrowRight" });
    expect(paramBox()).toHaveValue(8.8);
    expect(N_TEXT(container)).toBe("8,800,000,000");
    fireEvent.keyDown(paramSlider(), { key: "ArrowRight", shiftKey: true });
    expect(paramBox()).toHaveValue(88);
    fireEvent.keyDown(paramSlider(), { key: "Home" });
    expect(N_TEXT(container)).toBe("100,000,000");
    fireEvent.keyDown(paramSlider(), { key: "End" });
    expect(N_TEXT(container)).toBe("1,000,000,000,000");
    fireEvent.keyDown(paramSlider(), { key: "PageDown" });
    expect(N_TEXT(container)).toBe("100,000,000,000");
  });

  it("the parameter slider clamps at 0.1 and 1000 billion", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.keyDown(paramSlider(), { key: "End" });
    fireEvent.keyDown(paramSlider(), { key: "ArrowRight", shiftKey: true });
    expect(paramBox()).toHaveValue(1000);
    fireEvent.keyDown(paramSlider(), { key: "Home" });
    fireEvent.keyDown(paramSlider(), { key: "ArrowLeft", shiftKey: true });
    expect(paramBox()).toHaveValue(0.1);
    expect(N_TEXT(container)).toBe("100,000,000");
  });

  it("Shift with an arrow key works from the parameter number box: 7 becomes 70", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.keyDown(paramBox(), { key: "ArrowUp", shiftKey: true });
    expect(paramBox()).toHaveValue(70);
    expect(N_TEXT(container)).toBe("70,000,000,000");
    fireEvent.keyDown(paramBox(), { key: "ArrowUp" });
    expect(paramBox()).toHaveValue(70);
  });

  it("the experts-used slider: Shift steps by 4, plain arrows are left to the browser, and the value stays at or below the experts", () => {
    render(<Intuition533 values={values} />);
    fireEvent.keyDown(usedSlider(), { key: "ArrowRight" });
    expect(usedBox()).toHaveValue(2);
    fireEvent.keyDown(usedSlider(), { key: "ArrowRight", shiftKey: true });
    expect(usedBox()).toHaveValue(6);
    fireEvent.keyDown(usedSlider(), { key: "ArrowRight", shiftKey: true });
    expect(usedBox()).toHaveValue(8);
    fireEvent.keyDown(usedSlider(), { key: "ArrowRight", shiftKey: true });
    expect(usedBox()).toHaveValue(8);
  });

  it("the experts slider shrinking below the experts used pulls the used count down with it", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(usedBox(), { target: { value: "8" } });
    expect(barVals(container)).toEqual(["8 of 8", "8 of 8"]);
    fireEvent.change(expBox(), { target: { value: "4" } });
    expect(usedBox()).toHaveValue(4);
    expect(usedSlider()).toHaveAttribute("max", "4");
    expect(barVals(container)).toEqual(["4 of 4", "4 of 4"]);
    expect(SHARE(container)).toBe("100%");
  });

  it("the expert squares: held row fills every square, run row fills the used ones and leaves the rest hollow and dashed", () => {
    const { container } = render(<Intuition533 values={values} />);
    const [held, run] = container.querySelectorAll(".u533-cells");
    expect(held.querySelectorAll("rect.u533-held")).toHaveLength(8);
    expect(run.querySelectorAll("rect.u533-run")).toHaveLength(2);
    expect(run.querySelectorAll("rect.u533-idle")).toHaveLength(6);
    for (const s of container.querySelectorAll(".u533-cells")) expect(s).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector(".u533-note").textContent).toBe("A dashed square is an expert that does not run for this token.");
  });

  it("the number boxes and sliders stay in sync", () => {
    render(<Intuition533 values={values} />);
    fireEvent.change(paramSlider(), { target: { value: String(Math.log10(70)) } });
    expect(paramBox()).toHaveValue(70);
    fireEvent.change(usedBox(), { target: { value: "5" } });
    expect(usedSlider()).toHaveValue("5");
  });

  it("an out-of-range parameter entry shows an alert, keeps the last good value and the printed numbers", () => {
    const { container } = render(<Intuition533 values={values} />);
    const before = valsText(container);
    fireEvent.change(paramBox(), { target: { value: "1500" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0.1 to 1000. The figure keeps the last good value.");
    expect(paramBox()).toHaveAttribute("aria-invalid", "true");
    expect(valsText(container)).toBe(before);
    expect(liveText()).toBe(GOLDEN_LIVE);
    fireEvent.blur(paramBox());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("typed 0 is a legal start of 0.1 (partial), so no alert while typing; the figure keeps 7 billion", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(paramBox(), { target: { value: "0" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(N_TEXT(container)).toBe("7,000,000,000");
  });

  // partialParams: "0.05" tops out at 0.0599 whatever is appended, so it is an error, not a start.
  it("typed 0.05 (below 0.1) gets the range alert", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(paramBox(), { target: { value: "0.05" } });
    expect(screen.getByRole("alert")).toHaveTextContent("from 0.1 to 1000");
    expect(N_TEXT(container)).toBe("7,000,000,000");
  });

  it("a whole-number box rejects a fraction for the experts, with the whole-number rule", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(expBox(), { target: { value: "2.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 2 to 16. The figure keeps the last good value.");
    expect(expBox()).toHaveAttribute("aria-invalid", "true");
    expect(barVals(container)).toEqual(["8 of 8", "2 of 8"]);
    fireEvent.change(expBox(), { target: { value: "17" } });
    expect(screen.getByRole("alert")).toHaveTextContent("from 2 to 16");
  });

  it("the live region speaks a changed value on typing, with the budget and the share", () => {
    render(<Intuition533 values={values} />);
    fireEvent.change(paramBox(), { target: { value: "8.9" } });
    expect(liveText()).toBe(
      "Parameters 8.9 billion, tokens 178,000,000,000, operations 9.51 times 10 to the power 21. With 8 experts and the top 2 used, 25% of the expert weights run and all 8 stay in memory.",
    );
    fireEvent.change(usedBox(), { target: { value: "4" } });
    expect(liveText()).toContain("With 8 experts and the top 4 used, 50% of the expert weights run");
  });

  it("the printed numbers are real at the start and after every control (no NaN, dash, blank or e-notation)", () => {
    const { container } = render(<Intuition533 values={values} />);
    const check = (when) => {
      expect(numberProblems(container), when).toEqual([]);
      expect(plainText(container), when).not.toMatch(BLANK_TEXT);
      expect(plainText(container), when).not.toMatch(/\d[eE][-+]?\d/);
      expect(plainText(container), when).not.toMatch(SLIDE_REF);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const v of ["0.1", "1", "1000"]) {
      fireEvent.change(paramBox(), { target: { value: v } });
      check(`params ${v}`);
    }
    fireEvent.change(expBox(), { target: { value: "16" } });
    check("experts 16");
    fireEvent.change(usedBox(), { target: { value: "16" } });
    check("used 16");
  });

  it("with no values the figure throws its named error: no fallback data is printed", () => {
    expect(() => render(<Intuition533 values={{}} />)).toThrow(
      "5.3.3 intuition: values.tokensPerParam, opsPerToken, N, experts and topK are missing or out of range",
    );
  });

  // Trailing zero trimmed (String(Number(mant))): same form as the page text and Check Q2.
  it("1 billion parameters prints the mantissa in the same form as the page text: 1.2 × 10^20, not 1.20 × 10^20", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(paramBox(), { target: { value: "1" } });
    expect(OPS(container)).toEqual({ mant: "1.2", exp: "20" });
  });

  // Label says "about": 8.9 billion gives 9.51 × 10^21 against an exact 9.5052 × 10^21.
  it("the operations row says about when the mantissa is rounded (8.9 billion: about 9.51 × 10^21)", () => {
    const { container } = render(<Intuition533 values={values} />);
    fireEvent.change(paramBox(), { target: { value: "8.9" } });
    const label = container.querySelectorAll(".u533-facts dt")[2].textContent;
    expect(label).toMatch(/about/);
  });
});

describe("See figure: scaling lane above routing lane", () => {
  const LABELS = ["Parameters N", "Training tokens D", "Training operations C", "Router scores", "Softmax", "Top-k pick", "Renormalise", "Expert mix"];
  // Lit box per step (aria-current) and lit edge count, from ACTIVE in the figure.
  const CURRENT = [["Parameters N"], ["Training tokens D"], ["Training operations C"], ["Router scores"], ["Softmax"], ["Top-k pick"], ["Renormalise"], ["Expert mix"]];
  const EDGES_LIT = [0, 1, 1, 0, 1, 1, 1, 1];
  const boxes = () => [...document.querySelectorAll(".flow-box")];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box1 = (name) => boxes().find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subOf = (name) => box1(name).querySelector(".flow-sub").textContent;
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const words = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const stateOf = (name) => box1(name).dataset.state;

  it("renders with no console errors and is a named group, with eight boxes in lane order", () => {
    render(<See533 step={0} values={values} animate={false} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Scaling lane and expert routing lane" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    expect(boxes().map((b) => b.tagName)).toEqual(Array(8).fill("BUTTON"));
  });

  it("the sr-only list names each arrow with its packet, scaling lane first then routing", () => {
    render(<See533 step={0} values={values} animate={false} />);
    expect(words()).toEqual([
      "Parameters N to Training tokens D: N = 7,000,000,000",
      "Training tokens D to Training operations C: D = 140,000,000,000",
      "Router scores to Softmax: scores: 1×8",
      "Softmax to Top-k pick: probs: 1×8",
      "Top-k pick to Renormalise: chosen: 1×2",
      "Renormalise to Expert mix: weights: 1×2",
    ]);
  });

  it("each step lights its box (aria-current) and the edge into it, as the figure's active table says", () => {
    CURRENT.forEach((names, s) => {
      const { unmount } = render(<See533 step={s} values={values} animate={false} />);
      expect(current(), `step ${s + 1}`).toEqual(names);
      expect(litEdges(), `step ${s + 1} edges`).toBe(EDGES_LIT[s]);
      unmount();
    });
  });

  it("the scaling boxes stay done while the routing lane runs; at the last step the Expert mix box is active and seven are done", () => {
    render(<See533 step={7} values={values} animate={false} />);
    expect(boxes().map((b) => b.dataset.state)).toEqual(["done", "done", "done", "done", "done", "done", "done", "active"]);
    expect(stateOf("Parameters N")).toBe("done");
    expect(stateOf("Training operations C")).toBe("done");
    expect(box1("Expert mix").querySelector(".flow-done")).toBeNull();
  });

  it("done boxes say so in words as well as the tick (not colour alone)", () => {
    render(<See533 step={3} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-done")).toHaveLength(3);
    expect(document.querySelectorAll(".flow-done[aria-hidden='true']")).toHaveLength(3);
    expect(box1("Parameters N").textContent).toContain("(done)");
    expect(box1("Router scores").textContent).not.toContain("(done)");
  });

  it("before its step a box shows its operation; from its step on it shows the live result", () => {
    const { rerender } = render(<See533 step={0} values={values} animate={false} />);
    expect(subOf("Parameters N")).toBe("N = 7,000,000,000");
    expect(subOf("Training tokens D")).toBe("20 tokens per parameter");
    expect(subOf("Training operations C")).toBe("6 × N × D");
    expect(subOf("Router scores")).toBe("one score per expert");
    rerender(<See533 step={1} values={values} animate={false} />);
    expect(subOf("Training tokens D")).toBe("D = 140,000,000,000");
    rerender(<See533 step={2} values={values} animate={false} />);
    expect(subOf("Training operations C")).toBe("C = 5.88 × 10²¹");
    rerender(<See533 step={7} values={values} animate={false} />);
    expect(subOf("Renormalise")).toBe("weights: 1×2");
    expect(subOf("Expert mix")).toBe("2 of 8 experts ran");
  });

  it("a grid box shows its table only once reached (16 cells for the 2 x 8 softmax); the maths lives in the dialog", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { rerender } = render(<See533 step={3} values={values} animate={false} />);
    expect(box1("Softmax").querySelectorAll(".flow-cell")).toHaveLength(0);
    rerender(<See533 step={4} values={values} animate={false} />);
    expect(box1("Softmax").querySelectorAll(".flow-cell")).toHaveLength(16);
    expect(box1("Parameters N").querySelectorAll(".flow-cell")).toHaveLength(0);
    await user.click(box1("Renormalise"));
    const dialog = screen.getByRole("dialog", { name: "Renormalise" });
    expect(dialog.textContent).toContain("Sum = 0.4289 + 0.2130 = 0.6419");
    expect(dialog.textContent).toContain("0.2130 / 0.6419 = 0.3318");
    await user.keyboard("{Escape}");
    await user.click(box1("Parameters N"));
    expect(screen.getByRole("dialog", { name: "Parameters N" }).textContent).toContain("N = 7,000,000,000 parameters");
    await user.keyboard("{Escape}");
  });

  it("at step 7 each grid box prints its cells: router scores, softmax, top-k and renormalise", () => {
    render(<See533 step={6} values={values} animate={false} />);
    const cells = (name) => [...box1(name).querySelectorAll(".flow-cell")].map((c) => c.textContent);
    expect(cells("Router scores")).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "0.2", "1.4", "-0.5", "0.3", "2.1", "-0.2", "0.0", "0.6"]);
    expect(cells("Softmax")).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "0.0641", "0.2130", "0.0319", "0.0709", "0.4289", "0.0430", "0.0525", "0.0957"]);
    expect(cells("Top-k pick")).toEqual(["expert 5", "expert 2", "0.4289", "0.2130"]);
    expect(cells("Renormalise")).toEqual(["expert 5", "expert 2", "0.6682", "0.3318"]);
  });

  it("the Expert mix box lists its weighted lines once reached (step 8)", () => {
    render(<See533 step={7} values={values} animate={false} />);
    const linesOf = (name) => [...box1(name).querySelectorAll(".flow-line")].map((c) => c.textContent);
    expect(linesOf("Expert mix")).toEqual(["0.6682 × expert 5", "0.3318 × expert 2", "share run: 25%"]);
  });

  it("the In and Out strip at each of the 8 steps prints the named values, whole numbers bare", () => {
    const expectedStrip = [
      ["Model size = 7,000,000,000 parameters", "N = 7,000,000,000"],
      ["N = 7,000,000,000", "Tokens per parameter = 20", "D = 140,000,000,000"],
      ["N = 7,000,000,000", "D = 140,000,000,000", "C = 5.88 × 10 to the power 21"],
      ["Experts = 8", "Scores = [0.2, 1.4, -0.5, 0.3, 2.1, -0.2, 0.0, 0.6]"],
      ["Scores = [0.2, 1.4, -0.5, 0.3, 2.1, -0.2, 0.0, 0.6]", "Probabilities = [0.0641, 0.2130, 0.0319, 0.0709, 0.4289, 0.0430, 0.0525, 0.0957]"],
      ["Probabilities = [0.0641, 0.2130, 0.0319, 0.0709, 0.4289, 0.0430, 0.0525, 0.0957]", "Chosen = expert 5 (0.4289), expert 2 (0.2130)"],
      ["Chosen = expert 5 (0.4289), expert 2 (0.2130)", "Sum = 0.6419", "Weights = [0.6682, 0.3318]"],
      ["Weights = [0.6682, 0.3318]", "Experts that ran = 2 of 8", "Share of expert weights = 25%", "Experts in memory = 8 of 8"],
    ];
    for (let s = 0; s < 8; s += 1) {
      const { container, unmount } = render(<See533 step={s} values={values} animate={false} />);
      const got = [...container.querySelectorAll(".stepdata dd")].map((d) => d.textContent);
      expect(got, `step ${s + 1}`).toEqual(expectedStrip[s]);
      unmount();
    }
  });

  it("the dialog for Training operations C shows the hand route, and Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See533 step={2} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Training operations C/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Training operations C" });
    expect(dialog.textContent).toContain("6 × 7 × 1.4 = 58.8, and 9 + 11 = 20");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the Expert mix dialog shows the weighted sum and the 2 of 8 share", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See533 step={7} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Expert mix/ }));
    const dialog = screen.getByRole("dialog", { name: "Expert mix" });
    expect(dialog.textContent).toContain("2 of 8 experts ran: 25% of the expert weights");
    expect(dialog.textContent).toContain("All 8 experts stay in memory");
    await user.keyboard("{Escape}");
  });

  it("the In and Out strip prints the live numbers: step 1 model size and N, step 3 the budget as words, step 8 the share and the memory", () => {
    const { rerender } = render(<See533 step={0} values={values} animate={false} />);
    const strip = () => document.querySelector(".stepdata");
    expect(strip().textContent).toContain("Model size = 7,000,000,000 parameters");
    expect(strip().textContent).toContain("N = 7,000,000,000");
    rerender(<See533 step={2} values={values} animate={false} />);
    expect(strip().textContent).toContain("C = 5.88 × 10 to the power 21");
    rerender(<See533 step={7} values={values} animate={false} />);
    expect(strip().textContent).toContain("Experts that ran = 2 of 8");
    expect(strip().textContent).toContain("Share of expert weights = 25%");
    expect(strip().textContent).toContain("Experts in memory = 8 of 8");
  });

  it("the printed text has no placeholder, NaN, blank or e-notation at any step", () => {
    for (let s = 0; s < 8; s += 1) {
      const { container, unmount } = render(<See533 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s + 1}`).toEqual([]);
      expect(plainText(container), `step ${s + 1}`).not.toMatch(BLANK_TEXT);
      expect(plainText(container), `step ${s + 1}`).not.toMatch(/\d[eE][-+]?\d/);
      expect(badNames(container), `step ${s + 1}`).toEqual([]);
      unmount();
    }
  });

  it("the scroll region is not focusable or named while the diagram fits (jsdom has no overflow; the 375 px check is in the browser pass)", () => {
    render(<See533 step={0} values={values} animate={false} />);
    expect(document.querySelector('[aria-label="Diagram (scrolls sideways)"]')).toBeNull();
    expect(document.querySelector(".flow-scroll")?.getAttribute("tabindex")).toBeNull();
  });

  it("animate false shows the end state: no moving dots when the step moves on", () => {
    const { rerender } = render(<See533 step={0} values={values} animate={false} />);
    rerender(<See533 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the SeeIt stepper walks all eight steps with the captions and the lit boxes, and Next moves on", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See533} values={values} label="Scaling and routing: step by step" />);
    const next = within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" });
    const captions = [];
    for (let i = 0; i < 8; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 8`)).toBeInTheDocument();
      expect(current(), `step ${i + 1}`).toEqual(CURRENT[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 7) await user.click(next);
    }
    expect(captions).toHaveLength(8);
    expect(captions[0]).toContain("Take a model with 7,000,000,000 parameters, so N = 7,000,000,000.");
    expect(captions[1]).toContain("D = 140,000,000,000 tokens.");
    expect(captions[5]).toContain("Keep the top 2: expert 5 with 0.4289 and expert 2 with 0.2130.");
    expect(captions[7]).toContain("2 of 8 experts ran, a share of 0.2500.");
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
  });

  it("mutating the bound input changes what both lanes show (N = 1e9 gives 1.2 × 10^20 in the C box)", () => {
    const edited = structuredClone(subject);
    edited.data.scaling.N = 1e9;
    const v = bind(edited).values;
    render(<See533 step={2} values={v} animate={false} />);
    expect(subOf("Parameters N")).toBe("N = 1,000,000,000");
    expect(subOf("Training tokens D")).toBe("D = 20,000,000,000");
    expect(subOf("Training operations C")).toBe("C = 1.2 × 10²⁰");
  });
});

pointerAnnounceSuite(() => render(<Intuition533 values={values} />));
emptyDraftSuite(() => render(<Intuition533 values={values} />));

describe("pointer drag on the parameter slider", () => {
  it("the live region waits for the release, then speaks the final budget", () => {
    render(<Intuition533 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(paramSlider());
    fireEvent.change(paramSlider(), { target: { value: String(Math.log10(70)) } });
    expect(paramBox()).toHaveValue(70);
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(paramSlider());
    expect(liveText()).toContain("Parameters 70 billion, tokens 1,400,000,000,000");
  });
});
