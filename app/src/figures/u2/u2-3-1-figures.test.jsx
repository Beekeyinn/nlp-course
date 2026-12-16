// 2.3.1 figures through their real components: Intuition (document box, reverse and reset, counts table, live summary) and See (four-step Matrix tables in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BLANK_TEXT, REAL_NUMBER, notReal, plainText } from "../../test/figure-numbers.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { SLIDE_REF, EXAM_REF } from "../../../../tests/lib/patterns.js";
import { bind } from "../../subjects/u2-3-1.js";
import { subject } from "../../../../js/units/u2/text/u2-3-1.js";
import Intuition231 from "./u2-3-1-intuition.jsx";
import See231 from "./u2-3-1-see.jsx";

const { values } = bind(subject);
const DOC = "I like NLP I like Python NLP is fun";
const docBox = () => screen.getByRole("textbox", { name: "Document" });
const reverseBtn = () => screen.getByRole("button", { name: "Reverse the word order" });
const resetBtn = () => screen.getByRole("button", { name: "Reset to the example" });
const liveText = (c) => c.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const table = (c) => c.querySelector("table.u231-table");
// Body rows as [word, count, term frequency text] from the printed table.
const bodyRows = (c) =>
  within(table(c))
    .getAllByRole("row")
    .slice(1, -1)
    .map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));
