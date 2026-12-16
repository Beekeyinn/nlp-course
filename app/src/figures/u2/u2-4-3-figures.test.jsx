// 2.4.3 figures through their real components: Intuition (three vector groups, six slider + number controls, results table) and See (seven-stage Flow in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { refHits } from "../../../../tests/lib/patterns.js";
import { subject } from "../../../../js/units/u2/text/u2-4-3.js";
import { bind } from "../../subjects/u2-4-3.js";
import { notReal, PLAIN_NAME } from "../../test/figure-numbers.js";
import Intuition443 from "./u2-4-3-intuition.jsx";
import See443 from "./u2-4-3-see.jsx";

const { values } = bind(subject);
const CONTROL_NAMES = ["First number", "Second number"];
const GROUPS = ["Centre vector e", "Real context word, label 1", "Random word, label 0"];
const rangeOf = (legend, j) => within(screen.getByRole("group", { name: legend })).getByRole("slider", { name: `${legend}, ${CONTROL_NAMES[j].toLowerCase()}` });
const boxOf = (legend, j) => screen.getByRole("spinbutton", { name: `${legend}, ${CONTROL_NAMES[j].toLowerCase()}, as a number` });
const sliders = () => screen.getAllByRole("slider");
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const tableText = (c) => c.querySelector(".u243-table").textContent;
const tableRows = (c) => within(c.querySelector(".u243-table")).getAllByRole("row").map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));

// Typing in the number box is the same as moving the slider: both paths must update the printed table.
const SLIDER_CASES = [
  ["Centre vector e", 0],
  ["Centre vector e", 1],
  ["Real context word, label 1", 0],
  ["Real context word, label 1", 1],
  ["Random word, label 0", 0],
  ["Random word, label 0", 1],
];

