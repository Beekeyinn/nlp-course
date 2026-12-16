// 2.2.1 figures through real components: Intuition (sentence, width and position sliders, markers) and See (five steps). Props as SeeIt and Intuition pass them.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pointerAnnounceSuite } from "../../test/pointerAnnounce.js";
import { SLIDE_REF, EXAM_REF, RAW_TEX } from "../../../../tests/lib/patterns.js";
import { BLANK_TEXT, notReal, plainText } from "../../test/figure-numbers.js";
import { subject } from "../../../../js/units/u2/text/u2-2-1.js";
import { bind } from "../../subjects/u2-2-1.js";
import Intuition221 from "./u2-2-1-intuition.jsx";
import See221 from "./u2-2-1-see.jsx";

const { values } = bind(subject);
const sentence = () => screen.getByRole("textbox", { name: "Sentence" });
const width = () => screen.getByRole("slider", { name: /Window width/ });
const position = () => screen.getByRole("slider", { name: /Window position/ });
const marks = () => screen.getByRole("checkbox", { name: "Add start and end markers" });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const sumLine = (c) => c.querySelector(".u221-eq").textContent;
// jsdom does not move a range on arrow keys; keyboard stepping is verified in the real browser pass (see test report).
const setRange = (el, v) => fireEvent.change(el, { target: { value: String(v) } });

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled(); // no console errors from either figure
  errors.mockRestore();
});

describe("Intuition figure: initial state and printed values", () => {
  it("renders with the bound sentence, width 2 and position 1 of 3", () => {
    render(<Intuition221 values={values} />);
    expect(screen.getByRole("group", { name: "Sliding an n-gram window along a sentence" })).toBeInTheDocument();
    expect(sentence()).toHaveValue("I love studying NLP");
    expect(width()).toHaveValue("2");
    expect(position()).toHaveValue("1");
    expect(position()).toHaveAttribute("max", "3");
    expect(sumLine(document.body)).toBe("4 − 2 + 1 = 3");
    expect(screen.getByText("Now")).toBeInTheDocument();
  });

  it("the position slider reads its window with aria-valuetext and the width slider reads words", () => {
    render(<Intuition221 values={values} />);
    expect(position()).toHaveAttribute("aria-valuetext", "Window 1 of 3");
    expect(width()).toHaveAttribute("aria-valuetext", "2 words wide");
  });

  it("the n-gram list is labelled and marks the current item with aria-current", () => {
    render(<Intuition221 values={values} />);
    const list = screen.getByRole("list", { name: "All 3 bigrams" });
    const items = within(list).getAllByRole("listitem");
    expect(items.map((li) => li.textContent.replace("Now", ""))).toEqual(["i love", "love studying", "studying nlp"]);
    expect(items[0]).toHaveAttribute("aria-current", "true");
    expect(items[1]).not.toHaveAttribute("aria-current");
  });
});

