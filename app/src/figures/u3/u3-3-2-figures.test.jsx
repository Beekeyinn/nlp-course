// 3.3.2 figures through their real components: Intuition (three slider + number pairs, gate bars, belt table, live region) and See (the LSTM cell drawn, seven steps).
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { bind } from "../../subjects/u3-3-2.js";
import { subject } from "../../../../js/units/u3/text/u3-3-2.js";
// Gates332 = the gates-and-belt panel alone; the stack panel has its own test file.
import { Gates332 } from "./u3-3-2-intuition.jsx";
import See332 from "./u3-3-2-see.jsx";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal, numberProblems, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const slider = (name) => screen.getByRole("slider", { name: new RegExp(name) });
const number = (plain) => screen.getByRole("spinbutton", { name: `${plain} as a number` });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const gateVals = (c) => [...c.querySelectorAll(".u332-gate .u332-val")].map((n) => n.textContent);
const beltRows = (c) => within(c.querySelector("table.u332-belt")).getAllByRole("row").slice(1).map((tr) => [...tr.querySelectorAll("th,td")].map((x) => x.textContent));

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: controls and printed outputs", () => {
  it("renders with the bound values and no console errors", () => {
    render(<Gates332 values={values} />);
    expect(errors).not.toHaveBeenCalled();
  });

  it("three sliders and three number boxes, each named; the candidate row says it is not a gate", () => {
    const { container } = render(<Gates332 values={values} />);
    expect(screen.getAllByRole("slider")).toHaveLength(3);
    expect(screen.getAllByRole("spinbutton")).toHaveLength(3);
    expect(slider("Input")).toHaveValue("1");
    expect(slider("Old hidden state")).toHaveValue("0.5");
    expect(slider("Old cell state")).toHaveValue("1");
    expect(number("Input")).toHaveValue(1);
    expect(number("Old hidden state")).toHaveValue(0.5);
    expect(number("Old cell state")).toHaveValue(1);
    expect(container.querySelector(".u332-note").textContent).toBe("not a gate, -1 to 1");
  });

  it("initial gate values print at 4 dp: forget 0.7773, input 0.7311, output 0.6792, then the candidate 0.9051", () => {
    const { container } = render(<Gates332 values={values} />);
    expect(gateVals(container)).toEqual(["0.7773", "0.7311", "0.6792", "0.9051"]);
    expect(within(screen.getByRole("list", { name: "Gate values" })).getAllByRole("listitem")).toHaveLength(4);
    const widths = [...container.querySelectorAll(".u332-gatefill")].map((r) => Number(r.getAttribute("width")));
    expect(widths.map((w) => Math.round(w * 100) / 100)).toEqual([77.73, 73.11, 67.92]); // bars drawn at the gate values
  });

  it("initial belt table: old 1.0000, kept 0.7773, written 0.6617, new 1.4390, tanh 0.8935, hidden 0.6068", () => {
    const { container } = render(<Gates332 values={values} />);
    expect(beltRows(container).map((r) => r[1])).toEqual(["1.0000", "0.7773", "0.6617", "1.4390", "0.8935", "0.6068"]);
    const table = container.querySelector("table.u332-belt");
    expect(table.querySelector("caption")).toHaveClass("sr-only");
    expect(table.querySelectorAll("th[scope=col]")).toHaveLength(2);
    expect(table.querySelectorAll("th[scope=row]")).toHaveLength(6);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("every printed number is a real number string at the start and after changing each control", () => {
    const { container } = render(<Gates332 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u332-val, .u332-belt td"), when).toEqual([]);
      expect(container.querySelectorAll(".u332-val"), when).toHaveLength(4);
      expect(container.querySelectorAll(".u332-belt td"), when).toHaveLength(6);
      expect(plainText(container), when).not.toMatch(BLANK_TEXT);
      expect(liveText(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    fireEvent.change(number("Input"), { target: { value: "2" } });
    check("input");
    fireEvent.change(number("Old hidden state"), { target: { value: "-0.5" } });
    check("hidden");
    fireEvent.change(number("Old cell state"), { target: { value: "-2" } });
    check("cell");
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Gates332 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
    expect(slider("Input")).toHaveAccessibleName("Input");
  });

  it("the gate bars and the candidate bar are aria-hidden SVG; the numbers carry the meaning", () => {
    const { container } = render(<Gates332 values={values} />);
    container.querySelectorAll(".u332-svg").forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });

  it("every input changes at least one printed value (typing into each number box)", () => {
    const { container } = render(<Gates332 values={values} />);
    const before = [gateVals(container).join(" "), beltRows(container).join(" ")];
    fireEvent.change(number("Input"), { target: { value: "2" } });
    expect([gateVals(container).join(" "), beltRows(container).join(" ")]).not.toEqual(before);
    const mid = [gateVals(container).join(" "), beltRows(container).join(" ")];
    fireEvent.change(number("Old hidden state"), { target: { value: "-0.5" } });
    expect([gateVals(container).join(" "), beltRows(container).join(" ")]).not.toEqual(mid);
    const mid2 = [gateVals(container).join(" "), beltRows(container).join(" ")];
    fireEvent.change(number("Old cell state"), { target: { value: "2" } });
    expect([gateVals(container).join(" "), beltRows(container).join(" ")]).not.toEqual(mid2);
  });

  it("slider and number box stay in sync", () => {
    render(<Gates332 values={values} />);
    fireEvent.change(slider("Input"), { target: { value: "-2" } });
    expect(number("Input")).toHaveValue(-2);
    fireEvent.change(number("Old cell state"), { target: { value: "2.5" } });
    expect(slider("Old cell state")).toHaveValue("2.5");
  });

  it("Shift plus arrow takes the big step: 1 for input, 0.5 for the hidden state; plain arrows are left to the browser", () => {
    render(<Gates332 values={values} />);
    fireEvent.keyDown(slider("Input"), { key: "ArrowRight", shiftKey: true });
    expect(number("Input")).toHaveValue(2);
    fireEvent.keyDown(slider("Old hidden state"), { key: "ArrowLeft", shiftKey: true });
    expect(number("Old hidden state")).toHaveValue(0);
    fireEvent.keyDown(slider("Input"), { key: "ArrowRight" });
    expect(number("Input")).toHaveValue(2);
  });

  it("values are clamped to the range (Shift steps cannot pass 3 for the input)", () => {
    render(<Gates332 values={values} />);
    for (let i = 0; i < 5; i++) fireEvent.keyDown(slider("Input"), { key: "ArrowRight", shiftKey: true });
    expect(number("Input")).toHaveValue(3);
  });

  it("invalid entry: role=alert with aria-invalid, last good value kept; an emptied draft shows no alert", () => {
    render(<Gates332 values={values} />);
    fireEvent.change(number("Input"), { target: { value: "2" } });
    fireEvent.change(number("Input"), { target: { value: "5" } });
    expect(number("Input")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from -3 to 3. The figure keeps the last good value.");
    expect(slider("Input")).toHaveValue("2");
    fireEvent.change(number("Input"), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number("Input")).not.toHaveAttribute("aria-invalid");
  });

  it("the live region speaks on typing, with the three inputs and the four gate values", () => {
    render(<Gates332 values={values} />);
    fireEvent.change(number("Input"), { target: { value: "2" } });
    expect(liveText()).toContain("Input 2.00, old hidden state 0.50, old cell state 1.00.");
    expect(liveText()).toContain("forget gate 0.");
    expect(liveText()).toContain("New cell state");
  });

  it("pointer drag: the live region stays silent until pointerup", () => {
    render(<Gates332 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(slider("Input"));
    fireEvent.change(slider("Input"), { target: { value: "1.5" } });
    fireEvent.change(slider("Input"), { target: { value: "2.5" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Input 2.50");
  });

  it("keyboard focus on one slider, then dragging ANOTHER slider: the live region stays silent until pointerup", () => {
    render(<Gates332 values={values} />);
    const a = slider("Input");
    const b = slider("Old cell state");
    a.focus();
    fireEvent.keyDown(a, { key: "ArrowRight", shiftKey: true }); // keyboard on A: announces
    const before = liveText();
    // Browser order on mouse press: pointerdown on B, then focus moves from A to B (blur on A).
    fireEvent.pointerDown(b);
    act(() => b.focus());
    fireEvent.change(b, { target: { value: "1.5" } });
    fireEvent.change(b, { target: { value: "2.5" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("old cell state 2.50");
  });
});

describe("See figure: the LSTM cell drawn, seven steps", () => {
  // Boxes in the order of the maths: stack, belt input, forget, keep, input gate, candidate, write, add, C(t), output gate, tanh, show, h(t).
  const LABELS = ["Stack", "C(t−1)", "Forget gate f", "f × C(t−1)", "Input gate i", "Candidate C̃", "i × C̃", "+", "C(t)", "Output gate o", "tanh C(t)", "o × tanh C(t)", "h(t)"];
  // Boxes marked aria-current at each step (DOM order), and how many arrows light.
  const ACTIVE = [["Stack"], ["Forget gate f", "f × C(t−1)"], ["Input gate i", "Candidate C̃", "i × C̃"], ["+", "C(t)"], ["Output gate o"], ["tanh C(t)", "o × tanh C(t)", "h(t)"], ["C(t)", "h(t)"]];
  const LIT = [0, 3, 4, 3, 1, 4, 2];
  const steps = subject.seeIt.steps;

  const render7 = (step, v = values) => render(<See332 step={step} values={v} animate={false} />);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((n) => n.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((n) => n.textContent);
  const lines = (label) => {
    const b = [...document.querySelectorAll(".flow-box")].find((x) => x.querySelector(".flow-label").textContent === label);
    return [...b.querySelectorAll(".flow-line")].map((n) => n.textContent);
  };
  const stripItems = () => [...screen.getByRole("group", { name: "Data at this step" }).querySelectorAll("dd")].map((d) => d.textContent);
  const edgeList = () => [...document.querySelectorAll('ul[aria-label="Data flow"] li')].map((li) => li.textContent);

  it("renders every step with no console errors and no blank, NaN or undefined text", () => {
    for (let step = 0; step < 7; step++) {
      const { unmount, container } = render7(step);
      expect(numberProblems(container), `step ${step}`).toEqual([]);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
    expect(errors).not.toHaveBeenCalled();
  });

  it("is a group named for the cell, with thirteen boxes in the order the maths runs", () => {
    render7(0);
    expect(screen.getByRole("group", { name: "LSTM cell: cell-state belt, four layers, multiply and add nodes" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("the active boxes at each step follow the maths, each marked aria-current", () => {
    for (let step = 0; step < 7; step++) {
      const { unmount } = render7(step);
      expect(current(), `step ${step}`).toEqual(ACTIVE[step]);
      unmount();
    }
  });

  it("the arrows that carry data light with their step (the belt lights as C changes)", () => {
    for (let step = 0; step < 7; step++) {
      const { unmount, container } = render7(step);
      expect(container.querySelectorAll(".flow-edge[data-active]"), `step ${step}`).toHaveLength(LIT[step]);
      unmount();
    }
    const { container } = render7(3);
    const lit = [...container.querySelectorAll(".flow-packet[data-active]")].map((n) => n.textContent);
    expect(lit).toEqual(["kept 0.7773", "written 0.6617", "C(t) = 1.4390"]);
  });

  it("the two recurrence arrows are loop edges and the sr-only list says so", () => {
    const { container } = render7(6);
    const loops = [...container.querySelectorAll('.flow-edge[data-route="loop"]')];
    expect(loops).toHaveLength(2);
    expect(edgeList()).toContain("from C(t) back to C(t−1): next C(t−1) = 1.4390");
    expect(edgeList()).toContain("from h(t) back to Stack: next h(t−1) = 0.6068");
    expect(edgeList()).toContain("Cell state belt: C(t−1), f × C(t−1), +, C(t)");
  });

  it("the cell-state belt is one framed group of four boxes", () => {
    const { container } = render7(0);
    expect(container.querySelectorAll(".flow-group")).toHaveLength(1);
    expect(container.querySelector(".flow-group-badge").textContent).toBe("Cell state belt");
  });

  it("boxes show their live numbers once reached: forget 0.7773, input 0.7311, candidate 0.9051, output 0.6792", () => {
    render7(6);
    expect(lines("Stack")).toEqual(["[0.5, 1]"]);
    expect(lines("C(t−1)")).toEqual(["1"]);
    expect(lines("Forget gate f")).toEqual(["σ(1.2500)", "f = 0.7773"]);
    expect(lines("Input gate i")).toEqual(["σ(1.0000)", "i = 0.7311"]);
    expect(lines("Candidate C̃")).toEqual(["tanh(1.5000)", "C̃ = 0.9051"]);
    expect(lines("Output gate o")).toEqual(["σ(0.7500)", "o = 0.6792"]);
    expect(lines("f × C(t−1)")).toEqual(["0.7773 × 1", "= 0.7773"]);
    expect(lines("i × C̃")).toEqual(["0.7311 × 0.9051", "= 0.6617"]);
    expect(lines("+")).toEqual(["0.7773 + 0.6617", "= 1.4390"]);
    expect(lines("C(t)")).toEqual(["1.4390"]);
    expect(lines("tanh C(t)")).toEqual(["tanh(1.4390)", "= 0.8935"]);
    expect(lines("o × tanh C(t)")).toEqual(["0.6792 × 0.8935", "= 0.6068"]);
    expect(lines("h(t)")).toEqual(["0.6068"]);
  });

  it("a box shows nothing until its step, then its numbers; a box not yet reached is dashed (idle)", () => {
    const { container } = render7(1);
    expect(lines("Forget gate f")).toEqual(["σ(1.2500)", "f = 0.7773"]);
    expect(lines("Input gate i")).toEqual([]);
    expect(lines("C(t)")).toEqual([]);
    expect(container.querySelector('[data-node="i"]')).toHaveAttribute("data-state", "idle");
    expect(container.querySelector('[data-node="f"]')).toHaveAttribute("data-state", "active");
    expect(container.querySelector('[data-node="stack"]')).toHaveAttribute("data-state", "done");
  });

  it("an arrow shows only its name before its step and name = value from its step on", () => {
    const { container } = render7(0);
    const text = () => [...container.querySelectorAll(".flow-packet")].map((n) => n.textContent);
    expect(text()).toContain("f");
    expect(text()).not.toContain("f = 0.7773");
    expect(text().join(" ")).not.toMatch(/\d\.\d{4}/);
    cleanup();
    const later = render7(1);
    expect([...later.container.querySelectorAll(".flow-packet")].map((n) => n.textContent)).toContain("f = 0.7773");
  });

  it("the In -> Out strip carries the step's numbers", () => {
    const expected = [
      ["h(t−1) = 0.5", "x(t) = 1", "stack = [0.5, 1]"],
      ["stack = [0.5, 1]", "C(t−1) = 1", "f = 0.7773", "f × C(t−1) = 0.7773"],
      ["stack = [0.5, 1]", "i = 0.7311", "C̃ = 0.9051", "i × C̃ = 0.6617"],
      ["f × C(t−1) = 0.7773", "i × C̃ = 0.6617", "C(t) = 1.4390"],
      ["stack = [0.5, 1]", "o = 0.6792"],
      ["C(t) = 1.4390", "o = 0.6792", "tanh C(t) = 0.8935", "h(t) = 0.6068"],
      ["C(t) = 1.4390", "h(t) = 0.6068", "next C(t−1) = 1.4390", "next h(t−1) = 0.6068"],
    ];
    for (let step = 0; step < 7; step++) {
      const { unmount } = render7(step);
      expect(stripItems(), `step ${step}`).toEqual(expected[step]);
      unmount();
    }
  });

  it("the final step has no moving dot when animate is off", () => {
    const { container } = render7(6);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("all thirteen boxes open a dialog with their live maths; Escape closes it", async () => {
    const { container } = render7(6);
    const buttons = [...container.querySelectorAll("button.flow-box")];
    expect(buttons).toHaveLength(13);
    for (const btn of buttons) {
      fireEvent.click(btn);
      const dialog = await screen.findByRole("dialog");
      expect(dialog.textContent).toMatch(/\d\.\d|\d/);
      expect(dialog.textContent).not.toMatch(BLANK_TEXT);
      fireEvent.keyDown(dialog, { key: "Escape" });
      await act(async () => {});
    }
  });

  it("the Cell update dialog shows the sum with live digits", async () => {
    const { container } = render7(3);
    fireEvent.click(container.querySelector('[data-node="add"]'));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("0.7773");
    expect(dialog.textContent).toContain("0.6617");
    expect(dialog.textContent).toContain("1.4390");
  });

  it("changing the worked example changes the shown numbers (input x = 2)", () => {
    const alt = bind({ ...subject, data: { ...subject.data, step: { ...subject.data.step, x: 2 } } }).values;
    const a = render7(6);
    const before = a.container.textContent;
    a.unmount();
    const b = render7(6, alt);
    expect(b.container.textContent).not.toBe(before);
    expect(lines("Stack")).toEqual(["[0.5, 2]"]);
    expect(numberProblems(b.container)).toEqual([]);
  });

  it("SeeIt walks seven captions; each caption's numbers equal the boxes' numbers", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={steps} Figure={See332} values={values} label="LSTM cell: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const caps = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual(ACTIVE[i]);
      caps.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    expect(caps[1]).toBe("The forget gate reads the stack and gives 0.7773; it scales the old cell state 1 on the belt to 0.7773.");
    expect(caps[2]).toBe("The input gate gives 0.7311 and the candidate 0.9051; their product 0.6617 is what gets written.");
    expect(caps[3]).toBe("The belt adds the kept 0.7773 and the written 0.6617: the new cell state is 1.4390.");
    expect(caps[4]).toBe("The output gate reads the same stack and gives 0.6792.");
    for (const c of caps) expect(c).not.toMatch(BLANK_TEXT);
  });
});

pointerAnnounceSuite(() => render(<Gates332 values={values} />));
emptyDraftSuite(() => render(<Gates332 values={values} />));