const totalRow = (c) => [...table(c).querySelectorAll("tfoot th, tfoot td")].map((cell) => cell.textContent);
const chips = (c) => [...c.querySelectorAll("ol.u231-words li")].map((li) => li.textContent);

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intuition figure: document box and counts table", () => {
  it("the group is named, the document box is labelled and starts at the worked document, and the box caps at 100 characters", () => {
    render(<Intuition231 values={values} />);
    expect(screen.getByRole("group", { name: "Bag of words and term frequency of a document" })).toBeInTheDocument();
    expect(docBox()).toHaveValue(DOC);
    expect(docBox()).toHaveAttribute("maxlength", "100");
    expect(docBox()).toHaveAccessibleDescription(/Words are letters and digits/);
  });

  it("initial table: six distinct rows with counts 2,2,2,1,1,1 and TF 0.2222 x3 then 0.1111 x3", () => {
    const { container } = render(<Intuition231 values={values} />);
    expect(bodyRows(container)).toEqual([
      ["I", "2", "0.2222"],
      ["like", "2", "0.2222"],
      ["NLP", "2", "0.2222"],
      ["Python", "1", "0.1111"],
      ["is", "1", "0.1111"],
      ["fun", "1", "0.1111"],
    ]);
    expect(totalRow(container)).toEqual(["Total", "9", "1.0000"]);
  });

  it("the word chips list all nine words in document order, and the summary reports 9 words and 6 distinct", () => {
    const { container } = render(<Intuition231 values={values} />);
    expect(chips(container)).toEqual(["I", "like", "NLP", "I", "like", "Python", "NLP", "is", "fun"]);
    expect(liveText(container)).toBe("9 words, 6 distinct. The counts add up to 9 and the term frequencies add up to 1.0000.");
  });

  it("the table has real headers: col th for Word, Count, Term frequency; row th for each word; a sr-only caption", () => {
    const { container } = render(<Intuition231 values={values} />);
    const t = table(container);
    expect(t.querySelector("caption")).toHaveClass("sr-only");
    const heads = [...t.querySelectorAll("thead th")];
    expect(heads.map((h) => h.textContent)).toEqual(["Word", "Count", "Term frequency"]);
    heads.forEach((h) => expect(h).toHaveAttribute("scope", "col"));
    t.querySelectorAll("tbody th").forEach((h) => expect(h).toHaveAttribute("scope", "row"));
    expect(t.querySelector("tfoot th")).toHaveAttribute("scope", "row");
  });

  it("no empty td and no empty cell in the table, and the bar graphic is hidden from assistive tech", () => {
    const { container } = render(<Intuition231 values={values} />);
    const cells = [...table(container).querySelectorAll("td")];
    cells.forEach((td) => expect(td.textContent.trim()).not.toBe(""));
    table(container)
      .querySelectorAll("svg.u231-svg")
      .forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });

  it("no scroll region in this figure: nothing in it is focusable apart from the controls", () => {
    const { container } = render(<Intuition231 values={values} />);
    const focusable = [...container.querySelectorAll("[tabindex]")];
    expect(focusable).toHaveLength(0);
  });

  it("the printed numbers are raw integers for counts (9 not 9.0000) and 4-decimal shares", () => {
    const { container } = render(<Intuition231 values={values} />);
    const text = container.textContent;
    expect(text).not.toMatch(/\b9\.0000\b|\b2\.0000\b|\b1\.0000 words/);
    expect(bodyRows(container)[0][1]).toBe("2");
    expect(bodyRows(container)[0][2]).toBe("0.2222");
  });

  it("typing changes the document: a new word count, slots and the summary follow the keystrokes", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    await user.clear(docBox());
    await user.type(docBox(), "cat cat dog");
    expect(bodyRows(container)).toEqual([
      ["cat", "2", "0.6667"],
      ["dog", "1", "0.3333"],
    ]);
    expect(totalRow(container)).toEqual(["Total", "3", "1.0000"]);
    fireEvent.blur(docBox());
    expect(liveText(container)).toBe("3 words, 2 distinct. The counts add up to 3 and the term frequencies add up to 1.0000.");
  });

  it("the spoken summary is a polite, atomic, screen-reader-only line; the printed copy is hidden from AT so it is not read twice", () => {
    const { container } = render(<Intuition231 values={values} />);
    const live = container.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live).toHaveClass("sr-only");
    const printed = container.querySelector(".u231-summary");
    expect(printed).toHaveAttribute("aria-hidden", "true");
    expect(printed.textContent).toBe(live.textContent);
  });

  describe("live region waits for a typing pause", () => {
    const pause = (ms) => act(() => vi.advanceTimersByTime(ms));

    it("keystrokes leave the spoken summary alone while the printed one follows at once; the pause speaks", () => {
      vi.useFakeTimers();
      try {
        const { container } = render(<Intuition231 values={values} />);
        const before = liveText(container);
        for (const v of ["a", "a b", "a b c"]) {
          fireEvent.change(docBox(), { target: { value: v } });
          pause(150);
          expect(liveText(container)).toBe(before);
        }
        expect(container.querySelector(".u231-summary").textContent).toContain("3 words, 3 distinct");
        pause(700);
        expect(liveText(container)).toBe("3 words, 3 distinct. The counts add up to 3 and the term frequencies add up to 1.0000.");
      } finally {
        vi.useRealTimers();
      }
    });

    it("uses the shared 650 ms pause, a keystroke restarts it, and unmount drops a pending summary", () => {
      vi.useFakeTimers();
      try {
        const { container, unmount } = render(<Intuition231 values={values} />);
        const before = liveText(container);
        fireEvent.change(docBox(), { target: { value: "a b" } });
        pause(400);
        fireEvent.change(docBox(), { target: { value: "a b c" } });
        pause(649);
        expect(liveText(container)).toBe(before);
        pause(1);
        expect(liveText(container)).toContain("3 words, 3 distinct");
        fireEvent.change(docBox(), { target: { value: "a" } });
        expect(vi.getTimerCount()).toBe(1);
        unmount();
        expect(vi.getTimerCount()).toBe(0);
      } finally {
        vi.useRealTimers();
      }
    });

    it("blur and Enter speak at once", () => {
      vi.useFakeTimers();
      try {
        const { container } = render(<Intuition231 values={values} />);
        fireEvent.change(docBox(), { target: { value: "x y" } });
        expect(liveText(container)).toContain("9 words");
        fireEvent.keyDown(docBox(), { key: "Enter" });
        expect(liveText(container)).toContain("2 words");
        fireEvent.change(docBox(), { target: { value: "x y z" } });
        fireEvent.blur(docBox());
        expect(liveText(container)).toContain("3 words");
      } finally {
        vi.useRealTimers();
      }
    });
  });

  it("every printed number is a real number string at the start and after each edit and button", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u231-table td .u231-n, .u231-table td.u231-n"), when).toEqual([]);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const v of ["cat cat dog", "a", "one two three four five six seven", "hi hi hi hi"]) {
      fireEvent.change(docBox(), { target: { value: v } });
      check(v);
    }
    await user.click(reverseBtn());
    check("reversed");
    await user.click(resetBtn());
    check("reset");
  });

  it("an empty box shows the empty message, removes the table and disables reverse; no alert appears", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    await user.clear(docBox());
    fireEvent.blur(docBox());
    expect(table(container)).toBeNull();
    expect(container.querySelector("ol.u231-words")).toBeNull();
    expect(liveText(container)).toBe("No words yet. Type a document to see its counts.");
    expect(reverseBtn()).toBeDisabled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("punctuation only counts as no words: the empty message shows and there is no alert", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    await user.clear(docBox());
    await user.type(docBox(), "...,!");
    fireEvent.blur(docBox());
    expect(table(container)).toBeNull();
    expect(liveText(container)).toBe("No words yet. Type a document to see its counts.");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("a single word reads in the singular: 1 word, 1 distinct", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    await user.clear(docBox());
    await user.type(docBox(), "hello");
    fireEvent.blur(docBox());
    expect(liveText(container)).toBe("1 word, 1 distinct. The counts add up to 1 and the term frequencies add up to 1.0000.");
    expect(bodyRows(container)).toEqual([["hello", "1", "1.0000"]]);
  });

  it("the reverse toggle is a real pressed button: aria-pressed flips, the heading and the chip order change", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    expect(reverseBtn()).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("Words in order")).toBeInTheDocument();
    await user.click(reverseBtn());
    expect(reverseBtn()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Words in reverse order")).toBeInTheDocument();
    expect(chips(container)).toEqual(["fun", "is", "NLP", "Python", "like", "I", "NLP", "like", "I"]);
    expect(liveText(container)).toContain("The word order is reversed and every count is unchanged.");
  });

  it("reversing keeps the counts and the TF values: the same table rows as before", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    const before = bodyRows(container);
    await user.click(reverseBtn());
    expect(bodyRows(container)).toEqual(before);
    expect(totalRow(container)).toEqual(["Total", "9", "1.0000"]);
  });

  it("reset restores the worked document, the order and the pressed state", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition231 values={values} />);
    await user.click(reverseBtn());
    await user.clear(docBox());
    await user.type(docBox(), "x y");
    await user.click(resetBtn());
    expect(docBox()).toHaveValue(DOC);
    expect(reverseBtn()).toHaveAttribute("aria-pressed", "false");
    expect(bodyRows(container)).toHaveLength(6);
    expect(liveText(container)).toBe("9 words, 6 distinct. The counts add up to 9 and the term frequencies add up to 1.0000.");
  });

  it("the figure's visible text carries no slide, lecture, class-material or sample-exam wording", async () => {
    const { container } = render(<Intuition231 values={values} />);
    const text = container.textContent;
    expect(text).not.toMatch(SLIDE_REF);
    expect(text).not.toMatch(EXAM_REF);
  });
});

