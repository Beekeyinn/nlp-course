// 3.2.1 figures through their real components: Intuition (three inputs and recurrent weight, step cards, live summary) and See (folded cell with its loop, unrolled chain, run in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u3-2-1.js";
import { subject } from "../../../../js/units/u3/text/u3-2-1.js";
import Intuition321 from "./u3-2-1-intuition.jsx";
import See321 from "./u3-2-1-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, notReal, plainText } from "../../test/figure-numbers.js";

const { values } = bind(subject);
const tanh = Math.tanh;
// Independent reference for the figure's three-step chain (not js/core): a = whh h + wxh x + b.
const chain = (whh, xs) => {
  let h = 0;
  return xs.map((x) => {
    const a = whh * h + 1 * x + 0;
    h = tanh(a);
    return h;
  });
};
const fix = (n) => n.toFixed(4);

const slider = (name) => screen.getByRole("slider", { name: new RegExp(name) });
const number = (name) => screen.getByRole("spinbutton", { name: `${name} as a number` });
const live = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const stepValues = (c) => [...c.querySelectorAll(".u321-cell dd")].map((d) => d.textContent);
// KaTeX keeps a hidden MathML copy (.katex-mathml, TeX annotation) in textContent: read the visible text only.
const visibleText = (el) => [...el.querySelectorAll(".katex-mathml")].reduce((t, m) => t.replace(m.textContent, ""), el.textContent).replace(/\u200b/g, "");
const memoryLine = (c) => visibleText(c.querySelector(".u321-memory"));
const sliderNames = ["Input 1", "Input 2", "Input 3", "Recurrent weight"];

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  errors.mockRestore();
});

