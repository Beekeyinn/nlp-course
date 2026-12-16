// 2.1.1 figures through their real components: Intuition (editable sentences, word radios, live summary) and See (SeeIt over the chip figure), plus the Check compute strip.
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Check } from "../../sections/Check.jsx";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { refHits } from "../../../../tests/lib/patterns.js";
import { subject } from "../../../../js/units/u2/text/u2-1-1.js";
import { bind } from "../../subjects/u2-1-1.js";
import Intuition211 from "./u2-1-1-intuition.jsx";
import See211 from "./u2-1-1-see.jsx";
import { BLANK_TEXT, notReal, plainText } from "../../test/figure-numbers.js";

const { values, compute } = bind(subject);
const CORPUS = ["I love AI", "I love NLP", "I love Python"];

const sentenceBox = (i) => screen.getByRole("textbox", { name: `Sentence ${i}` });
const radio = (name) => screen.getByRole("radio", { name });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const outText = (c) => c.querySelector(".u211-out")?.textContent ?? "";
const barRows = (c) => [...c.querySelectorAll(".u211-bar")].map((li) => li.textContent);

let errors;
beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe("Intuition figure: sentences, word radios and the live summary", () => {
  it("renders with the three sentences as labelled text inputs and no console errors", () => {
    render(<Intuition211 values={values} />);
    for (let i = 1; i <= 3; i++) expect(sentenceBox(i)).toHaveValue(CORPUS[i - 1]);
    expect(sentenceBox(1)).toHaveAttribute("maxlength", "40");
    expect(errors).toEqual([]);
  });

  it("the group carries its name and the word fieldset offers every word of the corpus", () => {
    const { container } = render(<Intuition211 values={values} />);
    expect(screen.getByRole("group", { name: "Next-word probabilities from counted sentences" })).toBeInTheDocument();
    const words = within(screen.getByRole("group", { name: "Word to continue" })).getAllByRole("radio");
    expect(words.map((r) => r.closest("label").textContent)).toEqual(["I", "love", "AI", "NLP", "Python"]);
    expect(container.querySelector(".u211-svg[aria-hidden='true']")).not.toBeNull();
  });

  it("initial summary: after I, 3 pairs start with it; love 3 of 3 at 1.0000; bars and values as text", () => {
    const { container } = render(<Intuition211 values={values} />);
    expect(liveText()).toBe("After I, 3 pairs start with it. love 3 of 3, probability 1.0000.");
    expect(barRows(container)).toEqual(["love3 of 31.0000"]);
    expect(radio("I")).toBeChecked();
  });

  it("picking love shows three bars at 1 of 3 each, probability 0.3333, and says so in the live summary", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition211 values={values} />);
    await user.click(radio("love"));
    expect(radio("love")).toBeChecked();
    expect(barRows(container)).toEqual(["AI1 of 30.3333", "NLP1 of 30.3333", "Python1 of 30.3333"]);
    expect(liveText()).toBe("After love, 3 pairs start with it. AI 1 of 3, probability 0.3333. NLP 1 of 3, probability 0.3333. Python 1 of 3, probability 0.3333.");
  });

  it("editing a sentence moves the bars: change sentence 1 to 'I like AI' and love drops to 2 of 3 at 0.6667", () => {
    const { container } = render(<Intuition211 values={values} />);
    fireEvent.change(sentenceBox(1), { target: { value: "I like AI" } });
    fireEvent.blur(sentenceBox(1));
    expect(liveText()).toContain("love 2 of 3, probability 0.6667");
    expect(barRows(container)).toEqual(["love2 of 30.6667", "like1 of 30.3333"]);
    expect(outText(container)).toContain("After “I”: 3 pairs start with it");
  });

  it("mutating each sentence changes at least one printed value", () => {
    const { container } = render(<Intuition211 values={values} />);
    const before = container.textContent;
    fireEvent.change(sentenceBox(2), { target: { value: "I love love" } });
    expect(container.textContent).not.toBe(before);
    const mid = container.textContent;
    fireEvent.change(sentenceBox(3), { target: { value: "I eat rice" } });
    expect(container.textContent).not.toBe(mid);
    fireEvent.blur(sentenceBox(3));
    expect(liveText()).toContain("love 2 of 3");
    expect(liveText()).toContain("eat 1 of 3");
  });

  it("the picked word disappears after an edit: the figure falls back to the first word left (I)", async () => {
    const user = userEvent.setup();
    render(<Intuition211 values={values} />);
    await user.click(radio("love"));
    expect(radio("love")).toBeChecked();
    fireEvent.change(sentenceBox(1), { target: { value: "I eat rice" } });
    fireEvent.change(sentenceBox(2), { target: { value: "I eat fish" } });
    fireEvent.change(sentenceBox(3), { target: { value: "I drink tea" } });
    expect(screen.queryByRole("radio", { name: "love" })).toBeNull();
    expect(radio("I")).toBeChecked();
    fireEvent.blur(sentenceBox(3));
    expect(liveText()).toContain("After I, 3 pairs start with it.");
  });

  it("a word that nothing follows says so instead of showing a number (no NaN, no bars)", async () => {
    const user = userEvent.setup();
    const { container } = render(<Intuition211 values={values} />);
    fireEvent.change(sentenceBox(1), { target: { value: "I love" } });
    fireEvent.change(sentenceBox(2), { target: { value: "" } });
    fireEvent.change(sentenceBox(3), { target: { value: "" } });
    await user.click(radio("love"));
    expect(outText(container)).toContain("Nothing follows “love” in these sentences, so there are no counts to divide: its probability is undefined, not zero.");
    expect(container.querySelector(".u211-bars")).toBeNull();
    expect(container.textContent).not.toMatch(/NaN|∞|\{\{/); // "undefined" is the intended copy here
    expect(liveText()).toBe("Nothing follows love in these sentences, so its probability is undefined.");
  });

  it("clearing all sentences shows the empty message, no radios, and a live summary that says there are no words", () => {
    const { container } = render(<Intuition211 values={values} />);
    for (let i = 1; i <= 3; i++) fireEvent.change(sentenceBox(i), { target: { value: "" } });
    fireEvent.blur(sentenceBox(3));
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    expect(within(container).getByText("Type at least one word in a sentence to pick from.")).toBeInTheDocument();
    expect(liveText()).toBe("No words yet. Type a sentence.");
    expect(container.textContent).not.toMatch(/NaN|undefined/);
    expect(errors).toEqual([]);
  });

  it("typing a word back restores the radios, and the empty sentence is allowed (no alert role)", () => {
    const { container } = render(<Intuition211 values={values} />);
    fireEvent.change(sentenceBox(1), { target: { value: "" } });
    expect(container.querySelector('[role="alert"]')).toBeNull();
    fireEvent.change(sentenceBox(1), { target: { value: "Hi" } });
    expect(screen.getByRole("radio", { name: "Hi" })).toBeInTheDocument();
  });

  it("Reset to the example restores the corpus and picks I again", async () => {
    const user = userEvent.setup();
    render(<Intuition211 values={values} />);
    fireEvent.change(sentenceBox(1), { target: { value: "I eat rice" } });
    await user.click(radio("love"));
    await user.click(screen.getByRole("button", { name: "Reset to the example" }));
    for (let i = 1; i <= 3; i++) expect(sentenceBox(i)).toHaveValue(CORPUS[i - 1]);
    expect(radio("I")).toBeChecked();
    expect(liveText()).toBe("After I, 3 pairs start with it. love 3 of 3, probability 1.0000.");
  });

  it("the radio group takes the arrow keys: from I, ArrowRight moves to love and the summary follows", async () => {
    const user = userEvent.setup();
    render(<Intuition211 values={values} />);
    radio("I").focus();
    await user.keyboard("{ArrowRight}");
    expect(radio("love")).toBeChecked();
    expect(liveText()).toMatch(/^After love, 3 pairs/);
  });

  describe("live region waits for a typing pause", () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());
    const pause = (ms) => act(() => vi.advanceTimersByTime(ms));

    it("typing in a sentence keystroke by keystroke leaves the summary alone until the pause ends", () => {
      render(<Intuition211 values={values} />);
      const before = liveText();
      const seen = new Set();
      for (const v of ["I", "I e", "I ea", "I eat"]) {
        fireEvent.change(sentenceBox(1), { target: { value: v } });
        pause(150);
        seen.add(liveText());
      }
      expect([...seen]).toEqual([before]);
      pause(700);
      expect(liveText()).toContain("love 2 of 3, probability 0.6667");
    });

    it("uses the shared 650 ms pause, a keystroke restarts it, and unmount drops a pending summary", () => {
      const { unmount } = render(<Intuition211 values={values} />);
      const before = liveText();
      fireEvent.change(sentenceBox(1), { target: { value: "I e" } });
      pause(400);
      fireEvent.change(sentenceBox(1), { target: { value: "I eat" } });
      pause(649);
      expect(liveText()).toBe(before);
      pause(1);
      expect(liveText()).toContain("love 2 of 3, probability 0.6667");
      fireEvent.change(sentenceBox(1), { target: { value: "I run" } });
      expect(vi.getTimerCount()).toBe(1);
      unmount();
      expect(vi.getTimerCount()).toBe(0);
    });

    it("blur and Enter speak at once; picking a word speaks at once", () => {
      render(<Intuition211 values={values} />);
      fireEvent.change(sentenceBox(1), { target: { value: "I eat" } });
      expect(liveText()).toContain("love 3 of 3");
      fireEvent.keyDown(sentenceBox(1), { key: "Enter" });
      expect(liveText()).toContain("love 2 of 3");
      fireEvent.change(sentenceBox(2), { target: { value: "I run" } });
      fireEvent.blur(sentenceBox(2));
      expect(liveText()).toContain("run 1 of 3");
      fireEvent.click(radio("love"));
      expect(liveText()).toMatch(/^After love/);
    });
  });

  it("every printed number is a real number string at the start and after each edit and pick", () => {
    const { container } = render(<Intuition211 values={values} />);
    const check = (when) => {
      expect(notReal(container, ".u211-val"), when).toEqual([]);
      for (const c of container.querySelectorAll(".u211-count")) expect(c.textContent, when).toMatch(/^\d+ of \d+$/);
      expect(container.textContent.replace(/undefined, not zero/, ""), when).not.toMatch(BLANK_TEXT);
    };
    check("start");
    fireEvent.click(radio("love"));
    check("love");
    fireEvent.change(sentenceBox(1), { target: { value: "I like AI" } });
    check("edit 1");
    fireEvent.change(sentenceBox(2), { target: { value: "" } });
    check("edit 2");
    fireEvent.change(sentenceBox(3), { target: { value: "I" } });
    check("edit 3");
  });

  it("no printed text carries slide, lecture or class-material wording", () => {
    const { container } = render(<Intuition211 values={values} />);
    expect(refHits(container.textContent)).toEqual([]);
  });

  it("the live summary is polite and atomic", () => {
    render(<Intuition211 values={values} />);
    const live = document.querySelector('[aria-live="polite"][aria-atomic="true"]');
    expect(live).toHaveClass("sr-only");
  });
});