describe("See figure: four Matrix steps in SeeIt", () => {
  const labelFor = "Bag of words and term frequency: step by step";
  const steps = subject.seeIt.steps;
  const renderSee = (props = {}) =>
    render(<SeeIt steps={steps} Figure={See231} values={values} label={labelFor} {...props} />);
  const caption = (c) => c.querySelector(".seeit-caption").textContent;
  const matrixOf = (c) => c.querySelector("table.matrix");
  const rowsOf = (c) =>
    within(matrixOf(c))
      .getAllByRole("row")
      .map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));

  it("step 0 shows the nine words in order under columns 1 to 9, with a named caption and a Row corner", () => {
    const { container } = renderSee();
    expect(matrixOf(container).querySelector("caption").textContent).toBe("The words of the document, in order");
    expect(rowsOf(container)[0]).toEqual(["Row", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    expect(rowsOf(container)[1]).toEqual(["Word", "I", "like", "NLP", "I", "like", "Python", "NLP", "is", "fun"]);
    expect(caption(container)).toBe("Split the document into its 9 words, in the order they stand.");
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
  });

  it("step 1 shows the six distinct words with their counts 2, 2, 2, 1, 1, 1", () => {
    const { container } = renderSee();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(matrixOf(container).querySelector("caption").textContent).toBe("Count of each distinct word");
    expect(rowsOf(container)[0]).toEqual(["Row", "I", "like", "NLP", "Python", "is", "fun"]);
    expect(rowsOf(container)[1]).toEqual(["Count", "2", "2", "2", "1", "1", "1"]);
    expect(caption(container)).toBe("Give each of the 6 distinct words a slot and count it: 2, 2, 2, 1, 1, 1.");
  });

  it("step 2 adds the TF row with the division shown: 2 / 9 = 0.2222 and 1 / 9 = 0.1111", () => {
    const { container } = renderSee();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(rowsOf(container)[2]).toEqual(["TF", "2 / 9 = 0.2222", "2 / 9 = 0.2222", "2 / 9 = 0.2222", "1 / 9 = 0.1111", "1 / 9 = 0.1111", "1 / 9 = 0.1111"]);
    expect(caption(container)).toBe("Divide each count by 9: a word seen 2 times gets 0.2222, a word seen once gets 0.1111.");
    expect(container.querySelector("td[data-highlight]")).toBeNull();
  });

  it("step 3 adds a Total column: counts total 9, TF totals 1.0000, and the TF total cell is marked by its word", () => {
    const { container } = renderSee();
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(rowsOf(container)[0]).toEqual(["Row", "I", "like", "NLP", "Python", "is", "fun", "Total"]);
    expect(rowsOf(container)[1]).toEqual(["Count", "2", "2", "2", "1", "1", "1", "9"]);
    // The marked cell prints its word before the value, so the word is the cue (not colour).
    expect(rowsOf(container)[2].at(-1)).toBe("Marked 1.0000");
    const marked = container.querySelector("td[data-highlight]");
    expect(marked).not.toBeNull();
    expect(marked.textContent).toContain("Marked");
    expect(marked.textContent).toContain("1.0000");
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(caption(container)).toBe("Check the totals: the counts add up to 9 and the TF values to 1.0000.");
  });

  it("Back and Next step through all four captions and the ends are aria-disabled, not disabled", () => {
    const { container } = renderSee();
    const back = screen.getByRole("button", { name: "Back" });
    const next = screen.getByRole("button", { name: "Next" });
    expect(back).toHaveAttribute("aria-disabled", "true");
    expect(back).not.toBeDisabled();
    fireEvent.click(next);
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    fireEvent.click(back);
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
    for (let i = 0; i < 6; i += 1) fireEvent.click(next);
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(caption(container)).toContain("Check the totals");
  });

  it("the arrow keys on the figure step forward and back", () => {
    renderSee();
    const fig = document.querySelector("figure.seeit");
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(screen.getByText("Step 2 of 4")).toBeInTheDocument();
    fireEvent.keyDown(fig, { key: "ArrowLeft" });
    expect(screen.getByText("Step 1 of 4")).toBeInTheDocument();
  });

  it("animate=false shows the end state directly with the Total column and the marked cell", () => {
    const { container } = render(<See231 step={3} animate={false} values={values} />);
    expect(rowsOf(container)[0]).toEqual(["Row", "I", "like", "NLP", "Python", "is", "fun", "Total"]);
    expect(container.querySelector("td[data-highlight]")).not.toBeNull();
  });

  it("reduced motion changes nothing in the static tables: step 3 reads the same", () => {
    setMedia("(prefers-reduced-motion)", true);
    try {
      const { container } = renderSee();
      for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole("button", { name: "Next" }));
      expect(rowsOf(container)[1]).toEqual(["Count", "2", "2", "2", "1", "1", "1", "9"]);
    } finally {
      setMedia("(prefers-reduced-motion)", false);
    }
  });

  it("the matrix scroller is not focusable or named while it fits (jsdom measures no overflow)", () => {
    const { container } = renderSee();
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
  });

  it("the matrix scroller becomes a named focusable group only while it overflows", () => {
    const widths = vi.spyOn(Element.prototype, "scrollWidth", "get").mockImplementation(function sw() {
      return this.classList.contains("matrix-scroll") ? 900 : 0;
    });
    const client = vi.spyOn(Element.prototype, "clientWidth", "get").mockImplementation(function cw() {
      return this.classList.contains("matrix-scroll") ? 300 : 0;
    });
    try {
      const { container } = renderSee();
      const scroller = container.querySelector(".matrix-scroll");
      expect(scroller).toHaveAttribute("tabindex", "0");
      expect(scroller).toHaveAttribute("role", "group");
      expect(scroller.getAttribute("aria-label")).toContain("(scrolls sideways)");
    } finally {
      widths.mockRestore();
      client.mockRestore();
    }
  });

  it("step tables have real headers and no empty cell; the printed text carries no slide or sample-exam wording", () => {
    const { container } = renderSee();
    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole("button", { name: "Next" }));
    matrixOf(container)
      .querySelectorAll("thead th")
      .forEach((th) => expect(th).toHaveAttribute("scope", "col"));
    matrixOf(container)
      .querySelectorAll("tbody th")
      .forEach((th) => expect(th).toHaveAttribute("scope", "row"));
    matrixOf(container)
      .querySelectorAll("td")
      .forEach((td) => expect(td.textContent.trim()).not.toBe(""));
    expect(container.textContent).not.toMatch(SLIDE_REF);
    expect(container.textContent).not.toMatch(EXAM_REF);
  });
});