describe("Intuition figure: inputs, recurrent weight and step cards", () => {
  it("renders with the real bind() output and no console errors", () => {
    render(<Intuition321 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Recurrent chain of three steps" })).toBeInTheDocument();
  });

  it("four sliders and four number boxes, grouped in a fieldset legend 'Inputs and recurrent weight'", () => {
    render(<Intuition321 values={values} />);
    expect(screen.getByRole("group", { name: "Inputs and recurrent weight" })).toBeInTheDocument();
    for (const n of sliderNames) {
      expect(slider(n)).toHaveAttribute("type", "range");
      expect(number(n)).toHaveAttribute("type", "number");
    }
    expect(slider("Input 1")).toHaveValue("1");
    expect(slider("Input 2")).toHaveValue("0.5");
    expect(slider("Input 3")).toHaveValue("-1");
    expect(slider("Recurrent weight")).toHaveValue("0.5");
    expect(number("Input 1")).toHaveValue(1);
  });

  it("the slider ranges are -3 to 3 for the inputs and -2 to 2 for the recurrent weight", () => {
    render(<Intuition321 values={values} />);
    for (const n of ["Input 1", "Input 2", "Input 3"]) {
      expect(slider(n)).toHaveAttribute("min", "-3");
      expect(slider(n)).toHaveAttribute("max", "3");
    }
    expect(slider("Recurrent weight")).toHaveAttribute("min", "-2");
    expect(slider("Recurrent weight")).toHaveAttribute("max", "2");
  });

  it("the step cards print the worked run: inputs, old memory, sums and new memories for 1, 0.5, -1 with w_hh 0.5", () => {
    const { container } = render(<Intuition321 values={values} />);
    const h = chain(0.5, [1, 0.5, -1]);
    expect(container.querySelectorAll(".u321-cell")).toHaveLength(3);
    expect(stepValues(container)).toEqual([
      "1.0000", "0.0000", "1.0000", fix(h[0]),
      "0.5000", fix(h[0]), "0.8808", fix(h[1]),
      "-1.0000", fix(h[1]), "-0.6466", fix(h[2]),
    ]);
  });

  it("the memory line gives h3 without x1 and the change x1 makes, from an independent run", () => {
    const { container } = render(<Intuition321 values={values} />);
    const withX1 = chain(0.5, [1, 0.5, -1])[2];
    const without = chain(0.5, [0, 0.5, -1])[2];
    expect(memoryLine(container)).toContain(`If x1 were 0, h3 would be ${fix(without)}.`);
    expect(memoryLine(container)).toContain(`So x1 changes h3 by ${fix(Math.abs(withX1 - without))}.`);
  });

  it("every control changes at least one printed value (mutating each input changes the output)", () => {
    const { container } = render(<Intuition321 values={values} />);
    const base = stepValues(container).join("|") + memoryLine(container);
    for (const n of sliderNames) {
      const before = stepValues(container).join("|") + memoryLine(container);
      const next = n === "Recurrent weight" ? "1.5" : "2";
      fireEvent.change(slider(n), { target: { value: next } });
      const after = stepValues(container).join("|") + memoryLine(container);
      expect(after, n).not.toBe(before);
    }
    expect(base).toBeTruthy();
  });

  it("recurrent weight 0 stops the first input reaching step 3: the change prints 0.0000", () => {
    const { container } = render(<Intuition321 values={values} />);
    fireEvent.change(slider("Recurrent weight"), { target: { value: "0" } });
    expect(memoryLine(container)).toContain("So x1 changes h3 by 0.0000.");
  });

  it("slider and number box stay in sync: typing 2.5 moves the slider; the slider moves the number box", async () => {
    const user = userEvent.setup();
    render(<Intuition321 values={values} />);
    await user.clear(number("Input 1"));
    await user.type(number("Input 1"), "2.5");
    expect(slider("Input 1")).toHaveValue("2.5");
    fireEvent.change(slider("Input 1"), { target: { value: "-0.5" } });
    expect(number("Input 1")).toHaveValue(-0.5);
  });

  it("Shift with an arrow key moves the input by 1; plain arrows move by the native step (0.1)", async () => {
    const user = userEvent.setup();
    render(<Intuition321 values={values} />);
    slider("Input 1").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider("Input 1")).toHaveValue("2");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider("Input 1")).toHaveValue("-2");
    expect(slider("Input 1")).toHaveAttribute("step", "0.1");
  });

  it("an out-of-range entry raises role=alert and aria-invalid, and the figure keeps the last good value", async () => {
    const user = userEvent.setup();
    render(<Intuition321 values={values} />);
    await user.clear(number("Input 2"));
    await user.type(number("Input 2"), "5");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Input 2: use a number from -3 to 3. The figure keeps the last good value.");
    expect(number("Input 2")).toHaveAttribute("aria-invalid", "true");
    expect(slider("Input 2")).toHaveValue("0.5");
  });

  it("an emptied number box is not an error: no alert, and the last good value stays", async () => {
    const user = userEvent.setup();
    render(<Intuition321 values={values} />);
    await user.clear(number("Input 3"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number("Input 3")).not.toHaveAttribute("aria-invalid");
    expect(slider("Input 3")).toHaveValue("-1");
  });

  it("the live region speaks on keyboard and typing, with the printed values", async () => {
    const user = userEvent.setup();
    render(<Intuition321 values={values} />);
    expect(live()).toContain("Inputs 1, 0.5, -1 and recurrent weight 0.5");
    slider("Input 1").focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(live()).toContain("Inputs 2, 0.5, -1");
    fireEvent.change(number("Input 3"), { target: { value: "1" } });
    expect(live()).toContain("Inputs 2, 0.5, 1");
  });

  it("during a pointer drag the live region waits for the release (pointerup on window)", () => {
    render(<Intuition321 values={values} />);
    const s = slider("Input 1");
    fireEvent.pointerDown(s);
    fireEvent.change(s, { target: { value: "2" } });
    fireEvent.change(s, { target: { value: "2.5" } });
    expect(live()).toContain("Inputs 1, 0.5, -1");
    act(() => window.dispatchEvent(new Event("pointerup")));
    expect(live()).toContain("Inputs 2.5, 0.5, -1");
  });

  it("a pointer cancel also ends the drag and releases the live region", () => {
    render(<Intuition321 values={values} />);
    const s = slider("Input 2");
    fireEvent.pointerDown(s);
    fireEvent.change(s, { target: { value: "-1" } });
    expect(live()).toContain("Inputs 1, 0.5, -1");
    act(() => window.dispatchEvent(new Event("pointercancel")));
    expect(live()).toContain("Inputs 1, -1, -1");
  });

  it("a blur alone does not end a drag; the window losing focus does, so the live region is never left muted", () => {
    render(<Intuition321 values={values} />);
    const s = slider("Input 2");
    const before = live();
    fireEvent.pointerDown(s);
    fireEvent.change(s, { target: { value: "0" } });
    fireEvent.blur(s);
    expect(live()).toBe(before);
    fireEvent.blur(window);
    expect(live()).toContain("Inputs 1, 0, -1");
  });

  it("the sliders are labelled with their names; the tex inside the label is not read raw", () => {
    render(<Intuition321 values={values} />);
    expect(slider("Input 1").getAttribute("type")).toBe("range");
    expect(screen.getByRole("slider", { name: "Input 1" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Recurrent weight" })).toBeInTheDocument();
  });

  it("sliders and number boxes have plain accessible names: no spoken maths, no raw TeX", () => {
    render(<Intuition321 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
  });

  it("keyboard focus on one slider, then dragging ANOTHER slider: the live region stays silent until pointerup", () => {
    render(<Intuition321 values={values} />);
    const a = slider("Input 1");
    const b = slider("Input 2");
    a.focus();
    const before = live();
    fireEvent.pointerDown(b);
    act(() => b.focus()); // browser order: pointerdown on b, then focus leaves a
    fireEvent.change(b, { target: { value: "1.5" } });
    fireEvent.change(b, { target: { value: "2.5" } });
    expect(live()).toBe(before);
    fireEvent.pointerUp(window);
    expect(live()).toContain("Inputs 1, 2.5, -1");
  });

  it("every printed number is a real number string at the start and after changing each control", () => {
    const { container } = render(<Intuition321 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u321-cell dd"), when).toEqual([]);
      expect(container.querySelectorAll(".u321-cell dd"), when).toHaveLength(12);
      expect(visibleText(container), when).not.toMatch(BLANK_TEXT);
      expect(live(), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const [n, v] of [["Input 1", "-2"], ["Input 2", "2.5"], ["Input 3", "0"], ["Recurrent weight", "-1.5"]]) {
      fireEvent.change(number(n), { target: { value: v } });
      check(n);
    }
  });
});

describe("Intuition figure: feedforward window network against the RNN (comparison table)", () => {
  const table = (c) => c.querySelector("table.matrix");
  const rowsOf = (c) => [...table(c).querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((x) => x.textContent));

  it("one real table with a caption, a Criterion corner and two column headers; six criteria rows", () => {
    const { container } = render(<Intuition321 values={values} />);
    expect(screen.getByRole("group", { name: "Feedforward window network compared with an RNN" })).toBeInTheDocument();
    expect(table(container).querySelector("caption").textContent).toBe("Feedforward window network and RNN, side by side");
    expect([...table(container).querySelectorAll("thead th[scope=col]")].map((x) => x.textContent)).toEqual(["Criterion", "Feedforward, window of 3 words", "RNN"]);
    expect(rowsOf(container)).toHaveLength(6);
    expect(table(container).querySelectorAll("tbody th[scope=row]")).toHaveLength(6);
  });

  it("the numbers in the table come from the bound counts: 3 x 10 = 30 inputs, 1,984 and 7,744 parameters against 4,800", () => {
    const { container } = render(<Intuition321 values={values} />);
    const rows = rowsOf(container);
    expect(rows[0]).toEqual(["Input size", "Fixed: 3 words × 10 = 30 numbers", "One word at a time, any length"]);
    expect(rows[3]).toEqual(["Parameters with 64 hidden units", "1,984 for 3 words, 7,744 for 12 words", "4,800 for any length"]);
  });

  it("the table does not change when a slider moves: it compares the models, not the run", () => {
    const { container } = render(<Intuition321 values={values} />);
    const before = table(container).textContent;
    fireEvent.change(slider("Recurrent weight"), { target: { value: "1.5" } });
    expect(table(container).textContent).toBe(before);
  });

  it("no placeholder, NaN or undefined shows in the table, and a figure without window values omits it", () => {
    const { container, unmount } = render(<Intuition321 values={values} />);
    expect(table(container).textContent).not.toMatch(/\{\{|NaN|undefined/);
    unmount();
    const { container: bare } = render(<Intuition321 values={{ ...values, window: undefined }} />);
    expect(bare.querySelector("table")).toBeNull();
  });
});

describe("See figure: the cell folded with its loop, then unrolled over three inputs", () => {
  // Independent reference (not js/core): a = whh h + wxh x + b, h = tanh a, h0 = 0.
  const run = (whh, wxh, b, xs) => {
    let h = 0;
    return xs.map((x) => {
      const hPrev = h;
      const a = whh * h + wxh * x + b;
      h = tanh(a);
      return { x, hPrev, a, h };
    });
  };
  const REF = run(0.5, 1, 0, [1, 0.5, -1]);
  const LABELS = ["Input xₜ", "Cell", "Output hₜ", "Input x₁", "Cell t = 1", "Output h₁", "Input x₂", "Cell t = 2", "Output h₂", "Input x₃", "Cell t = 3", "Output h₃"];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const lines = (id) => [...document.querySelectorAll(`[data-node="${id}"] .flow-line`)].map((el) => el.textContent);
  const edgeList = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const packetOf = (words) => edgeList().find((t) => t.startsWith(words));
  const strip = () => screen.getByRole("group", { name: "Data at this step" }).textContent;
  const userOpts = { pointerEventsCheck: 0 };

  it("is a named group with the folded cell first, then each copy as input, cell, output, and no errors", () => {
    render(<See321 step={0} values={values} animate={false} />);
    expect(errors).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "A recurrent cell folded with its loop, then unrolled over three inputs" })).toBeInTheDocument();
    expect(labels()).toEqual(LABELS);
  });

  it("the loop edge exists: the cell feeds itself, drawn as a loop path and named in the edge list", () => {
    const { container } = render(<See321 step={0} values={values} animate={false} />);
    const loops = container.querySelectorAll('path.flow-edge[data-route="loop"]');
    expect(loops).toHaveLength(1);
    expect(edgeList()).toContain("from Cell back to Cell: hₜ₋₁");
  });

  it("the unrolled chain passes the memory from each copy to the next, and each copy has its own input and output", () => {
    render(<See321 step={0} values={values} animate={false} />);
    const list = edgeList();
    expect(list).toContain("Cell t = 1 to Cell t = 2: h₁");
    expect(list).toContain("Cell t = 2 to Cell t = 3: h₂");
    for (const n of [1, 2, 3]) {
      expect(list.some((t) => t.startsWith(`Input x${"₁₂₃"[n - 1]} to Cell t = ${n}`))).toBe(true);
      expect(list.some((t) => t.startsWith(`Cell t = ${n} to Output h${"₁₂₃"[n - 1]}`))).toBe(true);
    }
  });

  it("the current boxes follow the steps: folded view, the three inputs, then one copy at a time", () => {
    const CUR = [
      ["Input xₜ", "Cell", "Output hₜ"],
      ["Input x₁", "Input x₂", "Input x₃"],
      ["Input x₁", "Cell t = 1", "Output h₁"],
      ["Input x₂", "Cell t = 2", "Output h₂"],
      ["Input x₃", "Cell t = 3", "Output h₃"],
    ];
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See321 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual(CUR[s]);
      unmount();
    }
  });

  it("each copy shows its old memory, its sum and its new memory once its step is reached, matching an independent run", () => {
    const { rerender } = render(<See321 step={1} values={values} animate={false} />);
    expect(lines("uc1")).toEqual([]);
    for (let t = 0; t < 3; t += 1) {
      rerender(<See321 step={2 + t} values={values} animate={false} />);
      const r = REF[t];
      expect(lines(`uc${t + 1}`), `step ${t + 1}`).toEqual([`old h${"₀₁₂"[t]} = ${fix(r.hPrev)}`, `sum z${"₁₂₃"[t]} = ${fix(r.a)}`, `new h${"₁₂₃"[t]} = ${fix(r.h)}`]);
    }
    expect(document.querySelector('[data-node="uh3"]').textContent).toContain(fix(REF[2].h));
    expect(document.querySelector('[data-node="ux3"]').textContent).toContain("-1.0000");
  });

  it("the edge between copies carries the live memory once the next copy reads it", () => {
    const { rerender } = render(<See321 step={1} values={values} animate={false} />);
    expect(packetOf("Cell t = 1 to Cell t = 2")).toBe("Cell t = 1 to Cell t = 2: h₁");
    rerender(<See321 step={3} values={values} animate={false} />);
    expect(packetOf("Cell t = 1 to Cell t = 2")).toBe(`Cell t = 1 to Cell t = 2: h₁ = ${fix(REF[0].h)}`);
    expect(packetOf("Cell t = 2 to Cell t = 3")).toBe("Cell t = 2 to Cell t = 3: h₂");
  });

  it("the folded cell shows the shared weights and the In/Out strip names what changes at each step", () => {
    const { rerender } = render(<See321 step={0} values={values} animate={false} />);
    expect(lines("fcell")).toEqual(["wₕₕ = 0.5000", "wₓₕ = 1.0000", "b = 0.0000"]);
    expect(strip()).toContain("wₕₕ = 0.5000");
    rerender(<See321 step={1} values={values} animate={false} />);
    expect(strip()).toContain("x₁ = 1.0000");
    expect(strip()).toContain("x₃ = -1.0000");
    rerender(<See321 step={3} values={values} animate={false} />);
    const r = REF[1];
    expect(strip()).toContain(`x₂ = ${fix(r.x)}`);
    expect(strip()).toContain(`h₁ = ${fix(r.hPrev)}`);
    expect(strip()).toContain(`z₂ = ${fix(r.a)}`);
    expect(strip()).toContain(`h₂ = ${fix(r.h)}`);
  });

  it("every printed value is a real number at each step: no blank, NaN or undefined", () => {
    for (let step = 0; step < 5; step++) {
      const { unmount, container } = render(<See321 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      const nums = [...container.querySelectorAll(".flow-line, .flow-packet")].map((n) => n.textContent).filter((t) => t.includes("="));
      expect(nums.length, `step ${step}`).toBeGreaterThan(0);
      for (const t of nums) expect(t, `step ${step}`).toMatch(/= -?\d+\.\d{4}$/);
      unmount();
    }
  });

  it("changing the bound weight or an input changes the numbers shown", () => {
    const base = render(<See321 step={4} values={values} animate={false} />).container.textContent;
    const moved = (patch) => {
      const d = subject.data.rnn;
      const alt = bind({ ...subject, data: { ...subject.data, rnn: { ...d, ...patch } } }).values;
      const { container, unmount } = render(<See321 step={4} values={alt} animate={false} />);
      const text = container.textContent;
      unmount();
      return text;
    };
    expect(moved({ p: { ...subject.data.rnn.p, whh: 0.9 } })).not.toBe(base);
    expect(moved({ xs: [2, 0.5, -1] })).not.toBe(base);
    const alt = bind({ ...subject, data: { ...subject.data, rnn: { ...subject.data.rnn, p: { ...subject.data.rnn.p, whh: 0.9 } } } }).values;
    const r = run(0.9, 1, 0, [1, 0.5, -1]);
    const { container } = render(<See321 step={4} values={alt} animate={false} />);
    expect(container.querySelector('[data-node="uh3"]').textContent).toContain(fix(r[2].h));
  });

  it("opening a copy shows its live maths in a dialog; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup(userOpts);
    render(<See321 step={3} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Cell t = 2/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Cell, step 2" });
    expect(dialog.textContent).toContain(`= ${fix(REF[1].a)}`);
    expect(dialog.textContent).toContain(`= ${fix(REF[1].h)}`);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("SeeIt walks the five captions; Back is disabled on the first step; the last step names the third state", async () => {
    const user = userEvent.setup(userOpts);
    const { container } = render(<SeeIt steps={subject.seeIt.steps} Figure={See321} values={values} label="Recurrent neural networks: one cell" />);
    const back = screen.getByRole("button", { name: "Back" });
    const next = screen.getByRole("button", { name: "Next" });
    expect(back).toHaveAttribute("aria-disabled", "true");
    expect(container.querySelector(".seeit-caption").textContent).toContain("One cell reads an input and its own old memory");
    for (let k = 0; k < 4; k += 1) await user.click(next);
    expect(screen.getByText("Step 5 of 5")).toBeInTheDocument();
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(container.querySelector(".seeit-caption").textContent).toContain(`tanh gives ${fix(REF[2].h)}`);
    expect(current()).toEqual(["Input x₃", "Cell t = 3", "Output h₃"]);
  });

  it("with animation on, a forward step moves the packet dot; with animate=false nothing moves", () => {
    const { container, rerender } = render(<See321 step={2} values={values} animate />);
    rerender(<See321 step={3} values={values} animate />);
    expect(container.querySelectorAll(".flow-dot-move").length).toBeGreaterThan(0);
    rerender(<See321 step={4} values={values} animate={false} />);
    expect(container.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the scroll region is not a tab stop while the diagram fits (jsdom measures no overflow)", () => {
    const { container } = render(<See321 step={0} values={values} animate={false} />);
    expect(container.querySelector(".flow-scroll")).not.toHaveAttribute("tabindex");
  });
});

pointerAnnounceSuite(() => render(<Intuition321 values={values} />));
emptyDraftSuite(() => render(<Intuition321 values={values} />));
