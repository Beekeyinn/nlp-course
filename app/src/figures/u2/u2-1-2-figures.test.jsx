// 2.1.2 figures through their real components: Intuition (editable sentence, tokens, count table, live summary) and See (five-stage Flow in SeeIt).
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { bind } from "../../subjects/u2-1-2.js";
import { subject } from "../../../../js/units/u2/text/u2-1-2.js";
import Intuition212 from "./u2-1-2-intuition.jsx";
import See212 from "./u2-1-2-see.jsx";
import { BLANK_TEXT, notReal, plainText } from "../../test/figure-numbers.js";
import { refHits } from "../../../../tests/lib/patterns.js";

const { values } = bind(subject);
const input = () => screen.getByLabelText("Sentence");
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const chips = (c) => [...c.querySelectorAll(".u212-chip")].map((li) => li.textContent);
const counts = (c) => Object.fromEntries([...c.querySelectorAll(".u212-counts div")].map((d) => [d.querySelector("dt").textContent, d.querySelector("dd").textContent]));
// Body rows of the probability table: [word, count, count / N, probability] as printed.
const tableRows = (c) => within(c.querySelector("table")).getAllByRole("row").slice(1).map((tr) => [...tr.querySelectorAll("th,td")].map((cell) => cell.textContent));

let errors;
beforeEach(() => {
  errors = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  expect(errors).not.toHaveBeenCalled();
  errors.mockRestore();
});