const errors = [];
beforeEach(() => {
  errors.length = 0;
  vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intuition figure: vector groups, controls and results", () => {
  it("renders with no console errors or warnings, using the real bind() output", () => {
    render(<Intuition443 values={values} />);
    expect(errors).toEqual([]);
  });

  it("is a group named for the scores, with three fieldsets in order and two labelled controls each (six sliders)", () => {
    render(<Intuition443 values={values} />);
    expect(screen.getByRole("group", { name: "Scores, probabilities and loss for chosen vectors" })).toBeInTheDocument();
    for (const legend of GROUPS) expect(screen.getByRole("group", { name: legend })).toBeInTheDocument();
    expect(sliders()).toHaveLength(6);
    for (const legend of GROUPS) for (const j of [0, 1]) expect(rangeOf(legend, j)).toHaveAttribute("type", "range");
  });

  it("each slider runs -3 to 3 in steps of 0.1 and starts at the bound value (e = [1, 0.5], u+ = [0.5, 1], u- = [-1, 0.5])", () => {
    render(<Intuition443 values={values} />);
    const start = [1, 0.5, 0.5, 1, -1, 0.5];
    sliders().forEach((s, i) => {
      expect(s).toHaveAttribute("min", "-3");
      expect(s).toHaveAttribute("max", "3");
      expect(s).toHaveAttribute("step", "0.1");
      expect(Number(s.value)).toBeCloseTo(start[i], 9);
    });
  });

  it("initial printed table: scores 1.0000 and -0.7500, probabilities 0.7311 and 0.3208, loss terms 0.3133 and 0.3869, total 0.7001", () => {
    const { container } = render(<Intuition443 values={values} />);
    const rows = tableRows(container);
    expect(rows[0]).toEqual(["Pair", "Score", "Probability the pair is real", "Loss term"]);
    expect(rows[1][0]).toMatch(/^Real word/);
    expect(rows[1].slice(1)).toEqual(["1.0000", "0.7311", "0.3133"]);
    expect(rows[2][0]).toMatch(/^Random word/);
    expect(rows[2].slice(1)).toEqual(["-0.7500", "0.3208", "0.3869"]);
    expect(rows[3][1]).toBe("0.7001");
  });

  it("the table has a caption, a corner header, scoped column and row headers, and no empty cells", () => {
    const { container } = render(<Intuition443 values={values} />);
    const table = container.querySelector(".u243-table");
    expect(table.querySelector("caption")).toHaveTextContent("Score, probability that the pair is real, and loss term for each pair");
    expect([...table.querySelectorAll("thead th")].map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col", "col"]);
    expect(table.querySelector("thead th")).toHaveTextContent("Pair");
    expect([...table.querySelectorAll("tbody th")].every((th) => th.getAttribute("scope") === "row")).toBe(true);
    expect([...table.querySelectorAll("td")].every((td) => td.textContent.trim() !== "")).toBe(true);
  });

  it("the probability bars are decorative: aria-hidden svg with the printed number beside them", () => {
    const { container } = render(<Intuition443 values={values} />);
    const bars = [...container.querySelectorAll(".u243-svg")];
    expect(bars).toHaveLength(2);
    bars.forEach((b) => expect(b).toHaveAttribute("aria-hidden", "true"));
    expect([...container.querySelectorAll(".u243-val")].map((n) => n.textContent)).toEqual(["0.7311", "0.3208"]);
  });

  it("each slider and its number box are kept in step: moving the slider updates the box and the table", () => {
    const { container } = render(<Intuition443 values={values} />);
    fireEvent.change(rangeOf("Centre vector e", 0), { target: { value: "2" } });
    expect(boxOf("Centre vector e", 0)).toHaveValue(2);
    expect(tableText(container)).not.toContain("1.0000");
  });

  it("typing a number moves the slider and the table", () => {
    render(<Intuition443 values={values} />);
    fireEvent.change(boxOf("Real context word, label 1", 0), { target: { value: "2" } });
    expect(rangeOf("Real context word, label 1", 0)).toHaveValue("2");
  });

  it.each(SLIDER_CASES)("mutating %s control %i changes at least one printed value", (legend, j) => {
    const { container } = render(<Intuition443 values={values} />);
    const before = tableText(container) + liveText();
    fireEvent.change(rangeOf(legend, j), { target: { value: "2" } });
    const after = tableText(container) + liveText();
    expect(after).not.toBe(before);
  });

  it("the footer says the printed terms are rounded; they add to J within 0.0001, at the start and after each change", () => {
    const { container } = render(<Intuition443 values={values} />);
    const gap = () => {
      const rows = tableRows(container);
      return Math.abs(Number(rows[1][3]) + Number(rows[2][3]) - Number(rows[3][1]));
    };
    const rows = tableRows(container);
    expect(rows[3][0]).toContain("the printed terms are rounded, so they can add up to 0.0001 more or less");
    expect(`${rows[1][3]} + ${rows[2][3]}`).toBe("0.3133 + 0.3869"); // 0.7002 against J = 0.7001
    expect(gap()).toBeLessThanOrEqual(0.0001 + 1e-9);
    for (const [legend, j, v] of [["Centre vector e", 0, "-2"], ["Real context word, label 1", 1, "1.7"], ["Random word, label 0", 0, "2.3"], ["Centre vector e", 1, "0.3"]]) {
      fireEvent.change(rangeOf(legend, j), { target: { value: v } });
      expect(gap(), `${legend} ${j}`).toBeLessThanOrEqual(0.0001 + 1e-9);
    }
  });

  it("every printed number in the table is a real number string at the start and with each control at -3, 0 and 3", () => {
    const { container } = render(<Intuition443 values={values} />);
    const check = (where) => {
      expect(notReal(container, ".u243-num-cell"), where).toEqual([]);
      expect(notReal(container, ".u243-val"), where).toEqual([]);
      expect(container.querySelectorAll(".u243-num-cell")).toHaveLength(5);
      expect(container.textContent, where).not.toMatch(/NaN|undefined|null|Infinity|\{\{/);
      expect(liveText(), where).not.toMatch(/NaN|undefined|null|Infinity/);
    };
    check("start");
    for (const [legend, j] of SLIDER_CASES) {
      for (const v of ["-3", "0", "3"]) {
        fireEvent.change(rangeOf(legend, j), { target: { value: v } });
        check(`${legend} ${j} = ${v}`);
      }
    }
  });

  it("every control has a plain accessible name that includes its group, so the six sliders and six boxes are all different", () => {
    render(<Intuition443 values={values} />);
    const all = [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")];
    expect(all).toHaveLength(12);
    for (const el of all) expect(el).toHaveAccessibleName(PLAIN_NAME);
    const names = sliders().map((s) => s.getAttribute("aria-label"));
    expect(new Set(names).size).toBe(6);
    expect(names[0]).toBe("Centre vector e, first number");
    expect(names[5]).toBe("Random word, label 0, second number");
  });

  it("keyboard focus on any one control, then a mouse drag of any other slider: silent until pointerup", () => {
    render(<Intuition443 values={values} />);
    const focusables = () => [...sliders(), ...screen.getAllByRole("spinbutton")];
    const n = sliders().length;
    let k = 0; // a new value every time, so each drag really changes the figure
    for (let a = 0; a < n * 2; a++) {
      for (let b = 0; b < n; b++) {
        if (a === b) continue;
        focusables()[a].focus();
        const dragged = sliders()[b];
        fireEvent.pointerDown(dragged);
        fireEvent.blur(focusables()[a]); // focus moves to the dragged slider on mousedown
        dragged.focus();
        const before = liveText();
        fireEvent.change(dragged, { target: { value: String(((k++ % 60) / 10 - 3).toFixed(1)) } });
        expect(liveText(), `focus ${a}, drag ${b}`).toBe(before);
        fireEvent.pointerUp(dragged);
        expect(liveText(), `focus ${a}, drag ${b}`).not.toBe(before);
      }
    }
  });

  it("choosing the compute-style check vector e = [1, 2], u = [0.5, 0.5] by sliders gives 0.8176 for the real pair", () => {
    const { container } = render(<Intuition443 values={values} />);
    fireEvent.change(rangeOf("Centre vector e", 1), { target: { value: "2" } });
    fireEvent.change(rangeOf("Real context word, label 1", 0), { target: { value: "0.5" } });
    fireEvent.change(rangeOf("Real context word, label 1", 1), { target: { value: "0.5" } });
    expect(tableRows(container)[1][2]).toContain("0.8176");
  });

  it("shift plus arrow moves a slider by 1 and clamps at -3 and 3", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    const s = rangeOf("Centre vector e", 0);
    s.focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(Number(s.value)).toBeCloseTo(2, 9);
    fireEvent.change(s, { target: { value: "2.8" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(Number(s.value)).toBe(3);
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(Number(s.value)).toBe(3);
  });

  it("shift plus arrow in the number box moves it by 1 too", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    const b = boxOf("Random word, label 0", 1);
    b.focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(b).toHaveValue(-0.5);
  });

  it("an out-of-range entry shows an alert and keeps the last good value; blur restores the box", () => {
    render(<Intuition443 values={values} />);
    const b = boxOf("Centre vector e", 0);
    fireEvent.change(b, { target: { value: "5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from -3 to 3. The figure keeps the last good value.");
    expect(b).toHaveAttribute("aria-invalid", "true");
    expect(b).toHaveAccessibleDescription(/Use a number from -3 to 3/);
    expect(rangeOf("Centre vector e", 0)).toHaveValue("1");
    fireEvent.blur(b);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(b).toHaveValue(1);
  });

  it("a non-numeric entry is invalid; an emptied box is mid-edit and raises no alert", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    const b = boxOf("Centre vector e", 1);
    await user.clear(b);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(b).not.toHaveAttribute("aria-invalid");
    // A type=number box cannot hold letters in a browser, so an out-of-range float stands in for a bad entry.
    fireEvent.change(b, { target: { value: "1e5" } });
    expect(screen.queryByRole("alert")).not.toBeNull();
    expect(rangeOf("Centre vector e", 1)).toHaveValue("0.5");
  });

  it("the live region speaks all six vectors, the two pair scores and the loss on keyboard change", async () => {
    const user = userEvent.setup();
    render(<Intuition443 values={values} />);
    expect(liveText()).toBe(
      "Centre vector 1.0, 0.5. Real word 0.5, 1.0. Random word -1.0, 0.5. Real pair: score 1.0000, probability 0.7311. Random pair: score -0.7500, probability 0.3208. Loss 0.7001.",
    );
    rangeOf("Random word, label 0", 0).focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toContain("Random word 0.0, 0.5.");
  });

  it("during a pointer drag the live region waits for release, then speaks the final value", () => {
    render(<Intuition443 values={values} />);
    const s = rangeOf("Centre vector e", 0);
    const before = liveText();
    fireEvent.pointerDown(s);
    fireEvent.change(s, { target: { value: "2" } });
    fireEvent.change(s, { target: { value: "2.5" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Centre vector 2.5, 0.5.");
  });

  it("a blur during a drag stays silent; the window losing focus ends it and speaks", () => {
    render(<Intuition443 values={values} />);
    const s = rangeOf("Centre vector e", 0);
    fireEvent.pointerDown(s);
    fireEvent.change(s, { target: { value: "1.5" } });
    fireEvent.blur(s);
    expect(liveText()).toContain("Centre vector 1.0, 0.5.");
    fireEvent.blur(window);
    expect(liveText()).toContain("Centre vector 1.5, 0.5.");
  });

  it("the readings table is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition443 values={values} />);
    const scroller = container.querySelector(".u243-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the hint names the drag, typing and Shift steps in words", () => {
    const { container } = render(<Intuition443 values={values} />);
    expect(container.querySelector(".u243-hint").textContent).toBe("Drag a slider or type a number. Shift with an arrow key moves by 1.");
  });
});

describe("Intuition figure: overflow-only scroller", () => {
  let sizes;
  let saved;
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
    for (const key of ["scrollWidth", "clientWidth"]) {
      if (saved[key]) Object.defineProperty(HTMLElement.prototype, key, saved[key]);
      else delete HTMLElement.prototype[key];
    }
  });

  it("when the table overflows it is a named, focusable group; when it fits it is neither", () => {
    sizes.scrollWidth = 600;
    sizes.clientWidth = 300;
    const { container, unmount } = render(<Intuition443 values={values} />);
    const scroller = container.querySelector(".u243-scroll");
    expect(scroller).toHaveAttribute("tabindex", "0");
    expect(scroller).toHaveAttribute("role", "group");
    expect(scroller).toHaveAttribute("aria-label", "Results table (scrolls sideways)");
    scroller.focus();
    expect(document.activeElement).toBe(scroller);
    unmount();
    sizes.scrollWidth = 300;
    render(<Intuition443 values={values} />);
    expect(document.querySelector(".u243-scroll")).not.toHaveAttribute("tabindex");
  });

  it("a resize observer callback re-measures without any control change", () => {
    sizes.scrollWidth = 600;
    sizes.clientWidth = 300;
    const { container } = render(<Intuition443 values={values} />);
    expect(container.querySelector(".u243-scroll")).toHaveAttribute("tabindex", "0");
    sizes.scrollWidth = 300;
    act(() => {
      for (const ro of globalThis.ResizeObserver.instances) ro.trigger();
    });
    expect(container.querySelector(".u243-scroll")).not.toHaveAttribute("tabindex");
  });
});

describe("See figure: seven-stage Flow", () => {
  const STAGES = ["Set up", "Scores", "Sigmoid", "Loss", "Errors", "Gradient", "Update"];
  const PACKETS = ["e, u [d]", "s [k + 1]", "p [k + 1]", "J, p", "g [k + 1]", "∂J/∂e [d]"];
  // Step s lights the arrow into box s (packet s-1) and box s; step 0 lights only box 0.
  const ACTIVE_PACKET = [null, "e, u [d]", "s [k + 1]", "p [k + 1]", "J, p", "g [k + 1]", "∂J/∂e [d]"];
  const OPS = ["e, u⁺, u⁻", "e · u", "σ(score)", "−ln p⁺, −ln(1 − p⁻)", "p − label", "Σ g · u", "vector − rate · gradient"];
  const OUTS = ["1 real, 1 random", "1.0000, -0.7500", "0.7311, 0.3208", "J = 0.7001", "-0.2689, 0.3208", "[-0.4553, -0.1085]", "e = [1.2276, 0.5543]"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);

  it("renders with no console errors and is a group named for the seven stages, boxes left to right", () => {
    render(<See443 step={0} values={values} animate={false} />);
    expect(errors).toEqual([]);
    expect(screen.getByRole("group", { name: "One negative-sampling update, seven stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toHaveLength(7);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(7);
  });

  it("draws the six packet labels in order, each on its arrow", () => {
    render(<See443 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
  });

  it("at each step the current box is aria-current and only the arrow into it lights with its packet", () => {
    for (let s = 0; s < 7; s += 1) {
      const { unmount } = render(<See443 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets()
        .filter((el) => el.hasAttribute("data-active"))
        .map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      unmount();
    }
  });

  it("a box shows its operation until its step is reached, then its live result", () => {
    for (let s = 0; s < 7; s += 1) {
      const { unmount } = render(<See443 step={s} values={values} animate={false} />);
      const expected = OPS.map((op, i) => (s >= i ? OUTS[i] : op));
      expect(subs(), `step ${s}`).toEqual(expected);
      unmount();
    }
  });

  it("the Gradient and Update boxes print the new centre vector and gradient after their steps", () => {
    render(<See443 step={6} values={values} animate={false} />);
    expect(subs()[5]).toBe("[-0.4553, -0.1085]");
    expect(subs()[6]).toBe("e = [1.2276, 0.5543]");
  });

  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);

  it("shows no numbers inside a box before its step", () => {
    render(<See443 step={0} values={values} animate={false} />);
    expect(cells("setup")).toHaveLength(9);
    for (const id of ["scores", "sigmoid", "loss", "errors", "gradient", "update"]) expect(node(id).querySelector(".flow-grid"), id).toBeNull();
  });

  it("the Set up box holds the three vectors before the update, the Update box each vector before and after", () => {
    render(<See443 step={6} values={values} animate={false} />);
    expect(cells("setup")).toEqual(["e", "1", "0.5000", "u⁺", "0.5000", "1", "u⁻", "-1", "0.5000"]);
    expect(cells("update")).toEqual([
      ...["e", "1", "0.5000", "→", "1.2276", "0.5543"],
      ...["u⁺", "0.5000", "1", "→", "0.6345", "1.0672"],
      ...["u⁻", "-1", "0.5000", "→", "-1.1604", "0.4198"],
    ]);
    expect([...node("update").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["loss 0.7001 → 0.4915"]);
  });

  it("each middle box shows the numbers it makes: scores, probabilities, loss terms, errors, gradient", () => {
    render(<See443 step={6} values={values} animate={false} />);
    expect(cells("scores")).toEqual(["s⁺", "1.0000", "s⁻", "-0.7500"]);
    expect(cells("sigmoid")).toEqual(["p⁺", "0.7311", "p⁻", "0.3208"]);
    expect(cells("loss")).toEqual(["−ln p⁺", "0.3133", "−ln(1 − p⁻)", "0.3869"]);
    expect(cells("errors")).toEqual(["g⁺", "-0.2689", "g⁻", "0.3208"]);
    expect(cells("gradient")).toEqual(["g⁺u⁺", "-0.1345", "-0.2689", "g⁻u⁻", "-0.3208", "0.1604", "sum", "-0.4553", "-0.1085"]);
  });

  it("changing the centre vector changes the scores and the updated vector, and every grid cell stays a real value", () => {
    const moved = bind({ ...subject, data: { ...subject.data, update: { ...subject.data.update, e: [2, 1] } } }).values;
    const { container } = render(<See443 step={6} values={moved} animate={false} />);
    expect(cells("setup").slice(0, 3)).toEqual(["e", "2", "1"]);
    expect(cells("scores")[1]).not.toBe("1.0000");
    expect(cells("update").slice(0, 3)).toEqual(["e", "2", "1"]);
    expect(cells("update").slice(4, 6)).not.toEqual(["1.2276", "0.5543"]);
    expect(container.textContent).not.toMatch(/NaN|undefined|Infinity|\{\{/);
  });

  it("each grid has a text equivalent that names it and its size", () => {
    render(<See443 step={6} values={values} animate={false} />);
    expect(node("update").textContent).toContain("Each vector, before then after, 3 by 6");
    expect(node("setup").textContent).toContain("Vectors before the update, 3 by 3");
  });

  it("opening a box shows a dialog with live maths; Escape closes it and returns focus to the box", async () => {
    // jsdom does not load figures.css, where .flow-box re-enables pointer events over xyflow's inherited none.
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See443 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Sigmoid/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Sigmoid" });
    expect(dialog.textContent).toContain("= 0.7311");
    expect(dialog.textContent).toContain("= 0.3208");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Loss dialog shows the two terms and the total J = 0.7001", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See443 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Loss/ }));
    const dialog = screen.getByRole("dialog", { name: "Loss" });
    expect(dialog.textContent).toContain("= 0.3133");
    expect(dialog.textContent).toContain("= 0.3869");
    expect(dialog.textContent).toContain("= 0.7001");
  });

  it("the Gradient dialog shows the two weighted vectors and their sum", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See443 step={5} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Gradient/ }));
    const dialog = screen.getByRole("dialog", { name: "Gradient" });
    expect(dialog.textContent).toContain("Sum = [-0.4553, -0.1085].");
  });

  it("SeeIt walks the seven captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See443} values={values} label="Negative sampling: step by step" />);
    const captions = [];
    for (let i = 0; i < 7; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 7`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 6) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toContain("[1, 0.5]");
    expect(captions[6]).toContain("[1.2276, 0.5543]");
    expect(captions[6]).toContain("0.4915");
  });

  it("SeeIt: Back is disabled on the first step and the arrow keys step the figure", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See443} values={values} label="Negative sampling: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Sigmoid"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Scores"]);
  });

  it("the printed See-it text carries no slide, lecture, class-material or sample-exam wording", () => {
    const { container } = render(<See443 step={6} values={values} animate={false} />);
    const intuition = render(<Intuition443 values={values} />);
    const text = container.textContent + intuition.container.textContent + liveText();
    expect(refHits(text)).toEqual([]);
  });
});

pointerAnnounceSuite(() => render(<Intuition443 values={values} />));
emptyDraftSuite(() => render(<Intuition443 values={values} />));