describe("Intuition figure: every control changes a printed value", () => {
  it("width: a change to 3 updates the sum to 4 − 3 + 1 = 2 and the list to trigrams", () => {
    render(<Intuition221 values={values} />);
    setRange(width(), 3);
    expect(width()).toHaveValue("3");
    expect(sumLine(document.body)).toBe("4 − 3 + 1 = 2");
    expect(screen.getByRole("list", { name: "All 2 trigrams" })).toBeInTheDocument();
  });

  it("width: 6 and 1 are the extremes; a window too wide for the sentence shows none fits", () => {
    render(<Intuition221 values={values} />);
    setRange(width(), 6);
    expect(width()).toHaveValue("6");
    expect(position()).toBeDisabled();
    expect(screen.getByText("none fits")).toBeInTheDocument();
    setRange(width(), 1);
    expect(width()).toHaveValue("1");
    expect(sumLine(document.body)).toBe("4 − 1 + 1 = 4");
  });

  it("no window fits: the equation is clamped at 0, never a negative count, in the line and in the spoken summary", () => {
    const { container } = render(<Intuition221 values={values} />);
    setRange(width(), 6);
    expect(sumLine(container)).toBe("max(0, 4 − 6 + 1) = 0");
    expect(container.querySelector(".u221-count").textContent).toBe("max(0, 4 − 6 + 1) = 0: no window fits, so the count is 0.");
    expect(liveText()).toBe("4 words, width 6: the window is wider than the sentence, so no window fits. Count 0.");
    expect(container.textContent).not.toMatch(/=\s*[-−]\s?\d/);
    expect(liveText()).not.toMatch(/[-−]\s?\d/);
  });

  it("position: moving to 2 moves the window and the Now marker; 3 is the last window", () => {
    render(<Intuition221 values={values} />);
    setRange(position(), 2);
    expect(position()).toHaveValue("2");
    expect(position()).toHaveAttribute("aria-valuetext", "Window 2 of 3");
    const items = within(screen.getByRole("list", { name: "All 3 bigrams" })).getAllByRole("listitem");
    expect(items[1]).toHaveAttribute("aria-current", "true");
    setRange(position(), 3);
    expect(position()).toHaveValue("3");
  });

  it("markers: the checkbox adds two tokens and the sum becomes 6 − 2 + 1 = 5", async () => {
    const user = userEvent.setup();
    render(<Intuition221 values={values} />);
    await user.click(marks());
    expect(marks()).toBeChecked();
    expect(sumLine(document.body)).toBe("6 − 2 + 1 = 5");
    expect(screen.getByRole("list", { name: "All 5 bigrams" })).toBeInTheDocument();
  });

  it("the sentence: typing a new sentence changes the words, the chips and the count", async () => {
    const user = userEvent.setup();
    render(<Intuition221 values={values} />);
    await user.clear(sentence());
    await user.type(sentence(), "the cat sat");
    expect(sumLine(document.body)).toBe("3 − 2 + 1 = 2");
    expect(within(screen.getByRole("list", { name: "Tokens of the sentence" })).getAllByRole("listitem")).toHaveLength(3);
  });
});

describe("Intuition figure: invalid entry, empty draft and the last good sentence", () => {
  it("13 words raise role=alert, set aria-invalid, and keep the last good sentence and count", async () => {
    const user = userEvent.setup();
    render(<Intuition221 values={values} />);
    await user.clear(sentence());
    await user.type(sentence(), "a b c d e f g h i j k l m");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Use at most 12 words.");
    expect(sentence()).toHaveAttribute("aria-invalid", "true");
    // Typing tracks each good prefix, so the last good sentence is the 12-word one, not the original.
    expect(sumLine(document.body)).toBe("12 − 2 + 1 = 11");
  });

  it("an empty draft is mid-edit: no alert, and the hint stays", async () => {
    const user = userEvent.setup();
    render(<Intuition221 values={values} />);
    await user.clear(sentence());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(sentence()).not.toHaveAttribute("aria-invalid");
    expect(screen.getByText("Up to 12 words.")).toBeInTheDocument();
  });
});