describe("See figure: four-box Flow over the tables", () => {
  const STAGES = ["Words", "Count", "TF", "Check"];
  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const WORDS = ["I", "like", "NLP", "Python", "is", "fun"];

  it("is a named group with four boxes left to right, and the current box follows the step", () => {
    const first = render(<See231 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Bag of words to term frequency, four stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(4);
    first.unmount();
    for (let step = 0; step < 4; step += 1) {
      const { unmount } = render(<See231 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    const OPS = ["split the document", "one slot per word", "count / words", "add each row"];
    const OUTS = ["9 words", "6 slots", "counts / 9", "9 and 1.0000"];
    for (let step = 0; step < 4; step += 1) {
      const { unmount } = render(<See231 step={step} values={values} animate={false} />);
      expect(subs(), `step ${step}`).toEqual(OPS.map((op, i) => (step >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("the boxes hold the words, the counts, the TF and the totals once reached, and nothing before", () => {
    const { unmount } = render(<See231 step={0} values={values} animate={false} />);
    for (const id of ["count", "tf", "check"]) expect(node(id).querySelector(".flow-grid, .flow-line"), id).toBeNull();
    unmount();
    render(<See231 step={3} values={values} animate={false} />);
    expect(node("words").querySelector(".flow-line").textContent).toBe("I, like, NLP, I, like, Python, NLP, is, fun");
    expect(cells("count")).toEqual(["word", ...WORDS, "count", "2", "2", "2", "1", "1", "1"]);
    expect(cells("tf")).toEqual(["word", ...WORDS, "TF", "0.2222", "0.2222", "0.2222", "0.1111", "0.1111", "0.1111"]);
    expect([...node("check").querySelectorAll(".flow-line")].map((l) => l.textContent)).toEqual(["counts add to 9", "TF adds to 1.0000"]);
  });

  it("the three packet labels carry live sizes and the arrow into the current box lights", () => {
    for (let step = 0; step < 4; step += 1) {
      const { unmount } = render(<See231 step={step} values={values} animate={false} />);
      const packets = [...document.querySelectorAll(".flow-packet")];
      expect(packets.map((p) => p.textContent)).toEqual(["9 words", "counts [1 × 6]", "TF [1 × 6]"]);
      expect(packets.filter((p) => p.hasAttribute("data-active")).length, `step ${step}`).toBe(step === 0 ? 0 : 1);
      unmount();
    }
  });

  it("every grid cell that is not a label is a real number, at every step", () => {
    for (let step = 0; step < 4; step += 1) {
      const { container, unmount } = render(<See231 step={step} values={values} animate={false} />);
      const texts = [...container.querySelectorAll(".flow-cell")].map((c) => c.textContent);
      expect(texts.filter((t) => !["word", "count", "TF", ...WORDS].includes(t) && !REAL_NUMBER.test(t)), `step ${step}`).toEqual([]);
      unmount();
    }
  });

  it("a different document changes the words, the counts and the TF shown in the boxes", () => {
    const moved = bind({ ...subject, data: { ...subject.data, docs: ["to be or not to be"] } }).values;
    render(<See231 step={3} values={moved} animate={false} />);
    expect(node("words").querySelector(".flow-line").textContent).toBe("to, be, or, not, to, be");
    expect(cells("count")).toEqual(["word", "to", "be", "or", "not", "count", "2", "2", "1", "1"]);
    expect(cells("tf").slice(-4)).toEqual(["0.3333", "0.3333", "0.1667", "0.1667"]);
  });

  it("opening a box shows a dialog with live maths; Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See231 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /TF/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "TF" }).textContent).toContain("0.2222");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });
});

describe("render hygiene", () => {
  it("both figures render with the real bind() output and log no console errors or warnings", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      render(<Intuition231 values={values} />);
      render(<SeeIt steps={subject.seeIt.steps} Figure={See231} values={values} label="x" />);
      expect(err).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      err.mockRestore();
      warn.mockRestore();
    }
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 4; step += 1) {
      const { container, unmount } = render(<See231 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});
