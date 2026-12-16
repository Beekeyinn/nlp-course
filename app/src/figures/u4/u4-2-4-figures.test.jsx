// 4.2.4 figures through their real components: Intuition (position slider, number box, model-dimension radios, live summary) and See (five-stage Flow in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u4-2-4.js";
import { subject } from "../../../../js/units/u4/text/u4-2-4.js";
import Intuition424 from "./u4-2-4-intuition.jsx";
import See424 from "./u4-2-4-see.jsx";
import { badNames, BLANK_TEXT, notReal, numberProblems, PLAIN_NAME, plainText } from "../../test/figure-numbers.js";
import { SLIDE_REF } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: "Position" });
const number = () => screen.getByRole("spinbutton", { name: "Position as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const codeText = (c) => c.querySelector(".u424-code").textContent;
// Body rows of the readings table: [pair, wavelength, angle, sine, cosine] as printed.
const readingRows = (c) => within(c.querySelector(".u424-scroll")).getAllByRole("row").slice(1).map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));
const plotPaths = (c) => [...c.querySelectorAll("svg.u424-plot path.u424-line")];

describe("Intuition figure: position slider and number box", () => {
  it("the slider is labelled Position, runs 0 to 63, and starts at position 2; the number box has its own name", () => {
    render(<Intuition424 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveAttribute("min", "0");
    expect(slider()).toHaveAttribute("max", "63");
    expect(slider()).toHaveValue("2");
    expect(number()).toHaveValue(2);
  });

  it("the group is labelled Position code against position and the SVG plot is hidden from AT", () => {
    const { container } = render(<Intuition424 values={values} />);
    expect(screen.getByRole("group", { name: "Position code against position" })).toBeInTheDocument();
    expect(container.querySelector("svg.u424-plot")).toHaveAttribute("aria-hidden", "true");
  });

  it("the model dimension is a fieldset of three radios, 4 checked first", () => {
    render(<Intuition424 values={values} />);
    const group = screen.getByRole("group", { name: /Model dimension/ });
    const radios = within(group).getAllByRole("radio");
    expect(radios.map((r) => r.getAttribute("value"))).toEqual(["4", "6", "8"]);
    expect(screen.getByRole("radio", { name: "4" })).toBeChecked();
    expect(screen.getByRole("radio", { name: "6" })).not.toBeChecked();
  });

  it("initial printed values: the position code at 2 and the readings table for d = 4", () => {
    const { container } = render(<Intuition424 values={values} />);
    expect(codeText(container)).toBe("Position code at 2: [0.9093, -0.4161, 0.0200, 0.9998]");
    expect(readingRows(container)).toEqual([
      ["0", "6.2832", "2.0000", "0.9093", "-0.4161"],
      ["1", "628.3185", "0.0200", "0.0200", "0.9998"],
    ]);
    expect(container.querySelector(".u424-hint").textContent).toContain("The vertical line marks position 2.");
  });

  it("the readings table is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition424 values={values} />);
    const scroller = container.querySelector(".u424-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("choosing 6 gives three pairs and three rows; choosing 8 gives four pairs, four rows and four line styles", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition424 values={values} />);
    await user.click(screen.getByRole("radio", { name: "6" }));
    expect(readingRows(container)).toEqual([
      ["0", "6.2832", "2.0000", "0.9093", "-0.4161"],
      ["1", "135.3671", "0.0928", "0.0927", "0.9957"],
      ["2", "2916.3963", "0.0043", "0.0043", "1.0000"],
    ]);
    expect(codeText(container)).toBe("Position code at 2: [0.9093, -0.4161, 0.0927, 0.9957, 0.0043, 1.0000]");
    expect(plotPaths(container)).toHaveLength(3);

    await user.click(screen.getByRole("radio", { name: "8" }));
    expect(readingRows(container)).toEqual([
      ["0", "6.2832", "2.0000", "0.9093", "-0.4161"],
      ["1", "62.8319", "0.2000", "0.1987", "0.9801"],
      ["2", "628.3185", "0.0200", "0.0200", "0.9998"],
      ["3", "6283.1853", "0.0020", "0.0020", "1.0000"],
    ]);
    expect(codeText(container)).toBe("Position code at 2: [0.9093, -0.4161, 0.1987, 0.9801, 0.0200, 0.9998, 0.0020, 1.0000]");
    const classes = plotPaths(container).map((p) => p.getAttribute("class"));
    expect(classes).toEqual(["u424-line u424-p0", "u424-line u424-p1", "u424-line u424-p2", "u424-line u424-p3"]);
    expect(container.querySelectorAll("svg.u424-plot .u424-dot")).toHaveLength(4);
  });

  it("curves redraw from the chosen dimension: every pair has a path", () => {
    const { container } = render(<Intuition424 values={values} />);
    const d = plotPaths(container)[0].getAttribute("d");
    expect(d.match(/[ML]/g)).toHaveLength(505);
    expect(d.startsWith("M")).toBe(true);
  });

  it("moving the slider updates the number box, the table and the code together", () => {
    const { container } = render(<Intuition424 values={values} />);
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(number()).toHaveValue(5);
    expect(codeText(container)).toBe("Position code at 5: [-0.9589, 0.2837, 0.0500, 0.9988]");
    expect(readingRows(container)[1][2]).toBe("0.0500");
  });

  it("typing in the number box moves the slider; Shift with an arrow key moves by 10 and clamps at 0 and 63", async () => {
    const user = userEvent.setup();
    render(<Intuition424 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("12");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    fireEvent.change(slider(), { target: { value: "60" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("63");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("63");

    fireEvent.change(number(), { target: { value: "20" } });
    expect(slider()).toHaveValue("20");
    number().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(number()).toHaveValue(10);
  });

  it("an out-of-range entry shows an alert, keeps the last good position, and blur restores the box", () => {
    const { container } = render(<Intuition424 values={values} />);
    fireEvent.change(number(), { target: { value: "70" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 0 to 63. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/whole number from 0 to 63/);
    expect(slider()).toHaveValue("2");
    expect(codeText(container)).toBe("Position code at 2: [0.9093, -0.4161, 0.0200, 0.9998]");

    fireEvent.blur(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).toHaveValue(2);
  });

  it("a fraction is an invalid entry; an emptied number box is mid-edit: no alert, last good position kept, blur restores the box", async () => {
    const user = userEvent.setup();
    render(<Intuition424 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 0 to 63");
    await user.clear(number());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid", "true");
    expect(slider()).toHaveValue("2");
    fireEvent.blur(number());
    expect(number()).toHaveValue(2);
  });

  it("the polite live summary speaks the position, the dimension and the code, and updates on keyboard input", () => {
    render(<Intuition424 values={values} />);
    expect(liveText()).toBe("Position 2, model dimension 4. The position code is 0.9093, -0.4161, 0.0200, 0.9998.");
    fireEvent.change(slider(), { target: { value: "5" } });
    expect(liveText()).toBe("Position 5, model dimension 4. The position code is -0.9589, 0.2837, 0.0500, 0.9988.");
  });

  it("the live summary names the new dimension and its full code when the dimension changes", async () => {
    const user = userEvent.setup();
    render(<Intuition424 values={values} />);
    await user.click(screen.getByRole("radio", { name: "6" }));
    expect(liveText()).toBe("Position 2, model dimension 6. The position code is 0.9093, -0.4161, 0.0927, 0.9957, 0.0043, 1.0000.");
  });

  it("during a pointer drag the live summary waits for pointer release", () => {
    render(<Intuition424 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "30" } });
    expect(number()).toHaveValue(30);
    expect(liveText()).toContain("Position 2, model dimension 4.");
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("Position 30, model dimension 4.");
  });

  it("pairs differ by line style, not colour alone: each pair has its own class and marker", () => {
    const { container } = render(<Intuition424 values={values} />);
    const lines = plotPaths(container).map((p) => p.getAttribute("class"));
    expect(new Set(lines).size).toBe(lines.length);
    const swatches = [...container.querySelectorAll(".u424-table svg.u424-swatch line")].map((l) => l.getAttribute("class"));
    expect(swatches).toEqual(["u424-line u424-p0", "u424-line u424-p1"]);
  });
});

describe("See figure: two pair lanes, then the embedding joins", () => {
  const ORDER = ["Pick pairs", "Angles", "Pair 0", "Pair 1", "Assemble", "Token embedding", "Embedding + PE"];
  // Lit boxes per step.
  const LIT = [["Pick pairs"], ["Angles"], ["Pair 0"], ["Pair 1"], ["Assemble"], ["Token embedding", "Embedding + PE"]];
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const box = (name) => [...document.querySelectorAll(".flow-box")].find((b) => b.querySelector(".flow-label").textContent === name);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subOf = (name) => box(name).querySelector(".flow-sub").textContent;
  const cellsOf = (name) => [...box(name).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;
  const words = () => within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
  const xy = (name) => {
    const n = [...document.querySelectorAll(".react-flow__node")].find((el) => el.querySelector(".flow-label")?.textContent === name);
    const m = /translate\(\s*(-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(n.style.transform);
    return { x: Number(m[1]), y: Number(m[2]) };
  };
  // Reference, plain Math: PE(2) at width 4, then the embedding row [1, 0, 1, 0] added to it.
  const PE = [Math.sin(2), Math.cos(2), Math.sin(0.02), Math.cos(0.02)];
  const EMB = [1, 0, 1, 0];
  const SUM = PE.map((p, i) => p + EMB[i]);
  const f4 = (x) => (Object.is(x, -0) ? "0.0000" : x.toFixed(4));
  const compact = (x) => (Number.isInteger(x) ? String(x) : f4(x));

  it("is a group named for the lanes, with the boxes in order", () => {
    render(<See424 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Positional encoding: two pair lanes, then added to the embedding" })).toBeInTheDocument();
    expect(labels()).toEqual(ORDER);
  });

  it("Pair 0 and Pair 1 are parallel lanes in one column, and Assemble sits to their right between them", () => {
    render(<See424 step={0} values={values} animate={false} />);
    const p0 = xy("Pair 0");
    const p1 = xy("Pair 1");
    expect(p0.x).toBe(p1.x);
    expect(p1.y).toBeGreaterThan(p0.y);
    expect(xy("Angles").x).toBeLessThan(p0.x);
    expect(xy("Assemble").x).toBeGreaterThan(p0.x);
    expect(xy("Assemble").y).toBeGreaterThan(p0.y);
    expect(xy("Assemble").y).toBeLessThan(p1.y);
    expect(xy("Embedding + PE").x).toBeGreaterThan(xy("Assemble").x);
  });

  it("the arrows are named with their packets, including both lanes into Assemble and both inputs into the sum", () => {
    render(<See424 step={0} values={values} animate={false} />);
    expect(words()).toEqual([
      "Pick pairs to Angles: pairs: d/2",
      "Angles to Pair 0: θ₀",
      "Angles to Pair 1: θ₁",
      "Pair 0 to Assemble: pair 0: 1×2",
      "Pair 1 to Assemble: pair 1: 1×2",
      "Assemble to Embedding + PE: PE: 1×4",
      "Token embedding to Embedding + PE: e: 1×4",
    ]);
  });

  it("at each step the lit boxes are the ones that work now, with the arrows into them", () => {
    LIT.forEach((names, s) => {
      const { unmount } = render(<See424 step={s} values={values} animate={false} />);
      expect(current().sort(), `step ${s}`).toEqual([...names].sort());
      expect(litEdges(), `step ${s}`).toBe([0, 1, 1, 1, 2, 2][s]);
      unmount();
    });
  });

  it("no arrow dot at step 0, one dot at step 1, two at the last step", () => {
    const { rerender } = render(<See424 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<See424 step={1} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(1);
    rerender(<See424 step={5} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(2);
  });

  it("a box shows its operation until its step, then its live numbers", () => {
    const { rerender } = render(<See424 step={0} values={values} animate={false} />);
    expect(subOf("Angles")).toBe("pos ÷ divisor");
    expect(subOf("Embedding + PE")).toBe("add, same width");
    expect(box("Pair 0").querySelector(".flow-cell")).toBeNull();
    rerender(<See424 step={1} values={values} animate={false} />);
    expect([...box("Angles").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["θ₀ = 2", "θ₁ = 0.02"]);
    rerender(<See424 step={2} values={values} animate={false} />);
    expect(cellsOf("Pair 0")).toEqual([f4(PE[0]), f4(PE[1])]);
    expect(cellsOf("Pair 1")).toEqual([]);
    rerender(<See424 step={3} values={values} animate={false} />);
    expect(cellsOf("Pair 1")).toEqual([f4(PE[2]), f4(PE[3])]);
    rerender(<See424 step={4} values={values} animate={false} />);
    expect(cellsOf("Assemble")).toEqual(PE.map(f4));
  });

  it("the last step adds the embedding to the position code: the sum row, from plain Math", () => {
    render(<See424 step={5} values={values} animate={false} />);
    expect(cellsOf("Token embedding")).toEqual(EMB.map(compact));
    expect(subOf("Token embedding")).toBe("word: sat");
    expect(cellsOf("Embedding + PE")).toEqual(SUM.map(f4));
    expect(subOf("Embedding + PE")).toBe("4 numbers");
  });

  it("mutating the bound embedding changes the sum, and the position code stays", () => {
    const edited = structuredClone(subject);
    edited.data.examples.q2.embedding = [0, 2, 0, 2];
    const v = bind(edited).values;
    render(<See424 step={5} values={v} animate={false} />);
    expect(cellsOf("Token embedding")).toEqual(["0", "2", "0", "2"]);
    expect(cellsOf("Embedding + PE")).toEqual([0, 2, 0, 2].map((e, i) => f4(PE[i] + e)));
    expect(cellsOf("Assemble")).toEqual(PE.map(f4));
  });

  it("every printed cell is a real number at every step", () => {
    for (let s = 0; s < 6; s += 1) {
      const { container, unmount } = render(<See424 step={s} values={values} animate={false} />);
      expect(notReal(container, ".flow-cell"), `step ${s}`).toEqual([]);
      unmount();
    }
  });

  it("opening a box shows a dialog with live maths; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See424 step={2} values={values} animate={false} />);
    const b = screen.getByRole("button", { name: /Pair 0/ });
    await user.click(b);
    const dialog = screen.getByRole("dialog", { name: "Pair 0" });
    expect(dialog.textContent).toContain("= 0.9093");
    expect(dialog.textContent).toContain("= -0.4161");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(b).toHaveFocus();
  });

  it("the Pair 1 dialog shows the small angle's sine and cosine, 0.0200 and 0.9998", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See424 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Pair 1/ }));
    const dialog = screen.getByRole("dialog", { name: "Pair 1" });
    expect(dialog.textContent).toContain("= 0.0200");
    expect(dialog.textContent).toContain("= 0.9998");
    expect([...dialog.querySelectorAll('[role="math"]')].map((m) => m.getAttribute("aria-label"))).toEqual(["sin 0.02", "cos 0.02"]);
  });

  it("the Angles dialog shows each angle as position over divisor, in radians", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See424 step={1} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Angles/ }));
    const dialog = screen.getByRole("dialog", { name: "Angles" });
    expect(dialog.textContent).toContain("2 / 1 = 2 radians");
    expect(dialog.textContent).toContain("2 / 100 = 0.02 radians");
  });

  it("the Pick pairs dialog shows the divisors 1 and 100 of the two pairs", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See424 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Pick pairs/ }));
    const dialog = screen.getByRole("dialog", { name: "Pick pairs" });
    expect(dialog.textContent).toContain("so 2 pairs");
    expect(dialog.textContent).toContain("i = 0: 1");
    expect(dialog.textContent).toContain("i = 1: 100");
  });

  it("the Assemble dialog shows the full PE(2) vector in order", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See424 step={4} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Assemble/ }));
    const dialog = screen.getByRole("dialog", { name: "Assemble" });
    expect(dialog.textContent).toContain("PE(2) = [0.9093, -0.4161, 0.0200, 0.9998]");
    expect(dialog.textContent).toContain("Order: sine, cosine, sine, cosine.");
  });

  it("the Embedding + PE dialog shows the embedding, the position code and their sum", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See424 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Embedding \+ PE/ }));
    const dialog = screen.getByRole("dialog", { name: "Embedding + PE" });
    expect(dialog.textContent).toContain("Embedding = [1, 0, 1, 0]");
    expect(dialog.textContent).toContain("PE(2) = [0.9093, -0.4161, 0.0200, 0.9998]");
    expect(dialog.textContent).toContain(`Sum = [${SUM.map(f4).join(", ")}]`);
  });

  it("SeeIt walks the six captions, filled with numbers, and the lit boxes follow each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See424} values={values} label="Sinusoidal positional encoding: step by step" />);
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current().sort()).toEqual([...LIT[i]].sort());
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toBe("A model width of 4 gives 2 sine-cosine pairs, with divisors 1 and 100.");
    expect(captions[1]).toBe("Divide the position 2 by each divisor: the angles are 2 and 0.02 radians.");
    expect(captions[2]).toBe("Pair 0: the sine and cosine of 2 radians are 0.9093 and -0.4161.");
    expect(captions[3]).toBe("Pair 1: the sine and cosine of 0.02 radians are 0.0200 and 0.9998.");
    expect(captions[4]).toBe("Interleave the pairs: the position code is [0.9093, -0.4161, 0.0200, 0.9998].");
    expect(captions[5]).toBe(`Add the position code to the embedding of sat, [1, 0, 1, 0]: the sum is [${SUM.map(f4).join(", ")}], still 4 numbers.`);
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See424} values={values} label="Sinusoidal positional encoding: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Pair 0"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Angles"]);
  });
});

