// 2.4.1 figures through their real components: Intuition (woman's Gender and Age, plot, two tables, live region) and See (six Matrix steps in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-4-1.js";
import { subject } from "../../../../js/units/u2/text/u2-4-1.js";
import { refHits } from "../../../../tests/lib/patterns.js";
import { BLANK_TEXT, PLAIN_NAME, notReal } from "../../test/figure-numbers.js";
import Intuition241 from "./u2-4-1-intuition.jsx";
import See241 from "./u2-4-1-see.jsx";

const { values } = bind(subject);
const MAN = [1, 7];

// Plain-Math reference for the dense reading (not js/core).
const dot = (a, b) => a.reduce((t, x, i) => t + x * b[i], 0);
const len = (a) => Math.sqrt(dot(a, a));
const cosRef = (a, b) => dot(a, b) / (len(a) * len(b));
const distRef = (a, b) => Math.sqrt(a.reduce((t, x, i) => t + (x - b[i]) ** 2, 0));
const r4 = (x) => x.toFixed(4);
// The live-region sentence for woman = [g, a].
const say = (g, a) =>
  `Woman has Gender ${g} and Age ${a}. Dense cosine ${r4(cosRef(MAN, [g, a]))}, distance ${r4(distRef(MAN, [g, a]))}. One-hot cosine stays 0.0000, distance 1.4142.`;

const gender = () => screen.getByRole("slider", { name: "Gender of woman" });
const age = () => screen.getByRole("slider", { name: "Age of woman" });
const genderNum = () => screen.getByRole("spinbutton", { name: "Gender of woman as a number" });
const ageNum = () => screen.getByRole("spinbutton", { name: "Age of woman as a number" });
const live = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const readings = () => screen.getByRole("table", { name: "Man and woman, two readings" });
const features = () => screen.getByRole("table", { name: "Features" });
const cellsOf = (row) => within(row).getAllByRole("cell").map((c) => c.textContent);
const denseCells = () => cellsOf(within(readings()).getByRole("row", { name: /^Dense/ }));
const oneHotCells = () => cellsOf(within(readings()).getByRole("row", { name: /^One-hot/ }));
const womanCells = () => cellsOf(within(features()).getByRole("row", { name: /^woman/ }));