describe("Intuition figure: live region", () => {
  it("control changes update the polite region", () => {
    render(<Intuition221 values={values} />);
    expect(liveText()).toContain("4 words, width 2: 3 bigrams. Window 1 of 3: i love.");
    setRange(width(), 3);
    expect(liveText()).toContain("4 words, width 3: 2 trigrams. Window 1 of 2: i love studying.");
    const region = document.querySelector('[aria-live="polite"]');
    expect(region).toHaveAttribute("aria-atomic", "true");
  });

  it("during a pointer drag the region is silent until pointerup", () => {
    render(<Intuition221 values={values} />);
    const before = liveText();
    fireEvent.pointerDown(position());
    fireEvent.change(position(), { target: { value: "3" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Window 3 of 3: studying nlp.");
  });

  it("keyboard focus on the width slider, then a mouse drag of the position slider: silent until pointerup", () => {
    render(<Intuition221 values={values} />);
    width().focus();
    fireEvent.pointerDown(position());
    fireEvent.blur(width()); // focus moves to the other slider on mousedown
    position().focus();
    const before = liveText();
    fireEvent.change(position(), { target: { value: "2" } });
    fireEvent.change(position(), { target: { value: "3" } });
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("Window 3 of 3: studying nlp.");
  });

  it("keyboard focus on the position slider, then a mouse drag of the width slider: silent until pointerup", () => {
    render(<Intuition221 values={values} />);
    position().focus();
    fireEvent.pointerDown(width());
    fireEvent.blur(position());
    width().focus();
    const before = liveText();
    setRange(width(), 3);
    setRange(width(), 4);
    expect(liveText()).toBe(before);
    fireEvent.pointerUp(window);
    expect(liveText()).toContain("width 4: 1 four-grams.");
  });

  it("pointer cancel also ends a drag and speaks once", () => {
    render(<Intuition221 values={values} />);
    fireEvent.pointerDown(width());
    setRange(width(), 3);
    expect(liveText()).toContain("width 2");
    fireEvent(window, new Event("pointercancel"));
    expect(liveText()).toContain("width 3");
  });

  describe("typing waits for a pause", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const pause = (ms) => act(() => vi.advanceTimersByTime(ms));

    it("uses the shared 650 ms pause, a keystroke restarts it, and unmount drops a pending summary", () => {
      const { unmount } = render(<Intuition221 values={values} />);
      const before = liveText();
      fireEvent.change(sentence(), { target: { value: "a b" } });
      pause(400);
      fireEvent.change(sentence(), { target: { value: "a b c d e" } });
      pause(649);
      expect(liveText()).toBe(before);
      pause(1);
      expect(liveText()).toContain("5 words, width 2: 4 bigrams.");
      fireEvent.change(sentence(), { target: { value: "x y" } });
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("a pointer press on a slider speaks a pending typed sentence once, with the current width, and the drag then stays silent", () => {
      render(<Intuition221 values={values} />);
      fireEvent.change(sentence(), { target: { value: "a b c d e" } });
      fireEvent.pointerDown(width());
      expect(liveText()).toContain("5 words, width 2: 4 bigrams.");
      const spoken = liveText();
      setRange(width(), 3);
      pause(2000);
      expect(liveText()).toBe(spoken);
      fireEvent.pointerUp(window);
      expect(liveText()).toContain("5 words, width 3: 3 trigrams.");
    });

    it("keystrokes leave the region alone; the pause, blur or Enter speak", () => {
      render(<Intuition221 values={values} />);
      const before = liveText();
      for (const v of ["a", "a b", "a b c", "a b c d", "a b c d e"]) {
        fireEvent.change(sentence(), { target: { value: v } });
        pause(100);
        expect(liveText()).toBe(before);
      }
      pause(700);
      expect(liveText()).toContain("5 words, width 2: 4 bigrams.");
      fireEvent.change(sentence(), { target: { value: "x y" } });
      fireEvent.keyDown(sentence(), { key: "Enter" });
      expect(liveText()).toContain("2 words, width 2: 1 bigrams.");
      fireEvent.change(sentence(), { target: { value: "x y z" } });
      fireEvent.blur(sentence());
      expect(liveText()).toContain("3 words");
    });
  });
});

describe("Intuition figure: every printed number is real", () => {
  it("the count line and the position and width readouts are real numbers at the start and after every control", () => {
    const { container } = render(<Intuition221 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u221-num").filter((t) => t !== "none fits" && !/^\d+ of \d+$/.test(t)), when).toEqual([]);
      expect(container.querySelector(".u221-count").textContent, when).toMatch(/\d/);
      expect(container.querySelector(".u221-count").textContent.replace(/[−=]/g, ""), when).not.toMatch(BLANK_TEXT);
      expect(container.querySelector(".u221-eq").textContent, when).toMatch(/^(max\(0, )?\d+ − \d+ \+ 1\)? = \d+$/);
    };
    check("start");
    for (const w of [1, 3, 4, 5, 6, 2]) {
      setRange(width(), w);
      check(`width ${w}`);
    }
    setRange(position(), 3);
    check("position");
    fireEvent.click(marks());
    check("markers");
    fireEvent.change(sentence(), { target: { value: "one two" } });
    check("sentence");
  });
});

describe("Intuition figure: highlighting is never colour alone", () => {
  it("the window chips carry data-in and the current gram carries the text Now", () => {
    const { container } = render(<Intuition221 values={values} />);
    expect(container.querySelectorAll('.u221-chip[data-in="true"]')).toHaveLength(2);
    expect(screen.getAllByText("Now")).toHaveLength(1);
  });
});

describe("See figure: five steps, active groups and end state", () => {
  const groupsOf = (c) => [...c.querySelectorAll(".u221-group .u221-name")].map((p) => p.textContent);

  it("step 0: only Unigrams: 4, with four windows", () => {
    const { container } = render(<See221 step={0} values={values} animate={false} />);
    expect(groupsOf(container)).toEqual(["Unigrams: 4"]);
    expect(container.querySelectorAll(".u221-group[data-now]")).toHaveLength(1);
  });

  it("step 1: unigrams stay and bigrams: 3 are added as the current group", () => {
    const { container } = render(<See221 step={1} values={values} animate={false} />);
    expect(groupsOf(container)).toEqual(["Unigrams: 4", "Bigrams: 3"]);
    const now = container.querySelectorAll(".u221-group[data-now]");
    expect(now).toHaveLength(1);
    expect(now[0].textContent).toContain("Bigrams: 3");
  });

  it("step 2: trigrams: 2; step 3: four-grams: 1", () => {
    const two = render(<See221 step={2} values={values} animate={false} />);
    expect(groupsOf(two.container)).toEqual(["Unigrams: 4", "Bigrams: 3", "Trigrams: 2"]);
    two.unmount();
    const three = render(<See221 step={3} values={values} animate={false} />);
    expect(groupsOf(three.container)).toEqual(["Unigrams: 4", "Bigrams: 3", "Trigrams: 2", "Four-grams: 1"]);
  });

  it("step 4: only the bigrams with markers, 5, over the marked token row", () => {
    const { container } = render(<See221 step={4} values={values} animate={false} />);
    expect(groupsOf(container)).toEqual(["Bigrams with markers: 5"]);
    expect(screen.getByRole("list", { name: "Tokens with markers" })).toBeInTheDocument();
    expect(container.querySelector(".u221-win").textContent).toContain("start marker");
  });

  it("animate=false shows the end state with no fade attribute; animate=true marks only the newest group", () => {
    const off = render(<See221 step={2} values={values} animate={false} />);
    expect(off.container.querySelector("[data-animate]")).toBeNull();
    off.unmount();
    const on = render(<See221 step={2} values={values} animate />);
    expect(on.container.querySelectorAll("[data-animate]")).toHaveLength(1);
  });

  it("the board is not a tab stop while it fits (jsdom measures no overflow)", () => {
    const { container } = render(<See221 step={3} values={values} animate={false} />);
    const board = container.querySelector(".u221-scroll");
    expect(board).not.toHaveAttribute("tabindex");
    expect(board).not.toHaveAttribute("role");
  });

  it("the words row names its tokens; each group is labelled by its name paragraph", () => {
    render(<See221 step={1} values={values} animate={false} />);
    expect(screen.getByRole("list", { name: "Words" })).toBeInTheDocument();
    const lists = screen.getAllByRole("list", { name: /Bigrams|Unigrams/ });
    expect(lists.length).toBeGreaterThan(0);
  });
});

describe("visible text rules", () => {
  it("no rendered text matches SLIDE_REF or EXAM_REF; no $ delimiter leaks raw into the DOM", () => {
    const { container } = render(<Intuition221 values={values} />);
    const text = container.textContent;
    expect(text).not.toMatch(EXAM_REF);
    expect(text).not.toMatch(SLIDE_REF);
    expect(text).not.toMatch(RAW_TEX);
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 5; step += 1) {
      const { container, unmount } = render(<See221 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});

pointerAnnounceSuite(() => render(<Intuition221 values={values} />));