// R50: finer curves, marker shapes per pair, readings scroller that exists only while it overflows.
// Reference maths below is recomputed here (plain Math), not taken from js/core.
describe("Intuition figure: smooth curves, marker shapes and the overflow-only readings scroller (R50)", () => {
  const W = 400;
  const H = 150;
  const PAD = 10;
  const PADX = 26; // R53: horizontal margin for the fanned dots
  const MAX = 63;
  const FINE = 8;
  const SPREAD = 12;
  const X = (p) => PADX + (p * (W - 2 * PADX)) / MAX; // domain 0..63 -> range PADX..W-PADX
  const off = (i, n) => (i - (n - 1) / 2) * SPREAD; // R53 offset of pair i among n pairs
  const Y = (v) => H - PAD - ((v + 1) / 2) * (H - 2 * PAD); // domain -1..1 -> range H-PAD..PAD
  const omegaOf = (i, d) => 1 / 10000 ** ((2 * i) / d);
  const points = (d) =>
    d
      .trim()
      .split(/\s+/)
      .map((tok) => {
        const [x, y] = tok.slice(1).split(",").map(Number);
        return { cmd: tok[0], x, y };
      });
  const plot = (c) => c.querySelector("svg.u424-plot");
  const dots = (c) => [...c.querySelectorAll("svg.u424-plot .u424-dot")];
  const swatches = (c) => [...c.querySelectorAll(".u424-table svg.u424-swatch .u424-dot")];
  const bounds = (el) => {
    if (el.tagName === "circle") {
      const cx = Number(el.getAttribute("cx"));
      const cy = Number(el.getAttribute("cy"));
      const r = Number(el.getAttribute("r"));
      return { minX: cx - r, maxX: cx + r, minY: cy - r, maxY: cy + r };
    }
    if (el.tagName === "rect") {
      const x = Number(el.getAttribute("x"));
      const y = Number(el.getAttribute("y"));
      return { minX: x, maxX: x + Number(el.getAttribute("width")), minY: y, maxY: y + Number(el.getAttribute("height")) };
    }
    const pts = el.getAttribute("points").trim().split(/\s+/).map((q) => q.split(",").map(Number));
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
  };
  const center = (el) => {
    if (el.tagName === "circle") return { x: Number(el.getAttribute("cx")), y: Number(el.getAttribute("cy")) };
    if (el.tagName === "rect") {
      const x = Number(el.getAttribute("x"));
      const y = Number(el.getAttribute("y"));
      return { x: x + Number(el.getAttribute("width")) / 2, y: y + Number(el.getAttribute("height")) / 2 };
    }
    const pts = el.getAttribute("points").trim().split(/\s+/).map((q) => q.split(",").map(Number));
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  };
  const shapeOf = (el) => {
    if (el.tagName === "circle") return "circle";
    if (el.tagName === "rect") return "square";
    const n = el.getAttribute("points").trim().split(/\s+/).length;
    return n === 3 ? "triangle" : n === 4 ? "diamond" : `polygon-${n}`;
  };

  let sizes;
  let saved;
  const restore = (key, desc) => {
    if (desc) Object.defineProperty(HTMLElement.prototype, key, desc);
    else delete HTMLElement.prototype[key];
  };
  beforeEach(() => {
    sizes = { scrollWidth: 0, clientWidth: 0 };
    saved = {
      scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
    };
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
  });
  afterEach(() => {
    restore("scrollWidth", saved.scrollWidth);
    restore("clientWidth", saved.clientWidth);
  });
  const overflowing = () => {
    sizes.scrollWidth = 600;
    sizes.clientWidth = 300;
  };
  const fitting = () => {
    sizes.scrollWidth = 300;
    sizes.clientWidth = 300;
  };

  describe("curve paths", () => {
    it("each path has 505 points: one M and 504 L (64 positions times 8 samples, plus the end point)", () => {
      const { container } = render(<Intuition424 values={values} />);
      for (const path of plot(container).querySelectorAll("path.u424-line")) {
        const pts = points(path.getAttribute("d"));
        expect(pts).toHaveLength(505);
        expect(pts[0].cmd).toBe("M");
        expect(pts.slice(1).every((q) => q.cmd === "L")).toBe(true);
      }
    });

    it("the point at index 8p is the integer sample p: x = X(p), y = sin(omega * p) through the same scales (d = 4)", () => {
      const { container } = render(<Intuition424 values={values} />);
      const paths = [...plot(container).querySelectorAll("path.u424-line")];
      paths.forEach((path, i) => {
        const pts = points(path.getAttribute("d"));
        for (let p = 0; p <= MAX; p += 1) {
          const q = pts[p * FINE];
          expect(q.x, `pair ${i} p ${p} x`).toBe(Number(X(p).toFixed(1)));
          expect(q.y, `pair ${i} p ${p} y`).toBe(Number(Y(Math.sin(omegaOf(i, 4) * p)).toFixed(1)));
        }
      });
    });

    it("the fast pair is sampled between integers: index 1 is position 1/8 (d = 8, all four pairs)", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      const paths = [...plot(container).querySelectorAll("path.u424-line")];
      expect(paths).toHaveLength(4);
      paths.forEach((path, i) => {
        const pts = points(path.getAttribute("d"));
        expect(pts).toHaveLength(505);
        expect(pts[1].x).toBe(Number(X(1 / FINE).toFixed(1)));
        expect(pts[1].y).toBe(Number(Y(Math.sin(omegaOf(i, 8) / FINE)).toFixed(1)));
      });
    });
  });

  describe("dots and marker line at integer positions", () => {
    it("each dot centre is X(pos) + offset(i, n) and Y(sin(omega * pos)) for its pair (d = 4, 6 and 8)", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.change(slider(), { target: { value: "17" } });
      dots(container).forEach((el, i) => {
        const c = center(el);
        expect(c.x).toBeCloseTo(X(17) + off(i, 2), 9);
        expect(c.y).toBeCloseTo(Y(Math.sin(omegaOf(i, 4) * 17)), 9);
      });
      fireEvent.click(screen.getByRole("radio", { name: "6" }));
      dots(container).forEach((el, i) => {
        const c = center(el);
        expect(c.x).toBeCloseTo(X(17) + off(i, 3), 9);
        expect(c.y).toBeCloseTo(Y(Math.sin(omegaOf(i, 6) * 17)), 9);
      });
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      dots(container).forEach((el, i) => {
        const c = center(el);
        expect(c.x).toBeCloseTo(X(17) + off(i, 4), 9);
        expect(c.y).toBeCloseTo(Y(Math.sin(omegaOf(i, 8) * 17)), 9);
      });
    });

    it("the offsets are -18, -6, +6, +18 at d = 8, -12, 0, +12 at d = 6 and -6, +6 at d = 4, for every position 0..63", () => {
      const { container } = render(<Intuition424 values={values} />);
      for (const [dim, n] of [["4", 2], ["6", 3], ["8", 4]]) {
        fireEvent.click(screen.getByRole("radio", { name: dim }));
        for (let p = 0; p <= MAX; p += 1) {
          fireEvent.change(slider(), { target: { value: String(p) } });
          dots(container).forEach((el, i) => {
            expect(center(el).x, `d ${dim} pos ${p} pair ${i}`).toBeCloseTo(X(p) + off(i, n), 9);
          });
        }
      }
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      fireEvent.change(slider(), { target: { value: "2" } });
      expect(dots(container).map((el) => center(el).x.toFixed(6))).toEqual(
        [X(2) - 18, X(2) - 6, X(2) + 6, X(2) + 18].map((x) => x.toFixed(6)),
      );
    });

    it("neighbouring dot centres are exactly 12 apart at positions 0, 2, 31 and 63 for d = 8", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      for (const p of [0, 2, 31, 63]) {
        fireEvent.change(slider(), { target: { value: String(p) } });
        const xs = dots(container).map((el) => center(el).x);
        for (let i = 1; i < xs.length; i += 1) expect(xs[i] - xs[i - 1], `pos ${p}`).toBeCloseTo(SPREAD, 9);
      }
    });

    it("the widest dots stay inside the plot at positions 0 and 63 for d = 8", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      for (const p of [0, 63]) {
        fireEvent.change(slider(), { target: { value: String(p) } });
        for (const el of dots(container)) {
          const b = bounds(el);
          expect(b.minX, `pos ${p} ${shapeOf(el)}`).toBeGreaterThanOrEqual(0);
          expect(b.maxX, `pos ${p} ${shapeOf(el)}`).toBeLessThanOrEqual(W);
          expect(b.minY).toBeGreaterThanOrEqual(0);
          expect(b.maxY).toBeLessThanOrEqual(H);
        }
      }
    });

    it("one leader per pair runs from the marker line to its dot at the dot's height", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.change(slider(), { target: { value: "9" } });
      for (const [dim, n] of [["4", 2], ["6", 3], ["8", 4]]) {
        fireEvent.click(screen.getByRole("radio", { name: dim }));
        const leaders = [...container.querySelectorAll("svg.u424-plot line.u424-leader")];
        const ds = dots(container);
        expect(leaders, `d ${dim}`).toHaveLength(n);
        leaders.forEach((ln, i) => {
          const c = center(ds[i]);
          expect(Number(ln.getAttribute("x1"))).toBeCloseTo(X(9), 9);
          expect(Number(ln.getAttribute("x2"))).toBeCloseTo(c.x, 9);
          expect(Number(ln.getAttribute("y1"))).toBeCloseTo(c.y, 9);
          expect(Number(ln.getAttribute("y2"))).toBeCloseTo(c.y, 9);
          expect(ln.getAttribute("class")).toBe(`u424-leader u424-l${i % 4}`);
        });
      }
    });

    it("the middle leader at d = 6 has zero length; the outer leaders point the same way as their offsets", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.click(screen.getByRole("radio", { name: "6" }));
      const [left, mid, right] = [...container.querySelectorAll("svg.u424-plot line.u424-leader")];
      expect(Number(mid.getAttribute("x1"))).toBeCloseTo(Number(mid.getAttribute("x2")), 12);
      expect(Number(left.getAttribute("x2"))).toBeLessThan(Number(left.getAttribute("x1")));
      expect(Number(right.getAttribute("x2"))).toBeGreaterThan(Number(right.getAttribute("x1")));
    });

    it("the marker line stays at X(pos) from top to bottom of the plot, and the curves are unchanged", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.change(slider(), { target: { value: "40" } });
      const marker = container.querySelector("line.u424-marker");
      expect(Number(marker.getAttribute("x1"))).toBeCloseTo(X(40), 9);
      expect(Number(marker.getAttribute("x2"))).toBeCloseTo(X(40), 9);
      expect(Number(marker.getAttribute("y1"))).toBe(10);
      expect(Number(marker.getAttribute("y2"))).toBe(140);
      const pts = points(plot(container).querySelector("path.u424-line").getAttribute("d"));
      expect(pts).toHaveLength(505);
      expect(pts[8 * 40].x).toBe(Number(X(40).toFixed(1)));
    });

    it("the marker line sits at X(pos)", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.change(slider(), { target: { value: "40" } });
      const marker = container.querySelector("line.u424-marker");
      expect(Number(marker.getAttribute("x1"))).toBeCloseTo(X(40), 9);
      expect(Number(marker.getAttribute("x2"))).toBeCloseTo(X(40), 9);
    });

    it("one position step moves every dot by X(1) - X(0)", () => {
      const { container } = render(<Intuition424 values={values} />);
      const before = dots(container).map((el) => center(el).x);
      fireEvent.change(slider(), { target: { value: "3" } });
      const after = dots(container).map((el) => center(el).x);
      after.forEach((x, i) => expect(x - before[i]).toBeCloseTo(X(1) - X(0), 9));
    });
  });

  describe("marker shapes", () => {
    it("at d = 4 only the circle and the square are drawn", () => {
      const { container } = render(<Intuition424 values={values} />);
      expect(dots(container).map(shapeOf)).toEqual(["circle", "square"]);
    });

    it("at d = 8 the four pairs are circle, square, triangle (3 points) and diamond (4 points): one circle, one rect, two polygons", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      const els = dots(container);
      expect(els.map(shapeOf)).toEqual(["circle", "square", "triangle", "diamond"]);
      expect(els.map((el) => el.tagName)).toEqual(["circle", "rect", "polygon", "polygon"]);
      expect(new Set(els.map(shapeOf)).size).toBe(4);
    });

    it("the table swatches draw the same shape, in the same order, as the plot at each dimension", () => {
      const { container } = render(<Intuition424 values={values} />);
      expect(swatches(container).map(shapeOf)).toEqual(dots(container).map(shapeOf));
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      expect(swatches(container).map(shapeOf)).toEqual(["circle", "square", "triangle", "diamond"]);
      expect(swatches(container).map(shapeOf)).toEqual(dots(container).map(shapeOf));
    });

    it("the fill classes are u424-f0 to u424-f3 in pair order, in the plot and in the swatches", () => {
      const { container } = render(<Intuition424 values={values} />);
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      const fillOf = (el) => el.getAttribute("class").split(/\s+/).filter((c) => /^u424-f\d$/.test(c));
      expect(dots(container).map(fillOf)).toEqual([["u424-f0"], ["u424-f1"], ["u424-f2"], ["u424-f3"]]);
      expect(swatches(container).map(fillOf)).toEqual([["u424-f0"], ["u424-f1"], ["u424-f2"], ["u424-f3"]]);
      expect(dots(container).every((el) => el.getAttribute("class").includes("u424-dot"))).toBe(true);
    });

    it("plot dots have radius 5.5 and swatch markers radius 3", () => {
      const { container } = render(<Intuition424 values={values} />);
      expect(dots(container)[0]).toHaveAttribute("r", "5.5");
      expect(swatches(container)[0]).toHaveAttribute("r", "3");
    });
  });

  describe("readings scroller only while it overflows", () => {
    it("with no overflow the scroller has no tabindex, role or name", () => {
      const { container } = render(<Intuition424 values={values} />);
      const scroller = container.querySelector(".u424-scroll");
      expect(scroller).not.toHaveAttribute("tabindex");
      expect(scroller).not.toHaveAttribute("role");
      expect(scroller).not.toHaveAttribute("aria-label");
    });

    it("when the table overflows it is a named, focusable group", () => {
      overflowing();
      const { container } = render(<Intuition424 values={values} />);
      const scroller = container.querySelector(".u424-scroll");
      expect(scroller).toHaveAttribute("tabindex", "0");
      expect(scroller).toHaveAttribute("role", "group");
      expect(scroller).toHaveAttribute("aria-label", "Readings for each pair (scrolls sideways)");
      scroller.focus();
      expect(document.activeElement).toBe(scroller);
    });

    it("re-measures when the dimension changes, in both directions", () => {
      const { container } = render(<Intuition424 values={values} />);
      const scroller = () => container.querySelector(".u424-scroll");
      overflowing();
      fireEvent.click(screen.getByRole("radio", { name: "8" }));
      expect(scroller()).toHaveAttribute("tabindex", "0");
      fitting();
      fireEvent.click(screen.getByRole("radio", { name: "4" }));
      expect(scroller()).not.toHaveAttribute("tabindex");
      expect(scroller()).not.toHaveAttribute("role");
      expect(scroller()).not.toHaveAttribute("aria-label");
    });

    it("a resize observer callback re-measures without a dimension change", () => {
      overflowing();
      const { container } = render(<Intuition424 values={values} />);
      const scroller = container.querySelector(".u424-scroll");
      expect(scroller).toHaveAttribute("tabindex", "0");
      fitting();
      act(() => {
        for (const ro of globalThis.ResizeObserver.instances) ro.trigger();
      });
      expect(scroller).not.toHaveAttribute("tabindex");
    });
  });
});

