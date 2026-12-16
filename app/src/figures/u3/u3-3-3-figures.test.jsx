// 3.3.3 figures through their real components: Intuition (update-gate slider, number box, live summary) and See (five-stage Flow in SeeIt).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u3-3-3.js";
import { subject } from "../../../../js/units/u3/text/u3-3-3.js";
// Dial333 = the update-gate dial alone; the comparison table has its own test file.
import { Dial333 as Intuition333 } from "./u3-3-3-intuition.jsx";
import See333 from "./u3-3-3-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal, numberProblems, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: /Update gate/ });
const number = () => screen.getByRole("spinbutton", { name: "Update gate as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const rowValues = (c) => [...c.querySelectorAll(".u333-row .u333-val")].map((el) => el.textContent);
const gateValues = (c) => [...c.querySelectorAll(".u333-gate .u333-val")].map((el) => el.textContent);
const sumText = (c) => c.querySelector(".u333-sum").textContent;

// Console spy: a figure that logs an error or warning fails its test.
let errors;
beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intuition figure: update gate", () => {
  it("renders with no console errors or warnings, inside a labelled group", () => {
    render(<Intuition333 values={values} />);
    expect(screen.getByRole("group", { name: "The update gate blends the old state and the candidate" })).toBeInTheDocument();
    expect(errors).toEqual([]);
  });

  it("the slider and number box are labelled and start at z = 0.5 (the zStart bound value)", () => {
    render(<Intuition333 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "1");
    expect(slider()).toHaveAttribute("step", "0.01");
    expect(slider()).toHaveValue("0.5");
    expect(number()).toHaveValue(0.5);
  });

  it("initial printed values: old 0.5000, candidate 0.8777, new 0.6888; gate chips print 0.50 and 0.50", () => {
    const { container } = render(<Intuition333 values={values} />);
    expect(rowValues(container)).toEqual(["0.5000", "0.8777", "0.6888"]);
    expect(gateValues(container)).toEqual(["0.50", "0.50"]);
    expect(sumText(container)).toBe("New state = 0.50 × 0.5000 + 0.50 × 0.8777 = 0.6888");
  });

  it("every printed number is a real number string at the start and after changing the control", () => {
    const { container } = render(<Intuition333 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u333-val"), when).toEqual([]);
      expect(container.querySelectorAll(".u333-val"), when).toHaveLength(5); // 3 hidden values + 2 gate chips
      expect(notReal(container, ".u333-sum code, .u333-sum strong"), when).toEqual([]);
      expect(container.querySelectorAll(".u333-sum code, .u333-sum strong"), when).toHaveLength(5);
      expect(plainText(container), when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const z of ["0", "1", "0.25"]) {
      fireEvent.change(number(), { target: { value: z } });
      check(`number ${z}`);
    }
    fireEvent.change(slider(), { target: { value: "0.9" } });
    check("slider");
  });

  it("the slider and number box have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition333 values={values} />);
    expect(slider()).toHaveAccessibleName("Update gate");
    for (const el of [slider(), number()]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("the gate text is written in words and symbols: Kept from the old state, 1 - z; Let in from the candidate, z", () => {
    const { container } = render(<Intuition333 values={values} />);
    const gates = [...container.querySelectorAll(".u333-gate")].map((li) => li.textContent);
    expect(gates[0]).toMatch(/Kept from the old state/);
    expect(gates[1]).toMatch(/Let in from the candidate/);
  });

  it("every control changes a printed output: moving the slider to 0.9 updates the new state and both gate chips", () => {
    const { container } = render(<Intuition333 values={values} />);
    fireEvent.change(slider(), { target: { value: "0.9" } });
    expect(number()).toHaveValue(0.9);
    expect(rowValues(container)[2]).toBe("0.8399");
    expect(gateValues(container)).toEqual(["0.10", "0.90"]);
    expect(sumText(container)).toBe("New state = 0.10 × 0.5000 + 0.90 × 0.8777 = 0.8399");
  });

  it("typing a valid value in the number box moves the slider and the outputs together", () => {
    const { container } = render(<Intuition333 values={values} />);
    fireEvent.change(number(), { target: { value: "0.25" } });
    expect(slider()).toHaveValue("0.25");
    expect(rowValues(container)[2]).toBe("0.5944");
    expect(gateValues(container)).toEqual(["0.75", "0.25"]);
  });

  it("the new-state value follows the blend (1 - z) * old + z * candidate at every checked gate", () => {
    const { container } = render(<Intuition333 values={values} />);
    for (const z of ["0", "0.33", "0.5", "0.77", "1"]) {
      fireEvent.change(slider(), { target: { value: z } });
      const want = ((1 - Number(z)) * values.hPrev + Number(z) * values.cand).toFixed(4);
      expect(rowValues(container)[2], `z ${z}`).toBe(want);
    }
  });

  it("Shift with an arrow key moves the gate by 0.1, clamps at 0 and 1, and moves the number box with it", async () => {
    const user = userEvent.setup();
    render(<Intuition333 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("0.6");
    expect(number()).toHaveValue(0.6);
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    fireEvent.change(slider(), { target: { value: "0.95" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("1");
  });

  it("an out-of-range or off-grid entry shows role=alert and aria-invalid, and keeps the last good value", () => {
    const { container } = render(<Intuition333 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0 to 1 in steps of 0.01. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/steps of 0\.01/);
    expect(slider()).toHaveValue("0.5");
    expect(rowValues(container)[2]).toBe("0.6888");

    fireEvent.change(number(), { target: { value: "0.333" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(slider()).toHaveValue("0.5");
  });

  it("an emptied number box is mid-edit, not an error: no alert, and the figure keeps the last good value", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition333 values={values} />);
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue("0.5");
    expect(rowValues(container)[2]).toBe("0.6888");
  });

  it("blur after an invalid entry clears the alert and restores the box to the current gate", async () => {
    const user = userEvent.setup();
    render(<Intuition333 values={values} />);
    number().focus();
    fireEvent.change(number(), { target: { value: "2" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    await user.tab();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(0.5);
  });

  it("the polite live summary speaks the gate, the old state, the candidate and the new state, and updates on typing", () => {
    render(<Intuition333 values={values} />);
    expect(liveText()).toBe("Update gate 0.50. Old state 0.5000, candidate 0.8777, new state 0.6888.");
    fireEvent.change(number(), { target: { value: "0.8" } });
    expect(liveText()).toBe("Update gate 0.80. Old state 0.5000, candidate 0.8777, new state 0.8021.");
  });

  it("during a pointer drag the live summary stays silent until pointerup, even with keyboard focus elsewhere first", () => {
    render(<Intuition333 values={values} />);
    // Focus the number box by keyboard first (the shared pattern bug), then drag the range with the pointer.
    number().focus();
    fireEvent.keyDown(number(), { key: "ArrowUp" });
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.8" } });
    expect(slider()).toHaveValue("0.8");
    expect(liveText()).toBe("Update gate 0.50. Old state 0.5000, candidate 0.8777, new state 0.6888.");
    fireEvent.pointerUp(window);
    expect(liveText()).toBe("Update gate 0.80. Old state 0.5000, candidate 0.8777, new state 0.8021.");
  });

  it("pointercancel on the window also ends the drag and speaks the value", () => {
    render(<Intuition333 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.3" } });
    expect(liveText()).toContain("Update gate 0.50");
    fireEvent.pointerCancel(window);
    expect(liveText()).toContain("Update gate 0.30");
  });

  it("the bars are hidden from assistive tech and every value is printed as text", () => {
    const { container } = render(<Intuition333 values={values} />);
    container.querySelectorAll("svg.u333-svg").forEach((svg) => expect(svg).toHaveAttribute("aria-hidden", "true"));
    expect(rowValues(container)).toHaveLength(3);
    expect(within(container.querySelector(".u333-rows")).getAllByRole("listitem")).toHaveLength(3);
  });
});

describe("See figure: the GRU step drawn, five steps", () => {
  // Boxes in the order of the maths: old state, stack, gates, reset state, candidate, kept part, written part, blend, h(t).
  const LABELS = ["h(t−1)", "Stack", "Update gate z", "Reset gate r", "r × h(t−1)", "Candidate h̃", "(1−z) × h(t−1)", "z × h̃", "+", "h(t)"];
  const ACTIVE = [["h(t−1)", "Stack"], ["Update gate z", "Reset gate r"], ["r × h(t−1)"], ["Candidate h̃"], ["(1−z) × h(t−1)", "z × h̃", "+", "h(t)"]];
  const LIT = [1, 2, 2, 2, 8];
  const steps = subject.seeIt.steps;

  const render5 = (step, v = values) => render(<See333 step={step} values={v} animate={false} />);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (label) => {
    const b = [...document.querySelectorAll(".flow-box")].find((x) => x.querySelector(".flow-label").textContent === label);
    return [...b.querySelectorAll(".flow-line")].map((n) => n.textContent);
  };
  const stripItems = () => [...screen.getByRole("group", { name: "Data at this step" }).querySelectorAll("dd")].map((d) => d.textContent);
  const edgeList = () => [...document.querySelectorAll('ul[aria-label="Data flow"] li')].map((li) => li.textContent);

  it("every printed value is a real number at each step: no blank, NaN or undefined, no console errors", () => {
    for (let step = 0; step < 5; step++) {
      const { unmount, container } = render5(step);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
    expect(errors).toEqual([]);
  });

  it("is a group named for the unit, with ten boxes in the order the maths runs", () => {
    render5(0);
    expect(screen.getByRole("group", { name: "GRU step: update gate, reset gate, candidate and blend, with the h(t−1) path" })).toBeInTheDocument();
    expect([...document.querySelectorAll(".flow-label")].map((el) => el.textContent)).toEqual(LABELS);
  });

  it("the active boxes at each step follow the maths, each marked aria-current", () => {
    for (let step = 0; step < 5; step++) {
      const { unmount } = render5(step);
      expect(current(), `step ${step}`).toEqual(ACTIVE[step]);
      unmount();
    }
  });

  it("the arrows that carry data light with their step", () => {
    for (let step = 0; step < 5; step++) {
      const { unmount, container } = render5(step);
      expect(container.querySelectorAll(".flow-edge[data-active]"), `step ${step}`).toHaveLength(LIT[step]);
      unmount();
    }
  });

  it("the h(t−1) path is drawn: dashed skip arrows past the gates and candidate, and a loop back to h(t−1)", () => {
    const { container } = render5(4);
    expect(container.querySelectorAll('.flow-edge[data-route="skip"]')).toHaveLength(3);
    expect(container.querySelectorAll('.flow-edge[data-route="loop"]')).toHaveLength(1);
    const list = edgeList();
    expect(list).toContain("(1−z) × h(t−1) skips to +: kept 0.1114");
    expect(list).toContain("Stack skips to r × h(t−1): h(t−1) = 0.5");
    expect(list).toContain("Stack skips to Candidate h̃: x = 1");
    expect(list).toContain("from h(t) back to h(t−1): next h(t−1) = 0.7936");
  });

  it("boxes show their live numbers once reached", () => {
    render5(4);
    expect(lines("h(t−1)")).toEqual(["0.5"]);
    expect(lines("Stack")).toEqual(["[0.5, 1]"]);
    expect(lines("Update gate z")).toEqual(["σ(1.2500)", "z = 0.7773"]);
    expect(lines("Reset gate r")).toEqual(["σ(1.0000)", "r = 0.7311"]);
    expect(lines("r × h(t−1)")).toEqual(["0.7311 × 0.5", "= 0.3655"]);
    expect(lines("Candidate h̃")).toEqual(["tanh(1.3655)", "h̃ = 0.8777"]);
    expect(lines("(1−z) × h(t−1)")).toEqual(["0.2227 × 0.5", "= 0.1114"]);
    expect(lines("z × h̃")).toEqual(["0.7773 × 0.8777", "= 0.6822"]);
    expect(lines("+")).toEqual(["0.1114 + 0.6822", "= 0.7936"]);
    expect(lines("h(t)")).toEqual(["0.7936"]);
  });

  it("a box shows nothing until its step; the gates are known by step 2 and the blend is not", () => {
    const { container } = render5(1);
    expect(lines("Update gate z")).toEqual(["σ(1.2500)", "z = 0.7773"]);
    expect(lines("r × h(t−1)")).toEqual([]);
    expect(lines("+")).toEqual([]);
    expect(container.querySelector('[data-node="mulr"]')).toHaveAttribute("data-state", "idle");
    expect(container.querySelector('[data-node="z"]')).toHaveAttribute("data-state", "active");
  });

  it("an arrow shows only its name before its step and name = value from its step on", () => {
    const { container } = render5(0);
    const text = () => [...container.querySelectorAll(".flow-packet")].map((n) => n.textContent);
    expect(text()).toContain("z");
    expect(text()).not.toContain("z = 0.7773");
    cleanup();
    const later = render5(4);
    expect([...later.container.querySelectorAll(".flow-packet")].map((n) => n.textContent)).toContain("z = 0.7773");
  });

  it("the In -> Out strip carries the step's numbers", () => {
    const expected = [
      ["h(t−1) = 0.5", "x(t) = 1", "stack = [0.5, 1]"],
      ["stack = [0.5, 1]", "z = 0.7773", "r = 0.7311"],
      ["r = 0.7311", "h(t−1) = 0.5", "r × h(t−1) = 0.3655"],
      ["r × h(t−1) = 0.3655", "x(t) = 1", "h̃ = 0.8777"],
      ["z = 0.7773", "h(t−1) = 0.5", "h̃ = 0.8777", "(1−z) × h(t−1) = 0.1114", "z × h̃ = 0.6822", "h(t) = 0.7936"],
    ];
    for (let step = 0; step < 5; step++) {
      const { unmount } = render5(step);
      expect(stripItems(), `step ${step}`).toEqual(expected[step]);
      unmount();
    }
  });

  it("every box that has maths opens a dialog; the Gates dialogs say where each gate goes", async () => {
    const { container } = render5(4);
    const buttons = [...container.querySelectorAll("button.flow-box")];
    expect(buttons).toHaveLength(10);
    for (const btn of buttons) {
      fireEvent.click(btn);
      const dialog = await screen.findByRole("dialog");
      expect(dialog.textContent).not.toMatch(BLANK_TEXT);
      if (btn.dataset.node === "r") expect(dialog).toHaveTextContent("The reset gate goes to the next box, r × h(t−1).");
      if (btn.dataset.node === "z") expect(dialog).toHaveTextContent("The update gate waits for the blend at the end.");
      fireEvent.keyDown(dialog, { key: "Escape" });
      await act(async () => {});
    }
  });

  it("changing the worked example changes the shown numbers (input x = 2)", () => {
    const alt = bind({ ...subject, data: { ...subject.data, gru: { ...subject.data.gru, x: 2 } } }).values;
    const a = render5(4);
    const before = a.container.textContent;
    a.unmount();
    const b = render5(4, alt);
    expect(b.container.textContent).not.toBe(before);
    expect(lines("Stack")).toEqual(["[0.5, 2]"]);
    expect(numberProblems(b.container)).toEqual([]);
  });

  it("the Candidate box opens a dialog with its live maths; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render5(3);
    const box = screen.getByRole("button", { name: /Candidate/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Candidate" });
    expect(dialog.textContent).toContain("0.8777");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("through SeeIt: Next walks every step, captions fill with the bound values, Back returns", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See333} values={values} label="GRU step: step by step" />);
    const caption = () => document.querySelector(".seeit-caption").textContent;
    expect(caption()).toBe("Start from the input 1 and the old state 0.5.");
    expect(document.querySelector(".seeit-count").textContent).toBe("Step 1 of 5");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("Both gates read the input and the old state: the update gate is 0.7773 and the reset gate is 0.7311.");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toContain("0.7311 times 0.5 is 0.3655");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("The candidate reads that reset state and the input: tanh of 1.3655 is 0.8777.");
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(caption()).toBe("The update gate blends the two: 0.1114 of the old state plus 0.6822 of the candidate is 0.7936.");
    expect(document.querySelector(".seeit-count").textContent).toBe("Step 5 of 5");
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(document.querySelector(".seeit-count").textContent).toBe("Step 4 of 5");
    expect(errors).toEqual([]);
  });
});

pointerAnnounceSuite(() => render(<Intuition333 values={values} />));
emptyDraftSuite(() => render(<Intuition333 values={values} />));
