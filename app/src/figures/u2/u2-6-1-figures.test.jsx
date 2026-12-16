// 2.6.1 figures through their real components: Intuition (two word pickers, neighbour table, cosine bar, verdict, live summary) and See (count table with step marks, cosine bars at the end).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { EXAM_REF, SLIDE_REF } from "../../../../tests/lib/patterns.js";
import { subject } from "../../../../js/units/u2/text/u2-6-1.js";
import { bind } from "../../subjects/u2-6-1.js";
import { BLANK_TEXT, PLAIN_NAME, notReal } from "../../test/figure-numbers.js";
import Intuition261 from "./u2-6-1-intuition.jsx";
import See261 from "./u2-6-1-see.jsx";

const { values } = bind(subject);
const SEE_STEPS = subject.seeIt.steps;
const ROOT = process.cwd();

// Independent reference cosine from the raw count matrix (plain Math, no js/core).
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const cosRef = (a, b) => dot(a, b) / (Math.sqrt(dot(a, a)) * Math.sqrt(dot(b, b)));
const idx = (w, vocab = values.vocab) => vocab.indexOf(w);
const print4 = (x) => x.toFixed(4);

const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const resultText = (c) => c.querySelector(".u261-result").textContent;
const firstRow = (c) => c.querySelector("table.u261-map tbody tr").querySelector("th").textContent;
const secondRow = (c) => c.querySelectorAll("table.u261-map tbody tr")[1].querySelector("th").textContent;
const picker = (name) => screen.getByRole("group", { name });
const radioIn = (group, word) => within(picker(group)).getByRole("radio", { name: word });

let errorSpy;
let warnSpy;
beforeEach(() => {
  errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
  warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  expect(errorSpy).not.toHaveBeenCalled();
  expect(warnSpy).not.toHaveBeenCalled();
  errorSpy.mockRestore();
  warnSpy.mockRestore();
});