describe("pointer drag across controls", () => {
  it("keyboard focus on the number box, then a real press and drag on the slider: the live region stays silent until pointerup", async () => {
    const user = userEvent.setup();
    render(<Intuition424 values={values} />);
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
      const { unmount } = render(<Intuition424 values={values} />);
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
    render(<Intuition424 values={values} />);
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
    const { container } = render(<Intuition424 values={values} />);
    const check = (where) => {
      // The legend's rendered maths keeps its TeX in an annotation, so check the table, not the whole text.
      expect(numberProblems(container.querySelector(".u424-table"), { numeric: ".u424-table td" }), where).toEqual([]);
      expect(plainText(container), where).not.toMatch(BLANK_TEXT);
      expect(plainText(container), where).not.toMatch(SLIDE_REF);
      expect(liveText(), where).not.toMatch(BLANK_TEXT);
      expect(badNames(container), where).toEqual([]);
      for (const g of screen.queryAllByRole("group")) expect(g, where).toHaveAccessibleName(PLAIN_NAME);
    };
    check("start");
    for (const v of ["0", "1", "32", "63"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["10", "0"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
    for (const radio of screen.getAllByRole("radio")) {
      fireEvent.click(radio);
      check(`dimension ${radio.value}`);
    }
    expect(container.querySelector(".u424-mono").textContent).toMatch(/^\[(-?\d+\.\d{4})(, -?\d+\.\d{4})*\]$/);
  });

  it("the model-dimension group has the plain name Model dimension (the legend's rendered maths would speak d sub model)", () => {
    render(<Intuition424 values={values} />);
    expect(screen.getByRole("group", { name: "Model dimension" })).toBeInTheDocument();
  });

  it("See: every box line, packet, strip cell and dialog line prints real values at every step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const last = subject.seeIt.steps.length - 1;
    for (let s = 0; s <= last; s += 1) {
      const { container, unmount } = render(<See424 step={s} values={values} animate={false} />);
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

pointerAnnounceSuite(() => render(<Intuition424 values={values} />));
emptyDraftSuite(() => render(<Intuition424 values={values} />));
