// 2.2.3 figures through their real components: Intuition (k slider, number box, live summary) and See (Matrix in SeeIt).
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { emptyDraftSuite } from "../../test/emptyDraft.js";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u2/text/u2-2-3.js";
import { bind } from "../../subjects/u2-2-3.js";
import Intuition223 from "./u2-2-3-intuition.jsx";
import See223 from "./u2-2-3-see.jsx";
import { BLANK_TEXT, PLAIN_NAME, REAL_NUMBER, notReal, numberProblems, plainText } from "../../test/figure-numbers.js";
import { refHits } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const slider = () => screen.getByRole("slider", { name: /Amount added to each count/ });
const number = () => screen.getByRole("spinbutton", { name: "Amount k as a number" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const barVals = () => [...document.querySelectorAll(".u223-vals > span:first-child")].map((el) => el.textContent);
const sums = () => [...document.querySelectorAll(".u223-sums span")].map((el) => el.textContent);

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

describe("Intuition figure: k slider and number box", () => {
  it("renders with the slider and number box named, starting at k = 0.1 (the add-k value)", () => {
    render(<Intuition223 values={values} />);
    expect(slider()).toHaveAttribute("type", "range");
    expect(slider()).toHaveValue("0.1");
    expect(number()).toHaveValue(0.1);
    expect(screen.getByRole("group", { name: "Smoothed probabilities against the amount k" })).toBeInTheDocument();
  });

  it("prints the add-k row: like 0.6000, love 0.3143, AI 0.0286, unsmoothed tick and never-seen labels", () => {
    render(<Intuition223 values={values} />);
    expect(barVals()).toEqual(["0.0286", "0.6000", "0.0286", "0.0286", "0.3143"]);
    expect(document.querySelectorAll(".u223-was")).toHaveLength(5);
    expect([...document.querySelectorAll(".u223-was")].map((el) => el.textContent)).toEqual([
      "no smoothing 0.0000",
      "no smoothing 0.6667",
      "no smoothing 0.0000",
      "no smoothing 0.0000",
      "no smoothing 0.3333",
    ]);
    expect(screen.getAllByText("never seen")).toHaveLength(3);
    expect(screen.getByText("seen 2×")).toBeInTheDocument();
    expect(screen.getByText("seen 1×")).toBeInTheDocument();
  });

  it("prints the row sum 1.0000 and the mass given to never-seen words 0.0857 at k = 0.1", () => {
    render(<Intuition223 values={values} />);
    expect(sums()).toEqual(["Row sum 1.0000", "Given to never-seen words 0.0857"]);
  });

  it("moving the slider changes the printed row; the number box follows", () => {
    render(<Intuition223 values={values} />);
    fireEvent.change(slider(), { target: { value: "0.5" } });
    expect(number()).toHaveValue(0.5);
    // k = 0.5: (count + 0.5) / (3 + 5 x 0.5), recomputed from the pair counts.
    expect(barVals()).toEqual(values.pairCounts.map((c) => ((c + 0.5) / 5.5).toFixed(4)));
    expect(sums()[1]).toBe("Given to never-seen words 0.2727");
  });

  it("k = 1 prints the Laplace row; k = 0 prints the unsmoothed row", () => {
    render(<Intuition223 values={values} />);
    fireEvent.change(slider(), { target: { value: "1" } });
    expect(barVals()).toEqual(["0.1250", "0.3750", "0.1250", "0.1250", "0.2500"]);
    fireEvent.change(slider(), { target: { value: "0" } });
    expect(barVals()).toEqual(["0.0000", "0.6667", "0.0000", "0.0000", "0.3333"]);
    expect(sums()[0]).toBe("Row sum 1.0000");
  });

  it("every input changes a printed value: the number box changes the bars too", () => {
    render(<Intuition223 values={values} />);
    const before = barVals();
    fireEvent.change(number(), { target: { value: "1" } });
    expect(barVals()).not.toEqual(before);
    expect(slider()).toHaveValue("1");
  });

  it("Shift with an arrow key moves k by 0.25 and clamps at 0 and 1", async () => {
    const user = userEvent.setup();
    render(<Intuition223 values={values} />);
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("0.35");
    expect(number()).toHaveValue(0.35);
    fireEvent.change(slider(), { target: { value: "0.9" } });
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("1");
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(slider()).toHaveValue("1");
    fireEvent.change(slider(), { target: { value: "0.1" } });
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(slider()).toHaveValue("0");
  });

  it("an off-grid entry shows role=alert and aria-invalid, and the last good value is kept", () => {
    render(<Intuition223 values={values} />);
    fireEvent.change(number(), { target: { value: "0.07" } });
    expect(screen.getByRole("alert")).toHaveTextContent("Use a number from 0 to 1 in steps of 0.05. The figure keeps the last good value.");
    expect(number()).toHaveAttribute("aria-invalid", "true");
    expect(number()).toHaveAccessibleDescription(/steps of 0.05/);
    expect(slider()).toHaveValue("0.1");
    expect(barVals()[1]).toBe("0.6000");
  });

  it("an out-of-range entry (1.5) alerts; an emptied box is mid-edit with no alert", () => {
    render(<Intuition223 values={values} />);
    fireEvent.change(number(), { target: { value: "1.5" } });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.change(number(), { target: { value: "" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(slider()).toHaveValue("0.1");
  });

  it("a valid grid value clears the alert and moves the figure", () => {
    render(<Intuition223 values={values} />);
    fireEvent.change(number(), { target: { value: "0.07" } });
    fireEvent.change(number(), { target: { value: "0.15" } });
    expect(screen.queryByRole("alert")).toBeNull();
    expect(number()).not.toHaveAttribute("aria-invalid");
    expect(slider()).toHaveValue("0.15");
  });

  it("the polite live region speaks the k value, the row and the never-seen mass on keyboard and typing", async () => {
    const user = userEvent.setup();
    render(<Intuition223 values={values} />);
    expect(liveText()).toContain("k 0.10");
    expect(liveText()).toContain("Given to never-seen words: 0.0857.");
    fireEvent.change(number(), { target: { value: "1" } });
    expect(liveText()).toContain("k 1.00");
    expect(liveText()).toContain("like 0.3750");
    expect(liveText()).toContain("Given to never-seen words: 0.3750.");
    slider().focus();
    await user.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    expect(liveText()).toContain("k 0.75");
  });

  it("during a pointer drag the live region waits for release, then speaks once", () => {
    render(<Intuition223 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.5" } });
    expect(liveText()).toContain("k 0.10");
    fireEvent.change(slider(), { target: { value: "0.7" } });
    expect(liveText()).toContain("k 0.10");
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("k 0.70");
  });

  it("a drag released outside the slider (window pointerup) updates the live region; pointercancel too", () => {
    render(<Intuition223 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.3" } });
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("k 0.30");
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.6" } });
    fireEvent.pointerCancel(window);
    expect(liveText()).toContain("k 0.60");
  });

  it("blurring the slider during a drag stays silent; the window losing focus updates the live region", () => {
    render(<Intuition223 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.4" } });
    fireEvent.blur(slider());
    expect(liveText()).toContain("k 0.10");
    fireEvent.blur(window);
    expect(liveText()).toContain("k 0.40");
  });

  it("a key press during a drag ends the drag and speaks", async () => {
    const user = userEvent.setup();
    render(<Intuition223 values={values} />);
    fireEvent.pointerDown(slider());
    fireEvent.change(slider(), { target: { value: "0.4" } });
    expect(liveText()).toContain("k 0.10");
    slider().focus();
    await user.keyboard("{Shift>}{ArrowRight}{/Shift}");
    expect(liveText()).toContain("k 0.65");
  });

  it("keyboard focus on the number box, then a mouse drag of the slider: silent until pointerup", () => {
    render(<Intuition223 values={values} />);
    number().focus();
    fireEvent.pointerDown(slider());
    fireEvent.blur(number()); // focus moves to the slider on mousedown
    slider().focus();
    const before = liveText();
    fireEvent.change(slider(), { target: { value: "0.5" } });
    fireEvent.change(slider(), { target: { value: "0.8" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(slider());
    expect(liveText()).toContain("k 0.80");
  });

  it("the slider has a plain accessible name (no spoken maths, no raw TeX) that still holds the visible label text", () => {
    render(<Intuition223 values={values} />);
    expect(slider()).toHaveAccessibleName("Amount added to each count, k");
    expect(slider()).toHaveAccessibleName(PLAIN_NAME);
    expect(number()).toHaveAccessibleName(PLAIN_NAME);
  });

  it("every printed number is a real number string at the start and after each control", () => {
    const { container } = render(<Intuition223 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u223-vals > span:first-child"), when).toEqual([]);
      for (const el of container.querySelectorAll(".u223-was")) expect(el.textContent, when).toMatch(/^no smoothing \d\.\d{4}$/);
      for (const el of container.querySelectorAll(".u223-sums span")) expect(el.textContent, when).toMatch(/^(Row sum|Given to never-seen words) \d\.\d{4}$/);
      expect(container.querySelector(".u223-name").textContent, when).toMatch(/k = \d\.\d\d$/);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const v of ["0", "0.05", "0.5", "1"]) {
      fireEvent.change(slider(), { target: { value: v } });
      check(`slider ${v}`);
    }
    for (const v of ["0.25", "0.75", "1"]) {
      fireEvent.change(number(), { target: { value: v } });
      check(`number ${v}`);
    }
  });

  it("no printed text carries slide, lecture or class-material wording", () => {
    const { container } = render(<Intuition223 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });

  it("meaning is printed in words: never-seen labels and the tick legend, not colour alone", () => {
    render(<Intuition223 values={values} />);
    expect(screen.getByText(/The tick on each bar marks the unsmoothed probability/)).toBeInTheDocument();
    expect(screen.getByText(/Shift with an arrow key moves by 0.25/)).toBeInTheDocument();
    const words = [...document.querySelectorAll(".u223-word")].map((el) => el.textContent);
    expect(words[0]).toMatch(/^I/);
    expect(words[3]).toMatch(/^AI/);
    expect(words[3]).toContain("never seen");
  });

  it("the bars are a labelled list and the SVG bars are hidden from assistive tech", () => {
    const { container } = render(<Intuition223 values={values} />);
    const list = screen.getByRole("list", { name: /Next word after I, k = 0.10/ });
    expect(within(list).getAllByRole("listitem")).toHaveLength(5);
    container.querySelectorAll("svg").forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });
});

describe("See figure: Matrix in SeeIt", () => {
  const seeAt = (step) => render(<See223 step={step} values={values} animate={false} />);
  const cellsOf = (row) => [...row.querySelectorAll("td")].map((td) => td.textContent.trim());

  it("step 0 shows the Count row only, with a real table and sr-only corner text", () => {
    const { container } = seeAt(0);
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(container.querySelector("caption").textContent).toBe("Counts after the history I");
    const headers = [...container.querySelectorAll("thead th")].map((th) => th.textContent);
    expect(headers).toEqual(["Measure", "I", "like", "NLP", "AI", "love"]);
    expect(container.querySelectorAll("thead th[scope='col']")).toHaveLength(6);
    const rows = [...container.querySelectorAll("tbody tr")];
    expect(rows).toHaveLength(1);
    expect(rows[0].querySelector("th").textContent).toBe("Count");
    expect(cellsOf(rows[0])).toEqual(["0", "2", "0", "0", "1"]);
  });

  it("step 1 adds Count + 1 with every cell, zeros included", () => {
    const { container } = seeAt(1);
    const rows = [...container.querySelectorAll("tbody tr")];
    expect(rows.map((r) => r.querySelector("th").textContent)).toEqual(["Count", "Count + 1"]);
    expect(cellsOf(rows[1])).toEqual(["1", "3", "1", "1", "2"]);
  });

  it("step 2 keeps the rows and changes the caption to total 3 + 5 = 8", () => {
    const { container } = seeAt(2);
    expect(container.querySelector("caption").textContent).toBe("Counts after the history I: total 3 + 5 = 8");
    expect(container.querySelectorAll("tbody tr")).toHaveLength(2);
  });

  it("step 3 adds the Probability row with 'count / 8 = value' and marks the AI cell in words", () => {
    const { container } = seeAt(3);
    const rows = [...container.querySelectorAll("tbody tr")];
    expect(rows).toHaveLength(3);
    expect(cellsOf(rows[2])).toEqual(["1 / 8 = 0.1250", "3 / 8 = 0.3750", "1 / 8 = 0.1250", "Marked 1 / 8 = 0.1250", "2 / 8 = 0.2500"]);
    const marked = container.querySelector("td[data-highlight]");
    expect(marked.textContent).toContain("Marked");
    expect(marked.textContent).toContain("1 / 8 = 0.1250");
    expect(container.querySelectorAll("td[data-highlight]")).toHaveLength(1);
    expect(screen.queryByText("Row sum: 1.0000")).toBeNull();
  });

  it("step 4 shows the row sum 1.0000 below the table", () => {
    seeAt(4);
    expect(screen.getByText("Row sum: 1.0000")).toBeInTheDocument();
  });

  it("no empty td: every body cell carries text", () => {
    const { container } = seeAt(4);
    container.querySelectorAll("td").forEach((td) => expect(td.textContent.trim()).not.toBe(""));
  });

  it("SeeIt walks the five captions, filled with numbers, and the table follows each step", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See223} values={values} label="Smoothing for I" />);
    expect(screen.getByRole("figure", { name: "Smoothing for I" })).toBeInTheDocument();
    expect(screen.getByText(/Count the pairs that start with I: like 2 and love 1/)).toBeInTheDocument();
    const next = screen.getByRole("button", { name: /next/i });
    await user.click(next);
    expect(screen.getByText(/Add 1 to every count, the zeros too: like becomes 3, love 2 and AI 1/)).toBeInTheDocument();
    await user.click(next);
    expect(screen.getByText(/grows by 5 to 8/)).toBeInTheDocument();
    await user.click(next);
    expect(screen.getByText(/like 0.3750, love 0.2500 and AI, never seen, 0.1250/)).toBeInTheDocument();
    await user.click(next);
    expect(screen.getByText(/Add the row up: 1.0000/)).toBeInTheDocument();
    expect(next).toHaveAttribute("aria-disabled", "true");
  });
});

describe("See figure: five-stage Flow over the row table", () => {
  const STAGES = ["Count", "Add 1", "Total + V", "Divide", "Row sum"];
  const ROW_LABEL = /^(word|count|\+ 1|count \+ 1|÷ 8|share|I|like|NLP|AI|love)$/; // headers and row names, not numbers
  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);

  it("is a named group with the five boxes left to right, one per step", () => {
    const first = render(<See223 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Laplace smoothing of one row, five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
    first.unmount();
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See223 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      unmount();
    }
  });

  it("each box holds its live numbers once reached: counts, counts + 1, the total, the shares, the row sum", () => {
    render(<See223 step={4} values={values} animate={false} />);
    expect(cells("count")).toEqual(["word", "I", "like", "NLP", "AI", "love", "count", "0", "2", "0", "0", "1"]);
    expect(cells("plus")).toEqual(["word", "I", "like", "NLP", "AI", "love", "count", "0", "2", "0", "0", "1", "+ 1", "1", "3", "1", "1", "2"]);
    expect(node("total").textContent).toContain("3 + 5 = 8");
    expect(cells("divide")).toEqual(["word", "I", "like", "NLP", "AI", "love", "count + 1", "1", "3", "1", "1", "2", "÷ 8", "0.1250", "0.3750", "0.1250", "0.1250", "0.2500"]);
    expect(cells("sum").slice(-5)).toEqual(["0.1250", "0.3750", "0.1250", "0.1250", "0.2500"]);
    expect(node("sum").textContent).toContain("sum = 1.0000");
  });

  it("a box shows its operation until its step, then its result; no numbers sit in a box before its step", () => {
    const OPS = ["pairs after the history", "+1 on every count", "history count + V", "new count / total", "add the shares"];
    const OUTS = ["3 pairs start with I", "every count + 1", "3 + 5 = 8", "unseen word: 0.1250", "sum = 1.0000"];
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See223 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      for (const [i, id] of ["count", "plus", "total", "divide", "sum"].entries()) {
        if (s < i) expect(node(id).querySelector(".flow-grid, .flow-line"), `${id} at ${s}`).toBeNull();
      }
      unmount();
    }
  });

  it("the four packet labels carry live sizes and light with the box they feed", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See223 step={s} values={values} animate={false} />);
      const packets = [...document.querySelectorAll(".flow-packet")];
      expect(packets.map((p) => p.textContent)).toEqual(["counts [1 × 5]", "counts + 1 [1 × 5]", "total 8", "shares [1 × 5]"]);
      expect(packets.filter((p) => p.hasAttribute("data-active")).length, `step ${s}`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("every printed number is real at every step, and no placeholder leaks", () => {
    for (let s = 0; s < 5; s += 1) {
      const { container, unmount } = render(<See223 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      const texts = [...container.querySelectorAll(".flow-cell")].map((c) => c.textContent);
      expect(texts.filter((t) => !ROW_LABEL.test(t) && !REAL_NUMBER.test(t)), `step ${s}`).toEqual([]);
      unmount();
    }
  });

  it("changing a count changes the shown counts, the total and the shares", () => {
    const moved = bind({ ...subject, data: { ...subject.data, bigram: { ...subject.data.bigram, sentences: ["I like NLP", "I like AI", "I like NLP"], words: ["like", "nlp", "ai"] } } }).values;
    render(<See223 step={4} values={moved} animate={false} />);
    expect(cells("count").slice(5)).toEqual(["count", "0", "3", "0", "0"]);
    expect(cells("divide")).not.toEqual(["word", "I", "like", "NLP", "AI", "love", "count + 1", "1", "3", "1", "1", "2", "÷ 8", "0.1250", "0.3750", "0.1250", "0.1250", "0.2500"]);
  });

  it("opening a box shows a dialog with live maths; Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See223 step={2} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Total \+ V/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Total + V" }).textContent).toContain("3 + 5 = 8");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 5; step += 1) {
      const { container, unmount } = render(<See223 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition223 values={values} />));
emptyDraftSuite(() => render(<Intuition223 values={values} />));