describe("Intuition figure: two word pickers", () => {
  it("renders with no console errors or warnings, using the real bind() values", () => {
    render(<Intuition261 values={values} />);
    expect(screen.getByRole("group", { name: "Compare the neighbours of two words" })).toBeInTheDocument();
  });

  it("the first group is labelled First word and the second Second word, each a native radio group of five words", () => {
    render(<Intuition261 values={values} />);
    for (const group of ["First word", "Second word"]) {
      const radios = within(picker(group)).getAllByRole("radio");
      expect(radios.map((r) => r.parentElement.textContent)).toEqual(["the", "cat", "drinks", "milk", "dog"]);
    }
  });

  it("defaults are cat and dog: the table shows their rows, the cosine is 1.0000 and the verdict says the rows point the same way", () => {
    const { container } = render(<Intuition261 values={values} />);
    expect(radioIn("First word", "cat")).toBeChecked();
    expect(radioIn("Second word", "dog")).toBeChecked();
    expect(firstRow(container)).toBe("cat");
    expect(secondRow(container)).toBe("dog");
    expect(resultText(container)).toBe("Cosine 1.0000: the rows point the same way.");
    expect(liveText()).toBe("cat and dog: shared neighbours: the, drinks. Cosine 1.0000, the rows point the same way.");
  });

  it("the cosine shown for cat and dog is 1.0000, never NaN and never a raw float", () => {
    const { container } = render(<Intuition261 values={values} />);
    const val = container.querySelector(".u261-val").textContent;
    expect(val).toBe("1.0000");
    expect(container.textContent).not.toMatch(/NaN|undefined|0\.9999999/);
  });

  it("every picker changes a printed value: each word in each group moves the row header and the printed cosine", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition261 values={values} />);
    for (const group of ["First word", "Second word"]) {
      for (const word of values.vocab) {
        await user.click(radioIn(group, word));
        const a = values.vocab.indexOf(group === "First word" ? word : firstRow(container));
        const b = values.vocab.indexOf(group === "Second word" ? word : secondRow(container));
        expect(radioIn(group, word)).toBeChecked();
        const want = print4(cosRef(values.M[a], values.M[b]));
        expect(container.querySelector(".u261-val").textContent).toBe(want);
        expect(resultText(container)).toContain(`Cosine ${want}`);
      }
    }
  });

  it("the cosine of cat and milk prints 0.7071 and the verdict says the rows overlap partly", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition261 values={values} />);
    await user.click(radioIn("Second word", "milk"));
    expect(container.querySelector(".u261-val").textContent).toBe("0.7071");
    expect(resultText(container)).toBe("Cosine 0.7071: the rows overlap partly.");
    expect(liveText()).toBe("cat and milk: shared neighbours: drinks. Cosine 0.7071, the rows overlap partly.");
  });

  it("the cosine of the and cat (no shared neighbour) prints 0.0000 and says no neighbour in common", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition261 values={values} />);
    await user.click(radioIn("First word", "the"));
    await user.click(radioIn("Second word", "dog"));
    expect(resultText(container)).toBe("Cosine 0.0000: no neighbour in common.");
    expect(liveText()).toContain("no shared neighbours");
  });

  it("choosing the same word twice says so, with cosine 1.0000", async () => {
    const user = userEvent.setup();
    render(<Intuition261 values={values} />);
    await user.click(radioIn("Second word", "cat"));
    expect(liveText()).toBe("cat with itself: shared neighbours: the, drinks. Cosine 1.0000, the rows point the same way.");
  });

  it("every printed number is a real number string for every pair of words, and every radio has a plain name", () => {
    const { container } = render(<Intuition261 values={values} />);
    for (const el of screen.getAllByRole("radio")) expect(el).toHaveAccessibleName(PLAIN_NAME);
    for (const a of values.vocab) {
      fireEvent.click(radioIn("First word", a));
      for (const b of values.vocab) {
        fireEvent.click(radioIn("Second word", b));
        const where = `${a} and ${b}`;
        expect(notReal(container, ".u261-val"), where).toEqual([]);
        expect(notReal(container, "table.u261-map tbody td"), where).toEqual([]);
        expect(container.textContent, where).not.toMatch(BLANK_TEXT);
        expect(liveText(), where).not.toMatch(/NaN|undefined|null|Infinity/);
      }
    }
  });

  it("an all-zero row prints undefined, never NaN, and the verdict names the zero row", () => {
    // A corpus where ghost never occurs next to anything: its row and column are zeros.
    const vocab = [...values.vocab, "ghost"];
    const M = [...values.M.map((r) => [...r, 0]), vocab.map(() => 0)];
    const zero = { ...values, vocab, M };
    const { container } = render(<Intuition261 values={zero} />);
    // Pick ghost as the first word.
    return userEvent.setup().click(radioIn("First word", "ghost")).then(() => {
      expect(container.querySelector(".u261-val").textContent).toBe("undefined");
      expect(resultText(container)).toBe("Cosine undefined: undefined: one row is all zeros.");
      expect(container.querySelector(".u261-fill")).toBeNull();
      expect(container.textContent).not.toMatch(/NaN/);
    });
  });

  it("the neighbour table is a real table with a scoped header row, a scoped row header, a sr-only corner and no empty cell", () => {
    const { container } = render(<Intuition261 values={values} />);
    const table = container.querySelector("table.u261-map");
    expect(table).toBeInTheDocument();
    expect(table.querySelector("caption").textContent).toBe("Neighbour counts, window 1: one row per chosen word, one column per neighbour");
    const headers = [...table.querySelectorAll("thead th")];
    expect(headers.map((th) => th.getAttribute("scope"))).toEqual(["col", "col", "col", "col", "col", "col"]);
    expect(headers[0].querySelector(".sr-only").textContent).toBe("Word");
    expect(table.querySelectorAll("tbody th[scope='row']")).toHaveLength(2);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("shared columns carry a printed word and an outline, not colour alone", () => {
    const { container } = render(<Intuition261 values={values} />);
    const marks = [...container.querySelectorAll("thead .u261-mark")].map((m) => m.parentElement.textContent);
    expect(marks).toEqual(["theshared", "drinksshared"]);
    expect([...container.querySelectorAll("td[data-shared]")]).toHaveLength(4);
  });

  it("the scroll region is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition261 values={values} />);
    const scroller = container.querySelector(".u261-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
    expect(scroller).not.toHaveAttribute("aria-label");
  });

  it("the cosine bar is a hidden SVG with a printed number beside it", () => {
    const { container } = render(<Intuition261 values={values} />);
    expect(container.querySelector(".u261-svg")).toHaveAttribute("aria-hidden", "true");
    // Bar width is the raw scale value (0.9999999999999998 maps to 99.99999999999998); the printed number is the check.
    expect(Number(container.querySelector(".u261-fill").getAttribute("width"))).toBeCloseTo(100, 9);
  });

  it("keyboard: arrow keys move through the radio group and the table follows", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition261 values={values} />);
    radioIn("First word", "cat").focus();
    await user.keyboard("{ArrowRight}");
    expect(radioIn("First word", "drinks")).toBeChecked();
    expect(firstRow(container)).toBe("drinks");
    expect(liveText()).toContain("drinks and dog");
  });

  it("the live summary is polite and atomic", () => {
    render(<Intuition261 values={values} />);
    const live = document.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live).toHaveClass("sr-only");
  });

  it("no SLIDE or EXAM wording in the rendered figure text", () => {
    const { container } = render(<Intuition261 values={values} />);
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });
});