describe("See figure: chips and bars per step (SeeIt contract)", () => {
  it("step 0: every I is the first word, the word after it is the next word, and the count line reads I love: 3", () => {
    const { container } = render(<See211 step={0} values={values} animate />);
    const chips = [...container.querySelectorAll(".u211s-chip")];
    expect(chips.map((c) => c.textContent)).toEqual(["Ifirst word", "lovenext word", "AI", "Ifirst word", "lovenext word", "NLP", "Ifirst word", "lovenext word", "Python"]);
    expect(chips.map((c) => c.getAttribute("data-role"))).toEqual(["first", "next", null, "first", "next", null, "first", "next", null]);
    expect(container.querySelector(".u211s-count").textContent).toContain("Pairs that start with I: 3. I love: 3.");
  });

  it("step 1: every love is the first word and AI, NLP and Python are the next words, one each", () => {
    const { container } = render(<See211 step={1} values={values} animate />);
    const roles = [...container.querySelectorAll(".u211s-chip")].map((c) => [c.textContent, c.getAttribute("data-role")]);
    expect(roles).toEqual([
      ["I", null],
      ["lovefirst word", "first"],
      ["AInext word", "next"],
      ["I", null],
      ["lovefirst word", "first"],
      ["NLPnext word", "next"],
      ["I", null],
      ["lovefirst word", "first"],
      ["Pythonnext word", "next"],
    ]);
    expect(container.querySelector(".u211s-count").textContent).toBe("Pairs that start with love: 3. love AI: 1, love NLP: 1, love Python: 1.");
  });

  it("steps 2 and 3: no chips are marked; the bars wait for the Divide step, then give P(love | I) 1.0000 and P(AI | love) 0.3333 with their counts", () => {
    const count = render(<See211 step={2} values={values} animate />);
    expect(count.container.querySelectorAll(".u211s-chip[data-role]")).toHaveLength(0);
    expect(barRows(count.container)).toEqual([]);
    expect(count.container.querySelector(".u211s-count")).toBeNull();
    count.unmount();
    const { container } = render(<See211 step={3} values={values} animate />);
    expect(container.querySelectorAll(".u211s-chip[data-role]")).toHaveLength(0);
    expect(barRows(container)).toEqual(["P(love | I)3 of 31.0000", "P(AI | love)1 of 30.3333", "P(NLP | love)1 of 30.3333", "P(Python | love)1 of 30.3333"]);
    expect(container.querySelector(".u211s-count")).toBeNull();
  });

  it("the captions carry the filled numbers for each step", () => {
    const seeSteps = subject.seeIt.steps;
    const { container } = render(<SeeIt steps={seeSteps} Figure={See211} values={values} label="Step-by-step figure" />);
    expect(screen.getByText(/Mark every I and the word right after it: 3 pairs start with I, and all 3 are I love\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText(/3 pairs start with love, one each for AI, NLP and Python\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText(/Tally the pairs: I love 3 of 3, and love AI, love NLP and love Python 1 each of 3\./)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText(/love gets 1 after I, and AI, NLP and Python get 0\.3333 each after love\./)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\{\{|NaN|undefined/);
  });

  it("meaning is not colour-only: the first and next roles show as a printed tag, and bars as printed counts", () => {
    const { container } = render(<See211 step={0} values={values} animate />);
    const tagged = [...container.querySelectorAll(".u211s-chip small")].map((s) => s.textContent);
    expect(tagged).toEqual(["first word", "next word", "first word", "next word", "first word", "next word"]);
  });

  it("animate only moves the packet dot: the sentences and bars below the diagram draw the same either way", () => {
    const strip = (animate) => {
      const { container, unmount } = render(<See211 step={3} values={values} animate={animate} />);
      const html = container.querySelector(".u211s").outerHTML + container.querySelector(".u211-bars").outerHTML;
      unmount();
      return html;
    };
    expect(strip(false)).toBe(strip(true));
  });

  it("SeeIt walks all four steps: Back is disabled on the first, Next on the last, and ArrowRight steps the figure", async () => {
    const user = userEvent.setup();
    render(<SeeIt steps={subject.seeIt.steps} Figure={See211} values={values} label="Step-by-step figure" />);
    expect(screen.getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByText("Step 4 of 4")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("figure", { name: "Step-by-step figure" }), { key: "ArrowLeft" });
    expect(screen.getByText("Step 3 of 4")).toBeInTheDocument();
    expect(errors).toEqual([]);
  });
});

describe("See figure: four-box Flow over the sentences", () => {
  const STAGES = ["Mark I", "Mark love", "Count", "Divide"];
  const node = (id) => document.querySelector(`[data-node="${id}"]`);
  const cells = (id) => [...node(id).querySelectorAll(".flow-cell")].map((c) => c.textContent);
  const lines = (id) => [...node(id).querySelectorAll(".flow-line")].map((c) => c.textContent);
  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);

  it("is a named group with four boxes left to right, and the current box follows the step", () => {
    const first = render(<See211 step={0} values={values} animate={false} />);
    expect(screen.getByRole("group", { name: "Counting word pairs, four stages" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const xs = [...document.querySelectorAll(".react-flow__node")].map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(new Set(xs).size).toBe(4);
    first.unmount();
    for (let step = 0; step < 4; step += 1) {
      const { unmount } = render(<See211 step={step} values={values} animate={false} />);
      expect(current(), `step ${step}`).toEqual([STAGES[step]]);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    const OPS = ["mark I and the next word", "mark love and the next word", "tally each pair", "pair count / first-word count"];
    const OUTS = ["3 pairs", "3 pairs", "3 and 3 pairs", "love after I: 1"];
    for (let step = 0; step < 4; step += 1) {
      const { unmount } = render(<See211 step={step} values={values} animate={false} />);
      expect(subs(), `step ${step}`).toEqual(OPS.map((op, i) => (step >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("the Mark boxes list the pair found in each sentence, Count the tallies, Divide the shares; no data before the step", () => {
    const early = render(<See211 step={0} values={values} animate={false} />);
    for (const id of ["markLove", "count", "divide"]) expect(node(id).querySelector(".flow-grid, .flow-line"), id).toBeNull();
    early.unmount();
    render(<See211 step={3} values={values} animate={false} />);
    expect(lines("markI")).toEqual(["1: I love", "2: I love", "3: I love"]);
    expect(lines("markLove")).toEqual(["1: love AI", "2: love NLP", "3: love Python"]);
    expect(cells("count")).toEqual(["I love", "3", "of 3", "love AI", "1", "of 3", "love NLP", "1", "of 3", "love Python", "1", "of 3"]);
    expect(cells("divide")).toEqual(["I love", "1.0000", "love AI", "0.3333", "love NLP", "0.3333", "love Python", "0.3333"]);
  });

  it("the three packet labels carry live pair counts and the arrow into the current box lights", () => {
    for (let step = 0; step < 4; step += 1) {
      const { unmount } = render(<See211 step={step} values={values} animate={false} />);
      const packets = [...document.querySelectorAll(".flow-packet")];
      expect(packets.map((p) => p.textContent)).toEqual(["3 pairs", "3 pairs", "counts"]);
      expect(packets.filter((p) => p.hasAttribute("data-active")).length, `step ${step}`).toBe(step === 0 ? 0 : 1);
      unmount();
    }
  });

  it("every grid number is real, and a different corpus changes the pairs, tallies and shares", () => {
    const { container, unmount } = render(<See211 step={3} values={values} animate={false} />);
    const nums = [...container.querySelectorAll(".flow-cell")].map((c) => c.textContent).filter((t) => /^[-\d.]+$/.test(t));
    expect(nums.length).toBeGreaterThan(0);
    for (const t of nums) expect(Number.isFinite(Number(t)), t).toBe(true);
    unmount();
    const moved = bind({ ...subject, data: { ...subject.data, corpus: ["I love AI", "I love NLP", "I love AI", "I like Go"] } }).values;
    render(<See211 step={3} values={moved} animate={false} />);
    expect(lines("markI")).toEqual(["1: I love", "2: I love", "3: I love", "4: I like"]);
    expect(cells("count").slice(0, 3)).toEqual(["I love", "3", "of 4"]);
    expect(cells("divide").slice(0, 2)).toEqual(["I love", "0.7500"]);
  });

  it("opening a box shows a dialog with live maths; Escape returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See211 step={3} values={values} animate={false} />);
    const box = screen.getByRole("button", { name: /Divide/ });
    await user.click(box);
    expect(screen.getByRole("dialog", { name: "Divide" }).textContent).toContain("3 / 3 = 1");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(box).toHaveFocus();
  });
});

describe("Check: the compute strip and compute options", () => {
  const checkQs = subject.check;
  const renderCheck = () => render(<Check questions={checkQs} values={values} compute={compute} />);

  it("the compute question shows its input as readable key = value strips, corpus as a bracketed list", () => {
    const { container } = renderCheck();
    const strip = container.querySelector(".check-input");
    expect(strip.textContent).toBe("corpus = [we eat rice, we eat rice, we eat fish, we cook fish]history word = eatnext word = rice");
    expect([...strip.querySelectorAll("span")].map((s) => s.textContent)).toEqual([
      "corpus = [we eat rice, we eat rice, we eat fish, we cook fish]",
      "history word = eat",
      "next word = rice",
    ]);
  });

  it("the compute options print as four 4-dp numbers, not the authored words", () => {
    const { container } = renderCheck();
    const fifth = container.querySelectorAll(".check-q")[4];
    const opts = [...fifth.querySelectorAll(".check-opt-text")].map((s) => s.textContent);
    expect(opts).toEqual(["0.1667", "0.2500", "0.5000", "0.6667"]);
    expect(fifth.querySelector(".check-tag").textContent).toBe("Compute it");
  });

  it("the compute stem reads with its numbers filled in", () => {
    const { container } = renderCheck();
    const stem = container.querySelectorAll(".check-q")[4].querySelector(".check-text").textContent;
    expect(stem).toContain("we eat rice");
    expect(stem).toContain("P(rice | eat)");
  });

  it("Check answer is aria-disabled until an option is chosen, then the right answer is shown as correct", async () => {
    const user = userEvent.setup();
    const { container } = renderCheck();
    const fifth = container.querySelectorAll(".check-q")[4];
    const btn = within(fifth).getByRole("button", { name: "Check answer" });
    expect(btn).toHaveAttribute("aria-disabled", "true");
    await user.click(btn);
    expect(within(fifth).getByText("Choose an option first.")).toBeInTheDocument();
    await user.click(within(fifth).getAllByRole("radio")[3]); // option D, the correct one
    expect(btn).not.toHaveAttribute("aria-disabled", "true");
    await user.click(btn);
    expect(within(fifth).getByText(/Correct\. Your answer: option D\./)).toBeInTheDocument();
  });

  it("the Check uses only the compute options for question 5 and has no console errors", () => {
    renderCheck();
    expect(errors).toEqual([]);
  });
});

describe("See figure: printed text is never a blank marker", () => {
  it("no step prints NaN, undefined, a lone dash or a raw placeholder, and no slide or class-material wording", () => {
    for (let step = 0; step < 4; step += 1) {
      const { container, unmount } = render(<See211 step={step} values={values} animate={false} />);
      expect(plainText(container), `step ${step}`).not.toMatch(BLANK_TEXT);
      expect(container.textContent, `step ${step}`).not.toMatch(/NaN|undefined|Infinity|\{\{/);
      unmount();
    }
  });
});