// ---- Intuition ----
describe("Intuition figure: woman's Gender and Age", () => {
  let errors;
  let warns;
  beforeEach(() => {
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
    warns = vi.spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders with no console errors or warnings, with the group, legend and both sliders named and set", () => {
    render(<Intuition241 values={values} />);
    expect(errors).not.toHaveBeenCalled();
    expect(warns).not.toHaveBeenCalled();
    expect(screen.getByRole("group", { name: "Man and woman as one-hot and dense vectors" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Features of woman" })).toBeInTheDocument();
    for (const s of [gender(), age()]) {
      expect(s).toHaveAttribute("min", "1");
      expect(s).toHaveAttribute("max", "9");
      expect(s).toHaveAttribute("step", "1");
    }
    expect(gender()).toHaveValue("9");
    expect(age()).toHaveValue("7");
    expect(genderNum()).toHaveValue(9);
    expect(ageNum()).toHaveValue(7);
  });

  it("initial readings: the one-hot reading stays 0.0000 and 1.4142; the dense reading is 0.7194 and 8.0000", () => {
    render(<Intuition241 values={values} />);
    expect(oneHotCells()).toEqual(["0.0000", "1.4142"]);
    expect(denseCells()).toEqual(["0.7194", "8.0000"]);
    expect(womanCells()).toEqual(["9", "7"]);
  });

  it("every control changes at least one printed value: the Gender slider, the Age number box, and Reset", async () => {
    const user = userEvent.setup();
    render(<Intuition241 values={values} />);
    fireEvent.change(gender(), { target: { value: "5" } });
    expect(genderNum()).toHaveValue(5);
    expect(womanCells()).toEqual(["5", "7"]);
    expect(denseCells()).toEqual([r4(cosRef(MAN, [5, 7])), r4(distRef(MAN, [5, 7]))]);
    expect(denseCells()).not.toEqual(["0.7194", "8.0000"]);

    fireEvent.change(ageNum(), { target: { value: "2" } });
    expect(age()).toHaveValue("2");
    expect(womanCells()).toEqual(["5", "2"]);
    expect(denseCells()).toEqual([r4(cosRef(MAN, [5, 2])), r4(distRef(MAN, [5, 2]))]);

    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(gender()).toHaveValue("9");
    expect(age()).toHaveValue("7");
    expect(denseCells()).toEqual(["0.7194", "8.0000"]);
    expect(oneHotCells()).toEqual(["0.0000", "1.4142"]);
  });

  it("the Age slider with the Gender number box also moves the dense reading; the one-hot reading never moves", () => {
    render(<Intuition241 values={values} />);
    fireEvent.change(age(), { target: { value: "1" } });
    expect(ageNum()).toHaveValue(1);
    expect(denseCells()).toEqual([r4(cosRef(MAN, [9, 1])), r4(distRef(MAN, [9, 1]))]);
    fireEvent.change(genderNum(), { target: { value: "1" } });
    expect(gender()).toHaveValue("1");
    expect(denseCells()).toEqual([r4(cosRef(MAN, [1, 1])), r4(distRef(MAN, [1, 1]))]);
    expect(oneHotCells()).toEqual(["0.0000", "1.4142"]);
  });

  it("keyboard: Shift with an arrow moves a feature by 2 and clamps at 1 and 9; the hint says so", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition241 values={values} />);
    expect(container.querySelector(".u241-hint").textContent).toContain("Shift with an arrow key moves by 2");
    fireEvent.change(gender(), { target: { value: "5" } });
    gender().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(gender()).toHaveValue("3");
    expect(genderNum()).toHaveValue(3);
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(gender()).toHaveValue("1");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(gender()).toHaveValue("1");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(gender()).toHaveValue("3");

    age().focus();
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(age()).toHaveValue("9");
    await user.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(age()).toHaveValue("9");
    expect(denseCells()).toEqual([r4(cosRef(MAN, [3, 9])), r4(distRef(MAN, [3, 9]))]);
  });

  it("keyboard: Shift with an arrow works from the number box too", async () => {
    const user = userEvent.setup();
    render(<Intuition241 values={values} />);
    ageNum().focus();
    await user.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(age()).toHaveValue("5");
    expect(ageNum()).toHaveValue(5);
    expect(womanCells()).toEqual(["9", "5"]);
  });

  it("an out-of-range entry shows a role=alert, sets aria-invalid, keeps the last good value; blur clears it", () => {
    render(<Intuition241 values={values} />);
    fireEvent.change(genderNum(), { target: { value: "10" } });
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use a whole number from 1 to 9. The figure keeps the last good value.");
    expect(genderNum()).toHaveAttribute("aria-invalid", "true");
    expect(genderNum()).toHaveAccessibleDescription(/whole number from 1 to 9/);
    expect(gender()).toHaveValue("9");
    expect(womanCells()).toEqual(["9", "7"]);
    fireEvent.blur(genderNum());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(genderNum()).toHaveValue(9);
  });

  it("a fraction is invalid; an emptied box is mid-edit, so no alert and the last good value stays", async () => {
    const user = userEvent.setup();
    render(<Intuition241 values={values} />);
    fireEvent.change(ageNum(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a whole number from 1 to 9");
    expect(ageNum()).toHaveAttribute("aria-invalid", "true");
    await user.clear(ageNum());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(ageNum()).not.toHaveAttribute("aria-invalid", "true");
    expect(age()).toHaveValue("7");
    fireEvent.change(ageNum(), { target: { value: "4" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(age()).toHaveValue("4");
  });

  it("the polite live region speaks the features and both readings on the slider, the number box and Shift+Arrow", async () => {
    const user = userEvent.setup();
    render(<Intuition241 values={values} />);
    expect(live()).toBe(say(9, 7));
    fireEvent.change(gender(), { target: { value: "5" } });
    expect(live()).toBe(say(5, 7));
    fireEvent.change(ageNum(), { target: { value: "3" } });
    expect(live()).toBe(say(5, 3));
    gender().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(live()).toBe(say(7, 3));
  });

  it("a pointer drag speaks only on release: pointerup and pointercancel end a drag, a blur does not", () => {
    render(<Intuition241 values={values} />);
    // pointer up
    fireEvent.pointerDown(gender());
    fireEvent.change(gender(), { target: { value: "3" } });
    expect(genderNum()).toHaveValue(3);
    expect(live()).toBe(say(9, 7));
    fireEvent.pointerUp(gender());
    expect(live()).toBe(say(3, 7));
    // pointer cancel
    fireEvent.pointerDown(gender());
    fireEvent.change(gender(), { target: { value: "4" } });
    expect(live()).toBe(say(3, 7));
    fireEvent.pointerCancel(gender());
    expect(live()).toBe(say(4, 7));
    // blur alone is not a release: only the pointer ending (or the window losing focus) is
    fireEvent.pointerDown(age());
    fireEvent.change(age(), { target: { value: "2" } });
    expect(live()).toBe(say(4, 7));
    fireEvent.blur(age());
    expect(live()).toBe(say(4, 7));
    fireEvent.pointerUp(age());
    expect(live()).toBe(say(4, 2));
  });

  it("keyboard focus on the Gender slider, then a mouse drag of the Age slider: silent until pointerup", () => {
    render(<Intuition241 values={values} />);
    gender().focus();
    fireEvent.pointerDown(age());
    fireEvent.blur(gender()); // focus moves to the dragged slider on mousedown
    age().focus();
    fireEvent.change(age(), { target: { value: "3" } });
    fireEvent.change(age(), { target: { value: "2" } });
    expect(live()).toBe(say(9, 7));
    fireEvent.pointerUp(age());
    expect(live()).toBe(say(9, 2));
  });

  it("keyboard focus on a number box, then a mouse drag of either slider: silent until pointerup", () => {
    render(<Intuition241 values={values} />);
    for (const [num, slider, spoke] of [
      [ageNum, gender, (v) => say(v, 7)],
      [genderNum, age, (v) => say(9, v)],
    ]) {
      num().focus();
      fireEvent.pointerDown(slider());
      fireEvent.blur(num());
      slider().focus();
      const before = live();
      fireEvent.change(slider(), { target: { value: "4" } });
      expect(live()).toBe(before);
      fireEvent.pointerUp(slider());
      expect(live()).toBe(spoke(4));
      fireEvent.change(slider(), { target: { value: "9" } }); // back to the worked value
    }
  });

  it("the drag flag is per slider: blurring the other slider mid-drag does not make the dragged one speak", () => {
    render(<Intuition241 values={values} />);
    fireEvent.pointerDown(gender());
    fireEvent.pointerDown(age());
    fireEvent.blur(gender()); // settles Gender only
    const before = live();
    fireEvent.change(age(), { target: { value: "5" } });
    expect(live()).toBe(before);
    fireEvent.pointerUp(age());
    expect(live()).toBe(say(9, 5));
  });

  it("every printed number is a real number string for every Gender and Age; whole counts print plain, derived values at 4 dp", () => {
    const { container } = render(<Intuition241 values={values} />);
    const check = (where) => {
      expect(notReal(container, "td.u241-n"), where).toEqual([]);
      const [oneCos, oneDist, denCos, denDist] = [...oneHotCells(), ...denseCells()];
      for (const t of [oneCos, oneDist, denCos, denDist]) expect(t, where).toMatch(/^-?\d+\.\d{4}$/);
      for (const t of womanCells()) expect(t, where).toMatch(/^[1-9]$/);
      expect(container.textContent, where).not.toMatch(BLANK_TEXT);
      expect(live(), where).not.toMatch(/NaN|undefined|null|Infinity/);
    };
    check("start");
    for (const g of [1, 5, 9]) for (const a of [1, 7, 9]) {
      fireEvent.change(gender(), { target: { value: String(g) } });
      fireEvent.change(age(), { target: { value: String(a) } });
      check(`gender ${g} age ${a}`);
    }
    fireEvent.change(gender(), { target: { value: "1" } });
    fireEvent.change(age(), { target: { value: "7" } });
    expect(denseCells()).toEqual(["1.0000", "0.0000"]); // woman = man: an exact zero distance still prints at 4 dp
  });

  it("every control has a plain accessible name, and the Age axis name keeps clear of the top edge", () => {
    const { container } = render(<Intuition241 values={values} />);
    for (const el of [...screen.getAllByRole("slider"), ...screen.getAllByRole("spinbutton")]) expect(el).toHaveAccessibleName(PLAIN_NAME);
    const svg = container.querySelector("svg.u241-plot");
    const height = Number(svg.getAttribute("viewBox").split(" ")[3]);
    const name = [...svg.querySelectorAll("text.u241-axis-name")].find((t) => t.textContent === "Age");
    expect(Number(name.getAttribute("y")) - 12).toBeGreaterThanOrEqual(4); // baseline minus the 12-unit font: at least 4 units below the edge
    expect(height).toBeGreaterThanOrEqual(230);
    const top = Math.min(...[...svg.querySelectorAll("line.u241-axis")].map((l) => Number(l.getAttribute("y2"))));
    expect(top - Number(name.getAttribute("y"))).toBeGreaterThanOrEqual(10); // the name sits above the top tick
  });

  it("the plot is hidden from assistive tech; coinciding points keep the circle inside the square", () => {
    const { container } = render(<Intuition241 values={values} />);
    const svg = container.querySelector("svg.u241-plot");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(svg.querySelector("circle.u241-man")).not.toBeNull();
    expect(svg.querySelector("rect.u241-woman")).not.toBeNull();
    expect([...svg.querySelectorAll("text.u241-point")].map((t) => t.textContent)).toEqual(["woman", "man"]);

    fireEvent.change(gender(), { target: { value: "1" } });
    const circle = svg.querySelector("circle.u241-man");
    const square = svg.querySelector("rect.u241-woman");
    const cx = Number(square.getAttribute("x")) + Number(square.getAttribute("width")) / 2;
    const cy = Number(square.getAttribute("y")) + Number(square.getAttribute("height")) / 2;
    expect(Number(circle.getAttribute("cx"))).toBeCloseTo(cx, 9);
    expect(Number(circle.getAttribute("cy"))).toBeCloseTo(cy, 9);
    expect(Number(circle.getAttribute("r"))).toBeLessThan(Number(square.getAttribute("width")) / 2);
  });

  it("the two tables are real tables: captions, th scope on headers, a sr-only corner, and no empty cell", () => {
    const { container } = render(<Intuition241 values={values} />);
    const tables = container.querySelectorAll("table.u241-table");
    expect(tables).toHaveLength(2);
    expect([...tables].map((t) => t.querySelector("caption").textContent)).toEqual(["Features", "Man and woman, two readings"]);
    for (const t of tables) {
      for (const th of t.querySelectorAll("th")) expect(th).toHaveAttribute("scope");
      for (const td of t.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
    }
    const corner = tables[0].querySelector("thead th");
    expect(corner.querySelector(".sr-only").textContent).toBe("Word");
  });

  it("the text carries no slide, lecture, class-material or sample-exam wording, in text or in aria labels", () => {
    const { container } = render(<Intuition241 values={values} />);
    const labels = [...container.querySelectorAll("[aria-label]")].map((n) => n.getAttribute("aria-label"));
    expect(refHits([container.textContent, ...labels].join("\n"))).toEqual([]);
  });
});

// ---- See ----
const W = ["cat", "in", "the", "hat", "dog", "on", "mat", "bird", "tree"];
const ID = W.map((w, i) => [w, ...W.map((_, j) => (j === i ? "1" : "0"))]);
const CAPTION = [
  "One-hot vectors, one row for each of the 9 words",
  "cat times in, position by position: the products add up to 0",
  "Features of man and woman on Gender and Age",
  "Squared gaps 64 + 0 = 64, square root 8.0000",
  "Dot product 58, lengths 7.0711 and 11.4018, cosine 0.7194",
  "Table size: one-hot rows against dense rows",
];
const GRID = [
  ID,
  [...ID.slice(0, 2), ["Product", ...Array(9).fill("0")]],
  [["man", "1", "7"], ["woman", "9", "7"]],
  [["man", "1", "7"], ["woman", "9", "7"], ["Gap", "-8", "0"], ["Gap squared", "64", "0"]],
  [["man", "1", "7"], ["woman", "9", "7"], ["Product", "9", "49"]],
  [["One-hot table", "50,000", "50,000", "2,500,000,000"], ["Dense table", "300", "50,000", "15,000,000"]],
];
const HEAD = [
  ["Row", ...W],
  ["Row", ...W],
  ["Row", "Gender", "Age"],
  ["Row", "Gender", "Age"],
  ["Row", "Gender", "Age"],
  ["Row", "Numbers per word", "Words", "Entries"],
];
const caption = (c) => c.querySelector("table.matrix caption").textContent;
const heads = (c) => [...c.querySelectorAll("table.matrix thead th")].map((th) => th.textContent);
const grid = (c) => [...c.querySelectorAll("table.matrix tbody tr")].map((tr) => [...tr.children].map((x) => x.textContent.replace(/^Marked /, "")));

describe("See figure: six Matrix steps", () => {
  let errors;
  beforeEach(() => {
    errors = vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  for (let s = 0; s < 6; s += 1) {
    it(`step ${s + 1}: caption, headers and every cell are the bound values`, () => {
      const { container, unmount } = render(<See241 step={s} values={values} />);
      expect(caption(container)).toBe(CAPTION[s]);
      expect(heads(container)).toEqual(HEAD[s]);
      expect(grid(container)).toEqual(GRID[s]);
      expect(errors).not.toHaveBeenCalled();
      unmount();
    });
  }

  it("step 6 marks the dense entries cell with the word Marked and a data attribute; no other step marks anything", () => {
    const { container, unmount } = render(<See241 step={5} values={values} />);
    const marked = container.querySelectorAll("td[data-highlight]");
    expect(marked).toHaveLength(1);
    expect(marked[0].textContent).toBe("Marked 15,000,000");
    expect(marked[0].closest("tr").querySelector("th").textContent).toBe("Dense table");
    unmount();
    const other = render(<See241 step={3} values={values} />);
    expect(other.container.querySelectorAll("td[data-highlight]")).toHaveLength(0);
  });

  it("the table headers and the corner use the sr-only Row name; every body cell has text", () => {
    const { container } = render(<See241 step={0} values={values} />);
    expect(container.querySelector("thead th .sr-only").textContent).toBe("Row");
    for (const td of container.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("an out-of-range step clamps to the first or last table", () => {
    const low = render(<See241 step={-1} values={values} />);
    expect(caption(low.container)).toBe(CAPTION[0]);
    low.unmount();
    const high = render(<See241 step={9} values={values} />);
    expect(caption(high.container)).toBe(CAPTION[5]);
  });

  it("the animate flag changes nothing: a static table has no end state to wait for", () => {
    const a = render(<See241 step={4} values={values} animate={true} />);
    const first = grid(a.container);
    a.unmount();
    const b = render(<See241 step={4} values={values} animate={false} />);
    expect(grid(b.container)).toEqual(first);
  });

  it("the 9 by 9 table scroller is focusable and named only while it overflows", () => {
    const sizes = { scrollWidth: 0, clientWidth: 0 };
    const saved = {
      scrollWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollWidth"),
      clientWidth: Object.getOwnPropertyDescriptor(HTMLElement.prototype, "clientWidth"),
    };
    Object.defineProperty(HTMLElement.prototype, "scrollWidth", { configurable: true, get: () => sizes.scrollWidth });
    Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get: () => sizes.clientWidth });
    try {
      sizes.scrollWidth = 600;
      sizes.clientWidth = 300;
      const { container, unmount } = render(<See241 step={0} values={values} />);
      const scroller = container.querySelector(".matrix-scroll");
      expect(scroller).toHaveAttribute("tabindex", "0");
      expect(scroller).toHaveAttribute("role", "group");
      expect(scroller).toHaveAttribute("aria-label", `${CAPTION[0]} (scrolls sideways)`);
      unmount();
      sizes.scrollWidth = 300;
      const fit = render(<See241 step={0} values={values} />);
      expect(fit.container.querySelector(".matrix-scroll")).not.toHaveAttribute("tabindex");
      expect(fit.container.querySelector(".matrix-scroll")).not.toHaveAttribute("role");
    } finally {
      for (const [k, d] of Object.entries(saved)) {
        if (d) Object.defineProperty(HTMLElement.prototype, k, d);
        else delete HTMLElement.prototype[k];
      }
    }
  });

  it("SeeIt walks all six steps with Next, shows each caption filled, and the matrix follows", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See241} values={values} label="Dense vectors from one-hot: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(caption(fig)).toBe(CAPTION[i]);
      expect(grid(fig)).toEqual(GRID[i]);
      captions.push(fig.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) {
      expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
      expect(c.length).toBeGreaterThan(10);
    }
    expect(captions[0]).toBe("The text has 12 tokens and 9 distinct words, so each word gets a vector of 9 entries with a single 1.");
    expect(captions[1]).toBe("Multiply cat and in position by position: every product is 0, so the dot product is 0 and the cosine is 0.");
    expect(captions[2]).toBe("Describe man and woman by Gender and Age: man is [1, 7] and woman is [9, 7].");
    expect(captions[3]).toBe("Subtract and square each feature: 64 plus 0 is 64, and its square root is the distance 8.");
    expect(captions[4]).toBe("Take the dot product 58, divide by the lengths 7.0711 and 11.4018, and the cosine is 0.7194.");
    expect(captions[5]).toBe("Count the table: 50,000 words times 300 numbers is 15,000,000 entries, and each word keeps only 300 of them.");
  });

  it("SeeIt: Back is disabled on the first step; the arrow keys step back and forward", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See241} values={values} label="Dense vectors from one-hot: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(caption(fig)).toBe(CAPTION[2]);
    await user.keyboard("{ArrowLeft}");
    expect(caption(fig)).toBe(CAPTION[1]);
  });

  it("every printed cell at every step is a real number: whole counts print plain (0 and 1 are counts, not rounded reals), derived values at 4 dp", () => {
    for (let step = 0; step < 6; step++) {
      const { container, unmount } = render(<See241 step={step} values={values} />);
      for (const td of container.querySelectorAll("tbody td")) {
        expect(td.textContent.trim().replace(/^Marked /, ""), `step ${step}`).toMatch(/^-?(\d{1,3}(,\d{3})*|\d+\.\d{4})$/);
      }
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|null|Infinity|\{\{/);
      unmount();
    }
    const four = render(<See241 step={4} values={values} />);
    expect(four.container.querySelector("caption").textContent).toBe("Dot product 58, lengths 7.0711 and 11.4018, cosine 0.7194");
  });

  it("the See figure text carries no slide, lecture, class-material or sample-exam wording", () => {
    const { container } = render(<See241 step={5} values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });
});

pointerAnnounceSuite(() => render(<Intuition241 values={values} />));
emptyDraftSuite(() => render(<Intuition241 values={values} />));