describe("See figure: count table walked by the SeeIt stepper", () => {
  const MARKED = [["cat"], ["cat", "dog"], ["cat", "dog"], ["cat", "dog", "milk"]];

  it.each([0, 1, 2, 3])("step %i renders with no console errors and marks the expected rows", (s) => {
    const { container, unmount } = render(<See261 step={s} values={values} animate={false} />);
    const marked = [...container.querySelectorAll("tbody th[data-on]")].map((th) => th.childNodes[0].textContent);
    expect([...marked].sort()).toEqual([...MARKED[s]].sort());
    for (const w of MARKED[s]) {
      const th = [...container.querySelectorAll("tbody th")].find((x) => x.childNodes[0].textContent === w);
      expect(th.querySelector(".u261-mark").textContent).toBe("reading");
    }
    unmount();
  });

  it("shared columns appear only from step 2, marked with the printed word shared on the and drinks", () => {
    const before = render(<See261 step={1} values={values} animate={false} />);
    expect(before.container.querySelectorAll("thead .u261-mark")).toHaveLength(0);
    before.unmount();

    const { container } = render(<See261 step={2} values={values} animate={false} />);
    const marks = [...container.querySelectorAll("thead th")].filter((th) => th.querySelector(".u261-mark")).map((th) => th.childNodes[0].textContent);
    expect(marks).toEqual(["the", "drinks"]);
  });

  it("at step 3 the two cosine bars appear with printed values 1.0000 and 0.7071", () => {
    const { container } = render(<See261 step={3} values={values} animate={false} />);
    const bars = [...container.querySelectorAll(".u261-strip .u261-bar")];
    expect(bars.map((b) => b.querySelector(".u261-name").textContent)).toEqual(["cat and dog", "cat and milk"]);
    expect(bars.map((b) => b.querySelector(".u261-val").textContent)).toEqual(["1.0000", "0.7071"]);
  });

  it("no cosine bars at steps 0 to 2", () => {
    for (const s of [0, 1, 2]) {
      const { container, unmount } = render(<See261 step={s} values={values} animate={false} />);
      expect(container.querySelector(".u261-strip")).toBeNull();
      unmount();
    }
  });

  it("animate=false shows the same end state as animate=true (the figure has no motion to switch off)", () => {
    const a = render(<See261 step={3} values={values} animate={false} />);
    const off = a.container.innerHTML;
    a.unmount();
    const b = render(<See261 step={3} values={values} animate />);
    expect(b.container.innerHTML).toBe(off);
  });

  it("the stylesheet has no transitions or animations, so reduced motion has nothing to remove", () => {
    const css = readFileSync(join(ROOT, "app/src/figures/u2/u2-6-1-intuition.css"), "utf8");
    // Comments may mention the word; the test looks for the declarations only.
    expect(css).not.toMatch(/(^|[;{\s])(transition|animation)(-[a-z-]+)?\s*:/m);
  });

  it("the See table is labelled, with the same corner word and scoped headers", () => {
    const { container } = render(<See261 step={0} values={values} animate={false} />);
    expect(container.querySelector("caption").textContent).toBe("Neighbour counts, window 1: one row per word, one column per neighbour");
    expect(container.querySelector("thead th .sr-only").textContent).toBe("Word");
    for (const td of container.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
    expect(container.querySelector(".u261-scroll")).not.toHaveAttribute("tabindex");
  });

  it("a ring marks only cells with a count above zero: the milk row is not ringed on a 0 cell at step 3", () => {
    const { container } = render(<See261 step={3} values={values} animate={false} />);
    const ringed = [...container.querySelectorAll("tbody td[data-shared]")];
    expect(ringed.length).toBeGreaterThan(0);
    expect(ringed.filter((td) => td.textContent === "0")).toHaveLength(0);
    for (const step of [2, 3]) {
      const r = render(<See261 step={step} values={values} animate={false} />);
      for (const td of r.container.querySelectorAll("tbody td[data-shared]")) expect(Number(td.textContent), `step ${step}`).toBeGreaterThan(0);
      r.unmount();
    }
  });

  it("every printed number at every step is a real number string", () => {
    for (let step = 0; step < 4; step++) {
      const { container, unmount } = render(<See261 step={step} values={values} animate={false} />);
      expect(notReal(container, "table.u261-map tbody td"), `step ${step}`).toEqual([]);
      expect(notReal(container, ".u261-val"), `step ${step}`).toEqual([]);
      expect(container.textContent, `step ${step}`).not.toMatch(BLANK_TEXT);
      unmount();
    }
  });

  it("the See figure text carries no SLIDE or EXAM wording at any step", () => {
    for (const s of [0, 3]) {
      const { container, unmount } = render(<See261 step={s} values={values} animate={false} />);
      expect(container.textContent).not.toMatch(SLIDE_REF);
      expect(container.textContent).not.toMatch(EXAM_REF);
      unmount();
    }
  });
});

describe("See figure through SeeIt: Next, Back and captions", () => {
  it("walks all four captions filled with real numbers, Back disabled on step 1, and the counter follows", async () => {
    const user = userEvent.setup();
    const { container } = render(<SeeIt steps={SEE_STEPS} Figure={See261} values={values} label="Distributional hypothesis: step by step" />);
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    expect(container.textContent).toContain("cat gets [the 1, drinks 1]");

    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    expect(container.textContent).toContain("cat and dog score 1.0000, cat and milk score 0.7071.");
    expect(container.textContent).not.toMatch(/\{\{|NaN|undefined/);
  });

  it("the arrow keys step the figure and Back returns; step 4 shows the cosine bars", async () => {
    const user = userEvent.setup();
    const { container } = render(<SeeIt steps={SEE_STEPS} Figure={See261} values={values} label="Distributional hypothesis: step by step" />);
    screen.getByRole("button", { name: "Next" }).focus();
    await user.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(container.querySelector(".u261-strip")).not.toBeNull();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument();
    expect(container.querySelector(".u261-strip")).toBeNull();
  });
});