describe("Intuition figure: editable sentence and live counts", () => {
  it("starts from the cat sentence: tokens, N, V, the probability table and the sum of probabilities", () => {
    const { container } = render(<Intuition212 values={values} />);
    expect(input()).toHaveValue("cat dog cat cat bird");
    expect(chips(container)).toEqual(["cat", "dog", "cat", "cat", "bird"]);
    expect(counts(container)).toEqual({ "Tokens, N": "5", "Vocabulary, V": "3", "Probabilities add up to": "1.0000" });
    expect(tableRows(container)).toEqual([
      ["cat", "3", "3 / 5", "0.6000"],
      ["dog", "1", "1 / 5", "0.2000"],
      ["bird", "1", "1 / 5", "0.2000"],
    ]);
  });

  it("the sentence box is a labelled text input with a hint, and Reset to the example restores the start", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition212 values={values} />);
    expect(input()).toHaveAttribute("type", "text");
    expect(input()).toHaveAccessibleDescription(/Cat and cat count as one word/);
    await user.clear(input());
    await user.type(input(), "x y");
    expect(chips(container)).toEqual(["x", "y"]);
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(input()).toHaveValue("cat dog cat cat bird");
    expect(counts(container)["Tokens, N"]).toBe("5");
  });

  it("the probability table is a real table with th scope, a sr-only corner and no empty cells", () => {
    const { container } = render(<Intuition212 values={values} />);
    const table = container.querySelector("table");
    expect(table).toHaveAccessibleName("Probability of each word");
    const heads = within(table).getAllByRole("columnheader").map((th) => th.textContent);
    expect(heads).toEqual(["Word", "Count", "Count / N", "Probability"]);
    expect(table.querySelector("thead th").querySelector(".sr-only").textContent).toBe("Word");
    expect(within(table).getAllByRole("rowheader").map((th) => th.textContent)).toEqual(["cat", "dog", "bird"]);
    for (const td of table.querySelectorAll("td")) expect(td.textContent.trim()).not.toBe("");
  });

  it("each word's probability bar is drawn at its share of tokens and hidden from AT; the printed number carries the value", () => {
    const { container } = render(<Intuition212 values={values} />);
    const fills = [...container.querySelectorAll(".u212-fill")].map((r) => Number(r.getAttribute("width")));
    expect(fills).toEqual([60, 20, 20].map((x) => expect.closeTo(x, 9)));
    expect(container.querySelector(".u212-svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".u212-val")).toHaveLength(3);
  });

  it("the live summary names tokens, vocabulary and the most frequent word with its probability", () => {
    render(<Intuition212 values={values} />);
    expect(liveText()).toBe("5 tokens, 3 vocabulary words. Most frequent: cat, 3 of 5, probability 0.6000.");
  });

  it("typing a new sentence changes tokens, N, V, every probability and the spoken summary together", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition212 values={values} />);
    await user.clear(input());
    await user.type(input(), "cat dog");
    expect(chips(container)).toEqual(["cat", "dog"]);
    expect(counts(container)).toEqual({ "Tokens, N": "2", "Vocabulary, V": "2", "Probabilities add up to": "1.0000" });
    expect(tableRows(container)).toEqual([
      ["cat", "1", "1 / 2", "0.5000"],
      ["dog", "1", "1 / 2", "0.5000"],
    ]);
    fireEvent.blur(input()); // live region speaks on blur
    expect(liveText()).toBe("2 tokens, 2 vocabulary words. Most frequent, tied: cat, dog, 1 each, probability 0.5000 each.");
  });

  it("each control changes at least one printed value: the sentence box and the example button", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition212 values={values} />);
    const before = container.textContent;
    await user.type(input(), " fish");
    expect(container.textContent).not.toBe(before);
    expect(counts(container)["Vocabulary, V"]).toBe("4");
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    expect(counts(container)["Vocabulary, V"]).toBe("3");
  });

  it("words are lower-cased, so Cat and cat count as one word", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition212 values={values} />);
    await user.clear(input());
    await user.type(input(), "Cat cat");
    expect(counts(container)).toEqual({ "Tokens, N": "2", "Vocabulary, V": "1", "Probabilities add up to": "1.0000" });
    expect(tableRows(container)).toEqual([["cat", "2", "2 / 2", "1.0000"]]);
  });

  it("ties are listed in the spoken summary, and only the first three are named", async () => {
    const user = userEvent.setup();
    render(<Intuition212 values={values} />);
    await user.clear(input());
    await user.type(input(), "a b c d e");
    fireEvent.blur(input());
    expect(liveText()).toBe("5 tokens, 5 vocabulary words. Most frequent, tied: a, b, c and 2 more, 1 each, probability 0.2000 each.");
  });

  it("an empty sentence shows a plain message, no table, and no alert", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition212 values={values} />);
    await user.clear(input());
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".u212-empty").textContent).toBe("Type a sentence to count its words.");
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.blur(input());
    expect(liveText()).toBe("No words to count.");
  });

  it("a sentence with no letters or digits says so, with no alert and no invalid state", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition212 values={values} />);
    await user.clear(input());
    await user.type(input(), "!!!");
    expect(container.querySelector(".u212-empty").textContent).toBe("No words found. Use letters or digits.");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input()).not.toHaveAttribute("aria-invalid");
  });

  it("the sentence box stops at 160 characters", () => {
    render(<Intuition212 values={values} />);
    expect(input()).toHaveAttribute("maxlength", "160");
  });

  it("the readings are not a tab stop while the table fits (jsdom measures no overflow)", () => {
    const { container } = render(<Intuition212 values={values} />);
    const scroller = container.querySelector(".matrix-scroll");
    expect(scroller).not.toHaveAttribute("tabindex");
    expect(scroller).not.toHaveAttribute("role");
  });

  it("the live summary is a polite, atomic, screen-reader-only line", () => {
    const { container } = render(<Intuition212 values={values} />);
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).toHaveAttribute("aria-atomic", "true");
    expect(live.className).toBe("sr-only");
  });

  describe("live region waits for a typing pause", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const type = (v) => fireEvent.change(input(), { target: { value: v } });
    const pause = (ms) => act(() => vi.advanceTimersByTime(ms));

    it("typing a word keystroke by keystroke leaves the spoken summary alone until the pause ends", () => {
      render(<Intuition212 values={values} />);
      const before = liveText();
      const seen = [];
      for (const v of ["c", "ca", "cat"]) {
        type(v);
        pause(200);
        seen.push(liveText());
      }
      expect(new Set(seen)).toEqual(new Set([before]));
      pause(700);
      expect(liveText()).toBe("1 token, 1 vocabulary word. Most frequent: cat, 1 of 1, probability 1.0000.");
    });

    it("uses the shared 650 ms pause, a keystroke restarts it, and unmount drops a pending summary", () => {
      const { unmount } = render(<Intuition212 values={values} />);
      const before = liveText();
      type("ca");
      pause(400);
      type("cat");
      pause(649);
      expect(liveText()).toBe(before);
      pause(1);
      expect(liveText()).toBe("1 token, 1 vocabulary word. Most frequent: cat, 1 of 1, probability 1.0000.");
      type("dog");
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("a long run of typing makes exactly one announcement after the pause", () => {
      render(<Intuition212 values={values} />);
      const spoken = new Set([liveText()]);
      for (const v of ["I", "I ", "I l", "I li", "I lik", "I like", "I like ", "I like N", "I like NL", "I like NLP"]) {
        type(v);
        pause(100);
        spoken.add(liveText());
      }
      expect(spoken.size).toBe(1);
      pause(700);
      expect(liveText()).toBe("3 tokens, 3 vocabulary words. Most frequent, tied: i, like, nlp, 1 each, probability 0.3333 each.");
    });

    it("blur speaks at once, before the pause is over", () => {
      render(<Intuition212 values={values} />);
      type("dog dog");
      expect(liveText()).toContain("5 tokens");
      fireEvent.blur(input());
      expect(liveText()).toBe("2 tokens, 1 vocabulary word. Most frequent: dog, 2 of 2, probability 1.0000.");
    });

    it("Enter speaks at once", () => {
      render(<Intuition212 values={values} />);
      type("dog dog");
      fireEvent.keyDown(input(), { key: "Enter" });
      expect(liveText()).toContain("2 tokens");
    });

    it("Reset to the example speaks the example at once", () => {
      render(<Intuition212 values={values} />);
      type("dog dog");
      pause(700);
      fireEvent.click(screen.getByRole("button", { name: "Reset to the example" }));
      expect(liveText()).toBe("5 tokens, 3 vocabulary words. Most frequent: cat, 3 of 5, probability 0.6000.");
    });
  });

  it("every printed number is a real number string at the start and after each edit", () => {
    const { container } = render(<Intuition212 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u212-counts dd, .u212-val"), when).toEqual([]);
      expect(notReal(container, "tbody td:nth-child(2)"), when).toEqual([]);
      expect(container.textContent, when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    for (const v of ["cat dog", "Cat cat", "a b c d e", "dog"]) {
      fireEvent.change(input(), { target: { value: v } });
      check(v);
    }
    fireEvent.click(screen.getByRole("button", { name: "Reset to the example" }));
    check("example");
    expect(container.querySelectorAll(".u212-val").length).toBeGreaterThan(0);
  });

  it("no printed text carries slide, lecture or class-material wording", () => {
    const { container } = render(<Intuition212 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });
});

describe("See figure: five-stage Flow", () => {
  const STAGES = ["Split", "Count", "Vocabulary", "P(I)", "P(Python)"];
  const PACKETS = ["9 tokens", "6 distinct words", "N = 9", "same N = 9"];
  // Packet lit at each step (step 0 lights none).
  const ACTIVE_PACKET = [null, "9 tokens", "6 distinct words", "N = 9", "same N = 9"];
  const OPS = ["cut at the spaces", "tally each word", "count distinct words", "count ÷ N", "count ÷ N"];
  const OUTS = ["9 tokens", "6 distinct words", "V = 6", "0.2222", "0.1111"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
  const litEdges = () => document.querySelectorAll(".flow-edge[data-active]").length;

  it("is a group named for the five stages, with the boxes left to right in order", () => {
    render(<See212 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Counting words and turning counts into probabilities, five stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...document.querySelectorAll(".react-flow__node")];
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(5);
  });

  it("draws the four packet labels in order, each on its arrow", () => {
    render(<See212 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(4);
  });

  it("boxes hold the real tokens and counts once reached, and nothing before", () => {
    const cells = () => [...document.querySelectorAll(".flow-cell")].map((c) => c.textContent);
    const { unmount } = render(<See212 step={0} values={values} animate={false} />);
    expect(cells().slice(0, 9)).toEqual(["I", "like", "NLP", "I", "like", "Python", "NLP", "is", "fun"]);
    expect(cells()).toHaveLength(9);
    unmount();
    render(<See212 step={1} values={values} animate={false} />);
    expect(cells().slice(9)).toEqual(["I", "2", "like", "2", "NLP", "2", "Python", "1", "is", "1", "fun", "1"]);
  });

  it("at each step the current box is aria-current and only the packet into it lights", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See212 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets()
        .filter((el) => el.hasAttribute("data-active"))
        .map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(ACTIVE_PACKET[s] ? [ACTIVE_PACKET[s]] : []);
      expect(litEdges(), `step ${s} arrows`).toBe(s === 0 ? 0 : 1);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 5; s += 1) {
      const { unmount } = render(<See212 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("the P(I) and P(Python) boxes show their live probabilities after their steps", () => {
    render(<See212 step={4} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-box")[3].querySelector(".flow-sub").textContent).toBe("0.2222");
    expect(document.querySelectorAll(".flow-box")[4].querySelector(".flow-sub").textContent).toBe("0.1111");
  });

  it("animate=false keeps the dots still (no move class), so the end state is shown without motion", () => {
    render(<See212 step={4} values={values} animate={false} />);
    const dots = [...document.querySelectorAll(".flow-dot")];
    expect(dots.length).toBeGreaterThan(0);
    for (const d of dots) expect(d.getAttribute("class")).not.toMatch(/flow-dot-move/);
  });

  it("opening the Count box shows each word's count; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See212 step={1} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Count/ });
    await user.click(box);
    const dialog = screen.getByRole("dialog", { name: "Count" });
    expect(dialog.textContent).toContain("I: 2, like: 2, NLP: 2");
    expect(dialog.textContent).toContain("Python: 1, is: 1, fun: 1");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });

  it("the Split dialog gives the tokens as written and N = 9 with repeats included", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See212 step={0} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Split/ }));
    const dialog = screen.getByRole("dialog", { name: "Split" });
    expect(dialog.textContent).toContain("Tokens: I, like, NLP, I, like, Python, NLP, is, fun.");
    expect(dialog.textContent).toContain("N = 9 tokens, repeats included.");
  });

  it("the P(I) dialog shows 2 / 9 = 0.2222 as maths", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See212 step={3} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /P\(I\)/ }));
    const dialog = screen.getByRole("dialog", { name: "Probability of I" });
    expect(dialog.textContent).toContain("= 2 / 9 = 0.2222");
    expect([...dialog.querySelectorAll('[role="math"]')].map((m) => m.getAttribute("aria-label"))).toEqual([expect.any(String)]);
  });

  it("the Vocabulary dialog says V = 6 and that the counts add up to 9", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See212 step={2} values={values} animate={false} />);
    await user.click(screen.getByRole("button", { name: /Vocabulary/ }));
    const dialog = screen.getByRole("dialog", { name: "Vocabulary" });
    expect(dialog.textContent).toContain("V = 6 distinct words.");
    expect(dialog.textContent).toContain("The counts add up to 9, the same as N.");
  });

  it("SeeIt walks the five captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See212} values={values} label="Counting words: step by step" />);
    const captions = [];
    for (let i = 0; i < 5; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 5`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 4) await user.click(within(screen.getByRole("figure", { name: /step by step/ })).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("Split the sentence at the spaces: 9 tokens, with every repeat counted.");
    expect(captions[1]).toBe("Tally each distinct word: I 2, like 2, NLP 2, Python 1, is 1, fun 1.");
    expect(captions[2]).toBe("Count the distinct words: V = 6, and the counts add up to N = 9.");
    expect(captions[3]).toBe("Divide the count of I by N: 2 / 9 = 0.2222.");
    expect(captions[4]).toBe("Divide the count of Python by N: 1 / 9 = 0.1111.");
  });

  it("SeeIt: Back and the arrow keys step the figure, and Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See212} values={values} label="Counting words: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.keyboard("{ArrowRight}");
    expect(current()).toEqual(["Vocabulary"]);
    await user.keyboard("{ArrowLeft}");
    expect(current()).toEqual(["Count"]);
  });

  // Fixed in MathPanel: the heading exists only while its dialog is open.
  it("no empty heading inside the See-it figure while no dialog is open", () => {
    render(<SeeIt steps={subject.seeIt.steps} Figure={See212} values={values} label="Counting words: step by step" />);
    expect([...document.querySelectorAll("h2")].filter((h) => !h.textContent.trim())).toHaveLength(0);
  });

  it("the figure's stages and captions name the printed words, not colour alone (current box carries aria-current)", () => {
    render(<See212 step={2} values={values} animate={false} />);
    expect(document.querySelector('.flow-box[aria-current="step"]').getAttribute("aria-current")).toBe("step");
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 5; step += 1) {
      const { container, unmount } = render(<See212 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});
