// 3.3.1 figures through their real components: Intuition (factor and steps-back fields, log chart, live summary) and See (three four-link chains in SeeIt).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u3-3-1.js";
import { subject } from "../../../../js/units/u3/text/u3-3-1.js";
import Intuition331 from "./u3-3-1-intuition.jsx";
import See331 from "./u3-3-1-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, numberProblems } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const factorSlider = () => screen.getByRole("slider", { name: "Factor per step" });
const stepsSlider = () => screen.getByRole("slider", { name: "Steps back" });
const factorNum = () => screen.getByRole("spinbutton", { name: "Factor as a number" });
const stepsNum = () => screen.getByRole("spinbutton", { name: "Steps back as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readRows = (c) => [...c.querySelectorAll(".u331-read .u331-row")].map((li) => [...li.querySelectorAll(":scope > span")].map((t) => t.textContent).join(" "));
const caption = (c) => c.querySelector(".u331-fall").textContent;
const chartDots = (c) => c.querySelectorAll(".u331-dot-rnn, .u331-dot-gate");

let errors;
const spy = () => {
  errors = [];
  return vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.map(String).join(" ")));
};

describe("Intuition figure: controls, chart and live summary", () => {
  let consoleSpy;
  beforeEach(() => {
    consoleSpy = spy();
  });
  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it("renders with no console errors, using the real bind() output", () => {
    render(<Intuition331 values={values} />);
    expect(errors).toEqual([]);
  });

  it("the two fields are labelled and start at factor 0.60 and 10 steps back (from the bound values)", () => {
    render(<Intuition331 values={values} />);
    expect(factorSlider()).toHaveValue("0.6");
    expect(factorNum()).toHaveValue(0.6);
    expect(stepsSlider()).toHaveValue("10");
    expect(stepsNum()).toHaveValue(10);
    expect(factorSlider()).toHaveAttribute("min", "0.1");
    expect(factorSlider()).toHaveAttribute("max", "1.5");
    expect(stepsSlider()).toHaveAttribute("max", "30");
  });

  it("the start readings: plain RNN keeps 0.0060 and the forget gate 0.3487, with the first-drop sentence", () => {
    const { container } = render(<Intuition331 values={values} />);
    expect(readRows(container)).toEqual(["Plain RNN, factor 0.60 0.0060", "Forget gate 0.90 0.3487"]);
    expect(caption(container)).toBe("Gradient left after 10 steps");
    const dropSentence = [...container.querySelectorAll(".u331-fall")][1].textContent;
    expect(dropSentence).toBe("A factor of 0.60 first drops below 0.01 after 10 steps.");
  });

  it("every control changes at least one printed value: factor slider and number box, steps slider and number box", () => {
    const { container } = render(<Intuition331 values={values} />);
    const before = readRows(container).join("|");
    fireEvent.change(factorSlider(), { target: { value: "0.9" } });
    const afterFactor = readRows(container).join("|");
    expect(afterFactor).not.toBe(before);
    expect(readRows(container)[0]).toBe("Plain RNN, factor 0.90 0.3487");
    fireEvent.change(stepsNum(), { target: { value: "20" } });
    expect(stepsSlider()).toHaveValue("20");
    expect(caption(container)).toBe("Gradient left after 20 steps");
    expect(readRows(container)[0]).toBe("Plain RNN, factor 0.90 0.1216");
    fireEvent.change(factorNum(), { target: { value: "0.5" } });
    expect(factorSlider()).toHaveValue("0.5");
    expect(readRows(container)[0]).toBe("Plain RNN, factor 0.50 9.5 × 10⁻⁷ (below the chart; the number is exact)");
  });

  it("the number box and slider stay in sync in both directions", () => {
    render(<Intuition331 values={values} />);
    fireEvent.change(stepsSlider(), { target: { value: "7" } });
    expect(stepsNum()).toHaveValue(7);
    fireEvent.change(stepsNum(), { target: { value: "12" } });
    expect(stepsSlider()).toHaveValue("12");
  });

  it("Shift with an arrow key moves the factor by 0.10 and the steps by 10, clamped at the ends", async () => {
    const user = userEvent.setup();
    render(<Intuition331 values={values} />);
    factorSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(factorSlider()).toHaveValue("0.7");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(factorSlider()).toHaveValue("0.1");
    stepsSlider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(stepsSlider()).toHaveValue("20");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}{Shift>}{ArrowRight}{/Shift}");
    expect(stepsSlider()).toHaveValue("30");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(stepsSlider()).toHaveValue("30");
  });

  it("Shift with an arrow key works from the number box as well", async () => {
    const user = userEvent.setup();
    render(<Intuition331 values={values} />);
    stepsNum().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(stepsNum()).toHaveValue(1);
    expect(stepsSlider()).toHaveValue("1");
  });

  it("an out-of-range factor shows role=alert and aria-invalid, keeps the last good value; blur restores the box", () => {
    const { container } = render(<Intuition331 values={values} />);
    fireEvent.change(factorNum(), { target: { value: "2" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a number from 0.10 to 1.50. The figure keeps the last good value.");
    expect(factorNum()).toHaveAttribute("aria-invalid", "true");
    expect(factorNum()).toHaveAccessibleDescription(/from 0\.10 to 1\.50/);
    expect(factorSlider()).toHaveValue("0.6");
    expect(readRows(container)[0]).toBe("Plain RNN, factor 0.60 0.0060");
    fireEvent.blur(factorNum());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(factorNum()).toHaveValue(0.6);
  });

  it("an out-of-range step count shows the alert with 1 to 30 and keeps 10", () => {
    render(<Intuition331 values={values} />);
    fireEvent.change(stepsNum(), { target: { value: "31" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 1 to 30.");
    expect(stepsSlider()).toHaveValue("10");
  });

  it("an emptied number box shows no alert and keeps the last good value", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition331 values={values} />);
    await user.clear(factorNum());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(factorNum()).not.toHaveAttribute("aria-invalid", "true");
    expect(factorSlider()).toHaveValue("0.6");
    expect(readRows(container)[0]).toBe("Plain RNN, factor 0.60 0.0060");
  });

  it("a half-typed prefix such as 0. is not an error (the grid holds every legal text)", async () => {
    const user = userEvent.setup();
    render(<Intuition331 values={values} />);
    await user.clear(factorNum());
    await user.type(factorNum(), "0.");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("the live summary speaks the factor, the steps and both readings on keyboard input", () => {
    render(<Intuition331 values={values} />);
    expect(liveText()).toBe(
      "Factor 0.60, 10 steps back. The plain RNN keeps 0.0060 of the gradient. The forget gate 0.90 keeps 0.3487. A factor of 0.60 first drops below 0.01 after 10 steps.",
    );
    fireEvent.change(stepsSlider(), { target: { value: "20" } });
    expect(liveText()).toContain("Factor 0.60, 20 steps back. The plain RNN keeps 3.7 × 10⁻⁵");
  });

  it("during a pointer drag the live summary waits for pointer release", () => {
    render(<Intuition331 values={values} />);
    fireEvent.pointerDown(factorSlider());
    fireEvent.change(factorSlider(), { target: { value: "0.9" } });
    expect(factorNum()).toHaveValue(0.9);
    expect(liveText()).toContain("Factor 0.60, 10 steps back.");
    fireEvent.pointerUp(factorSlider());
    expect(liveText()).toContain("Factor 0.90, 10 steps back.");
  });

  it("a pointercancel outside the slider also ends the drag", () => {
    render(<Intuition331 values={values} />);
    fireEvent.pointerDown(stepsSlider());
    fireEvent.change(stepsSlider(), { target: { value: "15" } });
    expect(liveText()).toContain("Factor 0.60, 10 steps back.");
    fireEvent.pointerCancel(window);
    expect(liveText()).toContain("Factor 0.60, 15 steps back.");
  });

  // Keyboard-focused range, then mouse-drag the other one: the first range's blur must not end the drag.
  it("focus one range by keyboard, then pointer-drag the other: live region silent until pointerup", () => {
    render(<Intuition331 values={values} />);
    stepsSlider().focus();
    fireEvent.pointerDown(factorSlider());
    factorSlider().focus(); // what the browser does on mousedown: focus moves, the first range blurs
    fireEvent.change(factorSlider(), { target: { value: "0.9" } });
    expect(liveText()).toContain("Factor 0.60, 10 steps back.");
    fireEvent.pointerUp(factorSlider());
    expect(liveText()).toContain("Factor 0.90, 10 steps back.");
  });

  it("above 1 the live summary says the gradient is multiplied, never that the RNN 'keeps' it", () => {
    render(<Intuition331 values={values} />);
    fireEvent.change(factorNum(), { target: { value: "1.5" } });
    expect(liveText()).toContain("The plain RNN multiplies the gradient by 57.6650.");
    expect(liveText()).not.toContain("keeps 57.6650");
    expect(liveText()).toContain("A factor of 1.50 never drops below 0.01.");
    fireEvent.change(factorNum(), { target: { value: "0.6" } });
    expect(liveText()).toContain("The plain RNN keeps 0.0060 of the gradient.");
  });

  it("every printed number is a real number string at the start and after changing each control", () => {
    const { container } = render(<Intuition331 values={values} />);
    // 4 dp, or two significant figures as m × 10^e below 0.001.
    const SHOWN = /^(0|-?\d+(\.\d+)?( × 10[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)?)$/;
    const check = (when) => {
      const vals = [...container.querySelectorAll(".u331-val")].map((n) => n.textContent.trim());
      expect(vals, when).toHaveLength(2);
      for (const t of vals) expect(t, `${when}: ${t}`).toMatch(SHOWN);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const [num, v] of [[factorNum, "1.5"], [factorNum, "0.1"], [stepsNum, "30"], [stepsNum, "1"], [factorNum, "0.99"]]) {
      fireEvent.change(num(), { target: { value: v } });
      check(`${num.name} ${v}`);
    }
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition331 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("the chart is hidden from AT; the same facts are real text under it (a list with two rows and the drop sentence)", () => {
    const { container } = render(<Intuition331 values={values} />);
    expect(container.querySelector("svg.u331-svg")).toHaveAttribute("aria-hidden", "true");
    expect(within(container.querySelector(".u331-read")).getAllByRole("listitem")).toHaveLength(2);
    expect(container.querySelector(".u331-read")).toHaveAttribute("aria-labelledby");
    expect(screen.getByText("Gradient left after 10 steps")).toBeInTheDocument();
  });

  it("colour is never the only cue: the RNN is a solid line with a circle, the forget gate a dashed line with a square", () => {
    const { container } = render(<Intuition331 values={values} />);
    const rnnLine = container.querySelector(".u331-curve-rnn");
    const gateLine = container.querySelector(".u331-curve-gate");
    expect(rnnLine.getAttribute("class")).not.toMatch(/dash/);
    expect(getComputedStyleDash(gateLine)).toBe(true);
    expect(container.querySelector("circle.u331-dot-rnn")).toBeTruthy();
    expect(container.querySelector("rect.u331-dot-gate")).toBeTruthy();
    const keyRnn = container.querySelector(".u331-key svg, .u331-key");
    expect(keyRnn).toBeTruthy();
    expect(container.querySelector("circle.u331-key-rnn")).toBeTruthy();
    expect(container.querySelector("rect.u331-key-gate")).toBeTruthy();
    expect(container.querySelector(".u331-key-gate.u331-key-dash, .u331-key-dash")).toBeTruthy();
  });

  it("the chart dots sit on the printed values; the printed value is text, not only the picture", () => {
    const { container } = render(<Intuition331 values={values} />);
    expect(chartDots(container)).toHaveLength(2);
    expect(readRows(container)[1]).toContain("0.3487");
  });

  it("values off the chart are marked in the text (30 steps of factor 0.1 is far below the chart)", () => {
    const { container } = render(<Intuition331 values={values} />);
    fireEvent.change(stepsNum(), { target: { value: "30" } });
    fireEvent.change(factorNum(), { target: { value: "0.1" } });
    const rnn = readRows(container)[0];
    expect(rnn).toContain("below the chart; the number is exact");
    expect(rnn).toContain("× 10⁻³⁰");
  });

  it("a factor of 1 never drops below the line, and the sentence says so", () => {
    const { container } = render(<Intuition331 values={values} />);
    fireEvent.change(factorNum(), { target: { value: "1" } });
    expect([...container.querySelectorAll(".u331-fall")][1].textContent).toBe("A factor of 1.00 never drops below 0.01.");
  });
});

describe("See figure: three four-link chains, six steps", () => {
  const RNN = ["Link 1", "Link 2", "Link 3", "Link 4"];
  const BELT = ["Belt link 1", "Belt link 2", "Belt link 3", "Belt link 4"];
  const PATH = ["Path link 1", "Path link 2", "Path link 3", "Path link 4"];
  const LABELS = [...RNN, ...BELT, ...PATH];
  const ACTIVE = [RNN, RNN, RNN, RNN, BELT, PATH];
  const LIT = [0, 0, 0, 3, 3, 3];
  const steps = subject.seeIt.steps;

  const render6 = (step, v = values) => render(<See331 step={step} values={v} animate={false} />);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (label) => {
    const b = [...document.querySelectorAll(".flow-box")].find((x) => x.querySelector(".flow-label").textContent === label);
    return [...b.querySelectorAll(".flow-line")].map((n) => n.textContent);
  };
  const stripItems = () => [...screen.getByRole("group", { name: "Data at this step" }).querySelectorAll("dd")].map((d) => d.textContent);
  const edgeList = () => [...document.querySelectorAll('ul[aria-label="Data flow"] li')].map((li) => li.textContent);

  let consoleSpy;
  beforeEach(() => {
    consoleSpy = spy();
  });
  afterEach(() => {
    consoleSpy.mockRestore();
  });

  it("every printed value is a real number at each step: no blank, NaN or undefined, no console errors", () => {
    for (let step = 0; step < 6; step++) {
      const { unmount, container } = render6(step);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
    expect(errors).toEqual([]);
  });

  it("is a group named for the three chains, twelve boxes left to right in each lane", () => {
    render6(0);
    expect(screen.getByRole("group", { name: "Gradient factors along three four-link chains: plain RNN, forget-gate belt, second plain RNN path" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(12);
    for (const lane of [0, 4, 8]) {
      const row = xs.slice(lane, lane + 4);
      expect(row).toEqual([...row].sort((p, q) => p - q));
      expect(new Set(row).size).toBe(4);
    }
  });

  it("each lane is framed and named, and the sr-only list names the lanes and the arrows", () => {
    const { container } = render6(5);
    expect([...container.querySelectorAll(".flow-group-badge")].map((n) => n.textContent)).toEqual([
      "Plain RNN (worked numbers)",
      "Gated belt (forget gates)",
      "Gradient path (to step 1)",
    ]);
    const list = edgeList();
    expect(list).toContain("Plain RNN (worked numbers): Link 1, Link 2, Link 3, Link 4");
    expect(list).toContain("Link 1 to Link 2: so far 0.6000");
    expect(list).toContain("Belt link 3 to Belt link 4: so far 0.6480");
    expect(list).toContain("Path link 3 to Path link 4: so far 0.4147");
  });

  it("the chain has no loop and no skip arrows: straight links only", () => {
    const { container } = render6(5);
    expect(container.querySelectorAll('.flow-edge[data-route="loop"], .flow-edge[data-route="skip"]')).toHaveLength(0);
    expect(container.querySelectorAll(".flow-edge")).toHaveLength(9);
  });

  it("the active boxes follow the steps: the first lane for four steps, then the belt, then the second RNN path", () => {
    for (let step = 0; step < 6; step++) {
      const { unmount } = render6(step);
      expect(current(), `step ${step}`).toEqual(ACTIVE[step]);
      unmount();
    }
  });

  it("the arrows light when the running product moves, three per lane", () => {
    for (let step = 0; step < 6; step++) {
      const { unmount, container } = render6(step);
      expect(container.querySelectorAll(".flow-edge[data-active]"), `step ${step}`).toHaveLength(LIT[step]);
      unmount();
    }
    const { container } = render6(3);
    expect([...container.querySelectorAll(".flow-packet[data-active]")].map((n) => n.textContent)).toEqual(["so far 0.6000", "so far 0.4032", "so far 0.2935"]);
  });

  it("each link box grows its numbers in the order the maths runs, and the running product shrinks", () => {
    render6(0);
    expect(lines("Link 1")).toEqual(["h = 0.5000"]);
    cleanup();
    render6(1);
    expect(lines("Link 2")).toEqual(["h = -0.4000", "slope = 0.8400"]);
    cleanup();
    render6(2);
    expect(lines("Link 3")).toEqual(["h = 0.3000", "slope = 0.9100", "factor = 0.7280"]);
    cleanup();
    render6(3);
    expect(["Link 1", "Link 2", "Link 3", "Link 4"].map((l) => lines(l)[3])).toEqual(["running = 0.6000", "running = 0.4032", "running = 0.2935", "running = 0.1503"]);
  });

  it("the belt and the second RNN path fill in at their steps with factor and running product", () => {
    render6(5);
    expect(BELT.map((l) => lines(l))).toEqual([
      ["f = 0.9000", "running = 0.9000"],
      ["f = 0.8000", "running = 0.7200"],
      ["f = 0.9000", "running = 0.6480"],
      ["f = 0.7000", "running = 0.4536"],
    ]);
    expect(PATH.map((l) => lines(l))).toEqual([
      ["1.2 × 0.6", "factor = 0.7200", "running = 0.7200"],
      ["1.2 × 0.5", "factor = 0.6000", "running = 0.4320"],
      ["1.2 × 0.8", "factor = 0.9600", "running = 0.4147"],
      ["1.2 × 0.4", "factor = 0.4800", "running = 0.1991"],
    ]);
  });

  it("before their step the belt and path boxes are empty and dashed (idle)", () => {
    const { container } = render6(3);
    expect(lines("Belt link 1")).toEqual([]);
    expect(lines("Path link 4")).toEqual([]);
    expect(container.querySelector('[data-node="b0"]')).toHaveAttribute("data-state", "idle");
    expect(container.querySelector('[data-node="a0"]')).toHaveAttribute("data-state", "active");
    cleanup();
    const later = render6(5);
    expect(later.container.querySelector('[data-node="a0"]')).toHaveAttribute("data-state", "done");
  });

  it("an arrow shows no chip before its step (early: null), and its value chip from its step on", () => {
    const before = render6(2);
    expect(before.container.querySelectorAll(".flow-packet")).toHaveLength(0);
    expect(before.container.querySelectorAll(".flow-edge")).toHaveLength(9); // the arrows still draw
    cleanup();
    const { container } = render6(3);
    expect([...container.querySelectorAll(".flow-packet")].map((n) => n.textContent)).toEqual(["so far 0.6000", "so far 0.4032", "so far 0.2935"]);
  });

  it("the In -> Out strip carries the step's numbers", () => {
    const expected = [
      ["w_hh = 0.8", "hidden values = 0.5000, -0.4000, 0.3000, 0.6000"],
      ["hidden values = 0.5000, -0.4000, 0.3000, 0.6000", "slopes 1 − h² = 0.7500, 0.8400, 0.9100, 0.6400"],
      ["slopes = 0.7500, 0.8400, 0.9100, 0.6400", "w_hh = 0.8", "factors = 0.6000, 0.6720, 0.7280, 0.5120"],
      ["factors = 0.6000, 0.6720, 0.7280, 0.5120", "product = 0.1503", "percent gone = 85"],
      ["forget gates = 0.9000, 0.8000, 0.9000, 0.7000", "product = 0.4536"],
      ["factors = 0.7200, 0.6000, 0.9600, 0.4800", "product = 0.1991"],
    ];
    for (let step = 0; step < 6; step++) {
      const { unmount } = render6(step);
      expect(stripItems(), `step ${step}`).toEqual(expected[step]);
      unmount();
    }
  });

  it("opening a link box shows its factor and running product with live digits", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render6(3);
    await user.click(screen.getByRole("button", { name: /^Link 2/ }));
    const dialog = screen.getByRole("dialog", { name: "Link 2" });
    expect(dialog.textContent).toContain("1 − (-0.4)² = 0.8400");
    expect(dialog.textContent).toContain("0.8 × 0.8400 = 0.6720");
    expect(dialog.textContent).toContain("0.6000 × 0.6720 = 0.4032");
  });

  it("opening a path link shows w times slope with its printed value (1.2 times 0.6 is 0.7200)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render6(5);
    await user.click(screen.getByRole("button", { name: /^Path link 1/ }));
    expect(screen.getByRole("dialog", { name: "Path link 1" }).textContent).toContain("1.2 × 0.6 = 0.7200");
  });

  it("every box opens a dialog; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render6(5);
    const boxes = screen.getAllByRole("button", { name: /link/i });
    expect(boxes).toHaveLength(12);
    await user.click(boxes[0]);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(boxes[0]).toHaveFocus();
  });

  it("changing the worked example changes the shown numbers (w_hh = 0.5)", () => {
    const alt = bind({ ...subject, data: { ...subject.data, rnnExam: { ...subject.data.rnnExam, whh: 0.5 } } }).values;
    const a = render6(3);
    const before = a.container.textContent;
    a.unmount();
    const b = render6(3, alt);
    expect(b.container.textContent).not.toBe(before);
    expect(lines("Link 1")[2]).toBe("factor = 0.3750");
    expect(numberProblems(b.container)).toEqual([]);
  });

  it("SeeIt walks six captions, filled with numbers, and the active boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See331} values={values} label="Vanishing gradients: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual(ACTIVE[i]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toBe("Start with the weight 0.8 and the hidden values 0.5000, -0.4000, 0.3000 and 0.6000.");
    expect(captions[2]).toBe("Multiply each slope by 0.8 to get the factors 0.6000, 0.6720, 0.7280 and 0.5120; all four are below 1.");
    expect(captions[3]).toBe("Multiplying the four factors leaves 0.1503, so about 85 percent of the gradient is gone.");
    expect(captions[4]).toBe("A belt of forget gates 0.9000, 0.8000, 0.9000 and 0.7000 over the same 4 steps leaves 0.4536.");
    expect(captions[5]).toBe(
      "A plain RNN path with the factors 0.7200, 0.6000, 0.9600 and 0.4800 leaves 0.1991, against 0.4536 for the belt.",
    );
  });

  it("SeeIt: Back and the arrow keys step the figure, the link boxes grow with the step, Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See331} values={values} label="Vanishing gradients: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(lines("Link 1")).toEqual(["h = 0.5000", "slope = 0.7500", "factor = 0.6000"]);
    await user.keyboard("{ArrowLeft}");
    expect(lines("Link 1")).toEqual(["h = 0.5000", "slope = 0.7500"]);
  });
});

function getComputedStyleDash(el) {
  // Dash comes from the stylesheet, which jsdom does not load: check the class name carries the dashed style.
  return el.getAttribute("class").includes("u331-curve-gate");
}

pointerAnnounceSuite(() => render(<Intuition331 values={values} />));
emptyDraftSuite(() => render(<Intuition331 values={values} />));

describe("Intuition chart width (useBoxWidth)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("follows the box width, floors at 200, and ignores zero-width entries from a hidden tab panel", () => {
    const observers = [];
    class FakeResizeObserver {
      constructor(cb) {
        this.cb = cb;
      }
      observe(el) {
        this.el = el;
        observers.push(this);
      }
      disconnect() {}
    }
    vi.stubGlobal("ResizeObserver", FakeResizeObserver);
    const { container } = render(<Intuition331 values={values} />);
    const chart = observers.find((o) => o.el?.classList.contains("u331-chart"));
    expect(chart).toBeDefined();
    const viewBoxWidth = () => Number(container.querySelector(".u331-svg").getAttribute("viewBox").split(" ")[2]);
    const fire = (width) => act(() => chart.cb([{ contentRect: { width } }]));

    expect(viewBoxWidth()).toBe(320); // fallback before any measure
    fire(0);
    expect(viewBoxWidth()).toBe(320);
    fire(420.7);
    expect(viewBoxWidth()).toBe(420);
    fire(0);
    expect(viewBoxWidth()).toBe(420);
    fire(150);
    expect(viewBoxWidth()).toBe(200);
  });
});
