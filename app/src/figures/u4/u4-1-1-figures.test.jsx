// 4.1.1 figures through their real components: Intuition (slider, number box, live summary) and See (five-stage Flow in SeeIt).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { fmt } from "../../../../js/ui/format.js";
import { subject } from "../../../../js/units/u4/text/u4-1-1.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-1-1.js";
import Intuition411 from "./u4-1-1-intuition.jsx";
import See411 from "./u4-1-1-see.jsx";
import { badNames, BLANK_TEXT, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Steps in the chain" });
const number = () => screen.getByRole("spinbutton", { name: "Steps as a number" });
const printed = () => [...document.querySelectorAll(".u411-val")].map((el) => el.textContent);
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const LIVE_AT_50 = "After 50 steps. Factor 0.9 leaves 0.0052 of the signal. Factor 1.1 gives 117.3909 times the signal.";

describe("Intuition figure: labelled controls, range, clamps", () => {
  it("the slider and the number box each have their own accessible name, and the group is named", () => {
    render(<Intuition411 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(number()).toHaveAttribute("type", "number");
    expect(screen.getByRole("group", { name: "Signal left after a number of steps" })).toBeInTheDocument();
  });

  it("the range runs from 1 to 60 in whole steps and starts at 50 in both controls", () => {
    render(<Intuition411 values={values} />);
    expect(slider()).toHaveAttribute("min", "1");
    expect(slider()).toHaveAttribute("max", "60");
    expect(slider()).toHaveAttribute("step", "1");
    expect(slider()).toHaveValue("50");
    expect(number()).toHaveValue(50);
  });

  it("initial printed values are the 50-step results: 0.0052 for the fading factor, 117.3909 for the growing one", () => {
    render(<Intuition411 values={values} />);
    expect(printed()).toEqual(["0.0052", "117.3909"]);
    expect(screen.getByText("fades")).toBeInTheDocument();
    expect(screen.getByText("grows")).toBeInTheDocument();
  });

  it("moving the slider to 10 prints 0.3487 and 2.5937", () => {
    render(<Intuition411 values={values} />);
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(number()).toHaveValue(10);
    expect(printed()).toEqual(["0.3487", "2.5937"]);
  });

  it("a value below the range clamps to 1 step: 0.9000 and 1.1000", () => {
    render(<Intuition411 values={values} />);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(number()).toHaveValue(1);
    expect(printed()).toEqual(["0.9000", "1.1000"]);
  });

  it("Shift with an arrow key moves by 10 and clamps at 1 and 60; a plain arrow does not move the count", async () => {
    const user = userEvent.setup();
    render(<Intuition411 values={values} />);
    fireEvent.change(slider(), { target: { value: "20" } });
    slider().focus();

    await user.keyboard("{ArrowRight}");
    expect(slider()).toHaveValue("20");

    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("30");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("20");

    fireEvent.change(slider(), { target: { value: "55" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("60");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("60");

    fireEvent.change(slider(), { target: { value: "5" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("1");
  });

  it("an out-of-range entry (999) shows an alert, keeps the last good value, and blur restores the box", () => {
    render(<Intuition411 values={values} />);
    fireEvent.change(number(), { target: { value: "999" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 60. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 1 to 60/);
    expect(slider()).toHaveValue("50");
    expect(printed()).toEqual(["0.0052", "117.3909"]);

    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(50);
  });

  it("a fraction is an invalid entry; an emptied box is mid-edit: no alert, last good value kept, blur restores the box", () => {
    render(<Intuition411 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 60");
    fireEvent.change(number(), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid", "true");
    expect(slider()).toHaveValue("50");
    expect(printed()).toEqual(["0.0052", "117.3909"]);
    fireEvent.blur(number());
    expect(number()).toHaveValue(50);
  });

  it("a valid typed number updates the figure at once and clears any alert", () => {
    render(<Intuition411 values={values} />);
    fireEvent.change(number(), { target: { value: "999" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(number(), { target: { value: "10" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("10");
    expect(printed()).toEqual(["0.3487", "2.5937"]);
  });
});

describe("Intuition figure: live region and drawing", () => {
  it("the polite live summary speaks the step count and both factors' results", () => {
    render(<Intuition411 values={values} />);
    expect(liveText()).toBe(LIVE_AT_50);
    fireEvent.change(slider(), { target: { value: "10" } });
    expect(liveText()).toBe("After 10 steps. Factor 0.9 leaves 0.3487 of the signal. Factor 1.1 gives 2.5937 times the signal.");
  });

  it("the live summary says 1 step, not 1 steps, and plural everywhere else", () => {
    render(<Intuition411 values={values} />);
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(liveText()).toBe("After 1 step. Factor 0.9 leaves 0.9000 of the signal. Factor 1.1 gives 1.1000 times the signal.");
    expect(liveText()).not.toMatch(/\b1 steps\b/);
    fireEvent.change(slider(), { target: { value: "2" } });
    expect(liveText()).toMatch(/^After 2 steps\./);
  });

  it("during a pointer drag the live summary waits for release; the printed values follow the drag", () => {
    render(<Intuition411 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "32" } });
    expect(printed()[0]).toBe(fmt(0.9 ** 32));
    expect(liveText()).toBe(LIVE_AT_50);
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("After 32 steps.");
  });

  it("the bar drawings are hidden from assistive tech; the numbers and the log-scale labels carry the meaning", () => {
    const { container } = render(<Intuition411 values={values} />);
    const bars = container.querySelectorAll("svg.u411-svg");
    expect(bars).toHaveLength(2);
    for (const svg of bars) expect(svg).toHaveAttribute("aria-hidden", "true");
    const scale = container.querySelector(".u411-scale");
    expect(scale).toHaveAttribute("aria-hidden", "true");
    expect(scale.textContent).toContain("0.001");
    expect(scale.textContent).toContain("1 = start");
    expect(scale.textContent).toContain("1000");
  });
});

describe("See figure: five-stage Flow", () => {
  const LABELS = ["Start", "After 1 step", "After 2 steps", "After 10 steps", "After 50 steps"];
  const PACKETS = ["+ 1 step", "+ 1 step", "+ 8 steps", "+ 40 steps"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const boxes = () => [...document.querySelectorAll(".flow-box")];
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => boxes().map((b) => b.querySelector(".flow-sub")?.textContent);

  it("draws the five stages left to right, with the four packet labels from the step counts", () => {
    render(<See411 step={0} values={values} animate={false} />);
    expect(labels()).toEqual(LABELS);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    // xyflow places each node with a translate(x, y) transform; left to right means strictly increasing x, all >= 0.
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(5);
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
  });

  it("step 0 lights only the Start box; step 1 lights the first arrow with its packet and the After 1 step box", () => {
    const { rerender } = render(<See411 step={0} values={values} animate={false} />);
    expect(current()).toEqual(["Start"]);
    expect(packets().filter((el) => el.hasAttribute("data-active"))).toHaveLength(0);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);

    rerender(<See411 step={1} values={values} animate={false} />);
    expect(current()).toEqual(["After 1 step"]);
    expect(packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent)).toEqual(["+ 1 step"]);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
  });

  it("each step lights its own box and the arrow into it, and no other (the 10-step and 50-step packets are the long jumps)", () => {
    const { rerender } = render(<See411 step={0} values={values} animate={false} />);
    const lit = () => packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
    const expected = [
      [["Start"], []],
      [["After 1 step"], ["+ 1 step"]],
      [["After 2 steps"], ["+ 1 step"]],
      [["After 10 steps"], ["+ 8 steps"]],
      [["After 50 steps"], ["+ 40 steps"]],
    ];
    expected.forEach(([box, packet], step) => {
      rerender(<See411 step={step} values={values} animate={false} />);
      expect(current(), `box at step ${step}`).toEqual(box);
      expect(lit(), `packet at step ${step}`).toEqual(packet);
    });
  });

  it("a box shows its operation until its step is reached, then its live result", () => {
    const { rerender } = render(<See411 step={0} values={values} animate={false} />);
    // Start is always at its step, so it always shows its result; the operation text is never shown for it.
    expect(subs()).toEqual(["signal 1.0000", "× 0.9 each step", "× 0.9 each step", "× 0.9 each step", "× 0.9 each step"]);
    rerender(<See411 step={2} values={values} animate={false} />);
    expect(subs()).toEqual(["signal 1.0000", "signal 0.9000", "signal 0.8100", "× 0.9 each step", "× 0.9 each step"]);
    rerender(<See411 step={4} values={values} animate={false} />);
    expect(subs()).toEqual(["signal 1.0000", "signal 0.9000", "signal 0.8100", "signal 0.3487", "signal 0.0052"]);
  });

  it("opening a box shows a dialog with the live powers; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See411 step={4} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /^After 50 steps/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "After 50 steps" });
    expect(dialog.textContent).toContain(" = 0.0052");
    expect(dialog.textContent).toContain(" = 117.3909");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the 10-step dialog shows 0.9 to the 10th = 0.3487 and 1.1 to the 10th = 2.5937", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See411 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /^After 10 steps/ }));
    const dialog = screen.getByRole("dialog", { name: "After 10 steps" });
    expect(dialog.textContent).toContain(" = 0.3487");
    expect(dialog.textContent).toContain(" = 2.5937");
  });

  it("SeeIt walks the five captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See411} values={values} label="Signal through a recurrent chain, step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current()).toEqual([LABELS[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions).toEqual([
      "Start with a signal of 1 at the first token.",
      "One step multiplies it by 0.9, so 0.9000 is left.",
      "A second step gives 0.9 times 0.9, which is 0.8100.",
      "After 10 steps the fading signal is 0.3487; with 1.1 it would be 2.5937.",
      "After 50 steps only 0.0052 is left; with 1.1 it has exploded to 117.3909.",
    ]);
  });

  it("Back is aria-disabled on the first caption and Next on the last; the arrow keys step from a control", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See411} values={values} label="Signal through a recurrent chain, step by step" />);
    const figure = screen.getByRole("figure", { name: /step by step/ });
    const back = within(figure).getByRole("button", { name: "Back" });
    const next = within(figure).getByRole("button", { name: "Next" });
    expect(back).toHaveAttribute("aria-disabled", "true");
    expect(next).not.toHaveAttribute("aria-disabled");

    next.focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByText("Step 2 of 5")).toBeInTheDocument();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 1 of 5")).toBeInTheDocument();

    for (let i = 0; i < 4; i += 1) await user.click(next);
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(back).not.toHaveAttribute("aria-disabled");
  });
});

// R49 polish: hint, ticks, the 30rem tick rule, MIN_BAR bar geometry, and the See Start box.
const TICK_LABELS = ["0.001", "0.01", "0.1", "1 = start", "10", "100", "1000"];
const TICK_AT = [0, 100 / 6, 200 / 6, 50, 400 / 6, 500 / 6, 100]; // (power + 3) * 100 / 6
const SRC = (rel) => readFileSync(join(process.cwd(), rel), "utf8");
// Bar geometry, independent of the component: track units, centre (start value 1) at 50, 16.67 per decade.
const at = (v) => 50 + (100 * Math.log10(v)) / 6;

describe("Intuition figure: hint, ticks and minimum bar (R49)", () => {
  it("the hint text is the polished sentence", () => {
    const { container } = render(<Intuition411 values={values} />);
    expect(container.querySelector(".u411-hint").textContent).toBe(
      "Drag the slider or type a number of steps. Shift with an arrow key moves by 10. Left of the mark means less than the start, right means more. Each tick is ten times the last.",
    );
  });

  it("the scale has seven ticks, one per power of ten from 0.001 to 1000, at the stated positions, and is hidden from assistive tech", () => {
    const { container } = render(<Intuition411 values={values} />);
    const ticks = [...container.querySelectorAll(".u411-scale .u411-tick")];
    expect(ticks.map((t) => t.textContent)).toEqual(TICK_LABELS);
    ticks.forEach((t, i) => expect(parseFloat(t.style.left)).toBeCloseTo(TICK_AT[i], 3));
    expect(ticks[3]).toHaveClass("u411-tick-mid");
    expect(container.querySelector(".u411-scale")).toHaveAttribute("aria-hidden", "true");
  });

  it("below 30rem the CSS hides the 0.01 and 100 ticks (positions 2 and 6), and nothing else", () => {
    const css = SRC("app/src/figures/u4/u4-1-1-intuition.css");
    const media = css.slice(css.indexOf("@media (max-width: 30rem)"));
    expect(media).toMatch(/\.u411-tick:nth-child\(2\), \.u411-tick:nth-child\(6\) \{ display: none; \}/);
    expect(TICK_LABELS[1]).toBe("0.01");
    expect(TICK_LABELS[5]).toBe("100");
  });

  it("at 1, 2 and 3 steps both bars are drawn at MIN_BAR width (3): fading left of the centre mark, growing right of it", () => {
    const { container } = render(<Intuition411 values={values} />);
    const fills = () => [...container.querySelectorAll(".u411-fill")].map((r) => ({ x: Number(r.getAttribute("x")), w: Number(r.getAttribute("width")) }));
    for (const s of [1, 2, 3]) {
      fireEvent.change(number(), { target: { value: String(s) } });
      const [fade, grow] = fills();
      expect(fade.w, `fade at ${s}`).toBeCloseTo(3, 9);
      expect(grow.w, `grow at ${s}`).toBeCloseTo(3, 9);
      expect(fade.x + fade.w, `fade meets the mark at ${s}`).toBeCloseTo(50, 9);
      expect(grow.x, `grow starts at the mark at ${s}`).toBeCloseTo(50, 9);
    }
  });

  it("at 50 steps the fading bar is longer than the minimum and still ends at the mark; the growing bar starts at it", () => {
    const { container } = render(<Intuition411 values={values} />);
    const [fade, grow] = [...container.querySelectorAll(".u411-fill")].map((r) => ({ x: Number(r.getAttribute("x")), w: Number(r.getAttribute("width")) }));
    expect(fade.w).toBeCloseTo(50 - at(0.9 ** 50), 6);
    expect(fade.w).toBeGreaterThan(3);
    expect(fade.x + fade.w).toBeCloseTo(50, 9);
    expect(grow.w).toBeCloseTo(at(1.1 ** 50) - 50, 6);
    expect(grow.x).toBeCloseTo(50, 9);
  });

  it("no drawn bar is ever narrower than MIN_BAR, at the sampled chain lengths; printed numbers stay exact", () => {
    const { container } = render(<Intuition411 values={values} />);
    for (const s of [1, 2, 3, 4, 10, 50, 60]) {
      fireEvent.change(number(), { target: { value: String(s) } });
      for (const r of container.querySelectorAll(".u411-fill")) expect(Number(r.getAttribute("width")), `width at ${s}`).toBeGreaterThanOrEqual(3 - 1e-9);
      expect([...container.querySelectorAll(".u411-val")].map((el) => el.textContent)).toEqual([fmt(0.9 ** s), fmt(1.1 ** s)]);
    }
  });
});

describe("See figure: Start box after the dead op was removed (R49)", () => {
  it("the Start box reads signal 1.0000 at every step and never shows an operation", () => {
    const { rerender } = render(<See411 step={0} values={values} animate={false} />);
    for (let s = 0; s <= 4; s += 1) {
      rerender(<See411 step={s} values={values} animate={false} />);
      expect(document.querySelectorAll(".flow-box")[0].querySelector(".flow-sub").textContent, `step ${s}`).toBe("signal 1.0000");
    }
  });

  it("the See source carries no operation text for the Start stage", () => {
    expect(SRC("app/src/figures/u4/u4-1-1-see.jsx")).not.toMatch(/op: "signal 1"/);
  });
});

describe("pointer drag across controls", () => {
  it("keyboard focus on the number box, then a real press and drag on the slider: the live region stays silent until pointerup", async () => {
    const user = userEvent.setup();
    render(<Intuition411 values={values} />);
    const before = liveText();
    number().focus();
    await user.pointer({ keys: "[MouseLeft>]", target: slider() }); // pointerdown, number blur, slider focus
    expect(slider()).toHaveFocus();
    const far = slider().value === slider().max ? slider().min : slider().max;
    fireEvent.change(slider(), { target: { value: far } });
    expect(liveText()).toBe(before);
    await user.pointer({ keys: "[/MouseLeft]" });
    expect(liveText()).not.toBe(before);
  });

  it("a drag released or cancelled outside the slider still speaks (window pointer events)", () => {
    for (const end of ["pointerUp", "pointerCancel"]) {
      const { unmount } = render(<Intuition411 values={values} />);
      const before = liveText();
      fireEvent.pointerDown(slider());
      const far = slider().value === slider().max ? slider().min : slider().max;
      fireEvent.change(slider(), { target: { value: far } });
      expect(liveText(), end).toBe(before);
      fireEvent[end](document.body);
      expect(liveText(), end).not.toBe(before);
      unmount();
    }
  });

  it("a key press during a drag ends the drag: the next change speaks at once", () => {
    render(<Intuition411 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider());
    const start = slider().value;
    const far = start === slider().max ? slider().min : slider().max;
    fireEvent.change(slider(), { target: { value: far } });
    expect(liveText()).toBe(before);
    fireEvent.keyDown(slider(), { key: "Shift" });
    const next = [slider().min, slider().max, String(Math.round((Number(slider().min) + Number(slider().max)) / 2))].find((v) => v !== start && v !== far);
    fireEvent.change(slider(), { target: { value: next } });
    expect(liveText()).not.toBe(before);
  });
});

// Text of a cell without its mark tags ("reading", "most", "blocked", "Marked"); a real number, or an empty corner.
const cellText = (td) =>
  [...td.childNodes]
    .filter((n) => !(n.nodeType === 1 && (/-mark$|^sr-only$/.test(n.className) || n.classList.contains("sr-only"))))
    .map((n) => n.textContent)
    .join("")
    .replace(/^Marked /, "")
    .trim();
const CELL = /^(−∞|-?\d+(\.\d+)?|\[-?\d+(\.\d+)?(, -?\d+(\.\d+)?)*\])?$/; // number, a blocked key's minus infinity, a row printed as a list, or an empty corner

describe("printed numbers and names", () => {
  it("Intuition: every printed number is real at the start and after each control change", () => {
    const { container } = render(<Intuition411 values={values} />);
    const check = (where) => {
      expect(numberProblems(container, { numeric: ".u411-val" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["1", "2", "30", "60"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["7", "60", "1"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See411 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      expect(plainText(container), `step ${s}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `step ${s}`).toEqual([]);
      for (const td of container.querySelectorAll("td")) expect(cellText(td), `step ${s}`).toMatch(CELL);
      if (s === last) {
        for (const box of container.querySelectorAll(".flow-box")) {
          await user.click(box);
          const dialog = screen.getByRole("dialog");
          expect(plainText(dialog), `dialog ${box.textContent}`).not.toMatch(BLANK_TEXT);
          expect(dialog.textContent, `dialog ${box.textContent}`).not.toMatch(/NaN|undefined|\{\{/);
          await user.keyboard("{Escape}");
        }
      }
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition411 values={values} />));
emptyDraftSuite(() => render(<Intuition411 values={values} />));

describe("path part: recurrent layer against self-attention layer", () => {
  const radio = (n) => screen.getByRole("radio", { name: String(n) });
  const bars = () => [...document.querySelectorAll(".u411p-bar .u411p-n")].map((el) => el.textContent);
  const pairs = () => document.querySelector(".u411p-pairs strong").textContent;
  const live = () => document.querySelectorAll('[aria-live="polite"][aria-atomic="true"]')[1].textContent;

  it("is a named group with radios 4, 8, 16 and 32, and 4 tokens chosen at the start", () => {
    render(<Intuition411 values={values} />);
    expect(screen.getByRole("group", { name: "Recurrent layer against self-attention layer" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio").map((r) => r.closest("label").textContent)).toEqual(["4", "8", "16", "32"]);
    expect(radio(4)).toBeChecked();
  });

  it.each([
    [4, ["4", "1", "3", "1"], "16"],
    [8, ["8", "1", "7", "1"], "64"],
    [16, ["16", "1", "15", "1"], "256"],
    [32, ["32", "1", "31", "1"], "1024"],
  ])("with %i tokens the bars print steps and path (n and 1, n-1 and 1) and %s pairs", async (n, want, scores) => {
    const user = userEvent.setup();
    render(<Intuition411 values={values} />);
    await user.click(radio(n));
    expect(bars()).toEqual(want);
    expect(pairs()).toBe(scores);
    expect(live()).toBe(`${n} tokens. A recurrent layer takes ${n} steps in a row and a longest path of ${n - 1}. Self-attention takes 1 step and a path of 1, and scores ${scores} pairs.`);
  });

  it("the four-token start agrees with the theory example of 16 pairs (n = 4)", () => {
    render(<Intuition411 values={values} />);
    expect(pairs()).toBe(String(values.pairs4));
  });

  it("prints only real numbers and plain names", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition411 values={values} />);
    for (const n of [4, 8, 16, 32]) {
      await user.click(radio(n));
      expect(numberProblems(container, { numeric: ".u411p-n" }), `n=${n}`).toEqual([]);
      expect(plainText(container), `n=${n}`).not.toMatch(BLANK_TEXT);
      expect(badNames(container), `n=${n}`).toEqual([]);
    }
  });
});
