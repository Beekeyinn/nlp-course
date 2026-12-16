// 1.1.2 figures through their real components: Intuition (sentence box, four step switches, token chips, live counts) and See (six-stage Flow in SeeIt).
import { act, render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SeeIt } from "../../sections/SeeIt.jsx";
import { subject } from "../../../../js/units/u1/text/u1-1-2.js";
import { bind, NEGATED } from "../../subjects/u1-1-2.js";
import { badNames, numberProblems } from "../../test/figure-numbers.js";
import Intuition112 from "./u1-1-2-intuition.jsx";
import See112 from "./u1-1-2-see.jsx";

const { values } = bind();
const SENT = values.s.sentence;

const input = () => screen.getByRole("textbox", { name: "Sentence" });
const box = (re) => screen.getByRole("checkbox", { name: re });
const liveText = () => document.querySelector('[aria-live="polite"][aria-atomic="true"]').textContent;
const chips = (c) => [...c.querySelectorAll(".u112-chip")].map((li) => ({ text: li.querySelector(".u112-tok").textContent, gone: li.hasAttribute("data-gone"), why: li.querySelector(".u112-why")?.textContent ?? null }));
const counts = (c) => Object.fromEntries([...c.querySelectorAll(".u112-counts div")].map((d) => [d.querySelector("dt").textContent, Number(d.querySelector("dd").textContent)]));
const leftLine = (c) => c.querySelector(".u112-left").textContent;

// Console noise is a failure: track every error and warning during each test.
let errors;
beforeEach(() => {
  errors = [];
  vi.spyOn(console, "error").mockImplementation((...a) => errors.push(a.join(" ")));
  vi.spyOn(console, "warn").mockImplementation((...a) => errors.push(a.join(" ")));
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Intuition figure: sentence box and counts", () => {
  it("renders with no console errors or warnings and starts on the practice sentence", () => {
    render(<Intuition112 values={values} />);
    expect(errors).toEqual([]);
    expect(input()).toHaveValue(SENT);
    expect(screen.getByRole("group", { name: "Pipeline steps on a sentence" })).toBeInTheDocument();
  });

  it("initial counts: 10 tokens in, 10 left, 10 distinct (The and the differ by case), and no removal shown", () => {
    const { container } = render(<Intuition112 values={values} />);
    expect(counts(container)).toEqual({ "Tokens in": 10, "Tokens left": 10, "Distinct tokens left": 10 });
    expect(chips(container).every((c) => !c.gone)).toBe(true);
    expect(container.querySelectorAll(".u112-chip")).toHaveLength(10);
    expect(leftLine(container)).toBe("Left: The cats were running faster than the other animals.");
  });

  it("the four step switches start off, each with its own name; the not-switch is disabled while stop words are off", () => {
    render(<Intuition112 values={values} />);
    const names = screen.getAllByRole("checkbox").map((c) => c.closest("label").textContent);
    expect(names).toHaveLength(4);
    for (const c of screen.getAllByRole("checkbox")) expect(c).not.toBeChecked();
    const notStop = box(/Count not and no as stop words/);
    expect(notStop).toBeDisabled();
    expect(notStop.closest("label")).toHaveAttribute("data-off", "true");
    expect(notStop.closest("label").textContent).toContain("works only while stop words are removed");
  });

  it("lower-casing merges The and the: distinct falls from 10 to 9, tokens stay 10", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.click(box(/Lower-case every token/));
    expect(counts(container)).toEqual({ "Tokens in": 10, "Tokens left": 10, "Distinct tokens left": 9 });
    expect(chips(container)[0].text).toBe("the");
  });

  it("dropping punctuation removes the full stop as a chip struck through with its reason in words", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.click(box(/Drop the full stop/));
    expect(counts(container)["Tokens left"]).toBe(9);
    const gone = chips(container).filter((c) => c.gone);
    expect(gone).toEqual([{ text: ".", gone: true, why: "removed: punctuation" }]);
  });

  it("removing stop words leaves cats, running, faster, animals and labels each removed token with the stop-word reason", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.click(box(/Remove stop words/));
    expect(counts(container)).toEqual({ "Tokens in": 10, "Tokens left": 5, "Distinct tokens left": 5 });
    const gone = chips(container).filter((c) => c.gone);
    expect(gone.map((c) => c.text)).toEqual(["The", "were", "than", "the", "other"]);
    expect(gone.every((c) => c.why === "removed: stop word")).toBe(true);
    expect(leftLine(container)).toBe("Left: cats running faster animals.");
  });

  it("all three steps on: left is cats running faster animals and the counts follow the rule the text states", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.click(box(/Lower-case every token/));
    await user.click(box(/Drop the full stop/));
    await user.click(box(/Remove stop words/));
    expect(counts(container)).toEqual({ "Tokens in": 10, "Tokens left": 4, "Distinct tokens left": 4 });
    expect(leftLine(container)).toBe("Left: cats running faster animals");
  });

  it("the not-switch works only once stop words are on, and then removes not and no from the negation example", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.click(screen.getByRole("button", { name: "Negation example" }));
    expect(input()).toHaveValue(NEGATED);
    await user.click(box(/Remove stop words/));
    const notStop = box(/Count not and no as stop words/);
    expect(notStop).toBeEnabled();
    expect(leftLine(container)).toContain("movie not good");
    await user.click(notStop);
    expect(leftLine(container)).toBe("Left: movie good");
    expect(chips(container).find((c) => c.text === "not").why).toBe("removed: stop word");
  });

  it("turning stop words off again disables and clears the not-switch and restores the full list", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.click(box(/Remove stop words/));
    await user.click(box(/Count not and no as stop words/));
    await user.click(box(/Remove stop words/));
    expect(box(/Count not and no as stop words/)).toBeDisabled();
    expect(counts(container)["Tokens left"]).toBe(10);
  });

  it("keyboard: Tab reaches each switch, Space toggles it, and the live region updates", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    input().focus();
    await user.tab(); // Practice sentence button
    await user.tab(); // Negation example button
    await user.tab(); // lower-case switch
    expect(box(/Lower-case every token/)).toHaveFocus();
    await user.keyboard(" ");
    expect(box(/Lower-case every token/)).toBeChecked();
    expect(counts(container)["Distinct tokens left"]).toBe(9);
    expect(liveText()).toBe("10 tokens in, 10 left, 9 distinct. Left: the cats were running faster than the other animals.");
  });

  it("the live region carries the same counts as the visible figure, but waits for a typing pause", () => {
    vi.useFakeTimers();
    render(<Intuition112 values={values} />);
    const before = liveText();
    fireEvent.change(input(), { target: { value: "Dogs" } });
    fireEvent.change(input(), { target: { value: "Dogs run" } });
    expect(liveText()).toBe(before); // nothing spoken per keystroke
    act(() => vi.advanceTimersByTime(649));
    expect(liveText()).toBe(before);
    act(() => vi.advanceTimersByTime(1));
    // Two words, no full stop typed: 2 tokens, 2 left, 2 distinct.
    expect(liveText()).toBe("2 tokens in, 2 left, 2 distinct. Left: Dogs run.");
    fireEvent.change(input(), { target: { value: "" } });
    act(() => vi.advanceTimersByTime(650));
    expect(liveText()).toBe("No sentence typed.");
  });

  it("uses the shared 650 ms pause: a keystroke restarts the wait, and unmount drops a pending announcement", () => {
    vi.useFakeTimers();
    const { unmount } = render(<Intuition112 values={values} />);
    const before = liveText();
    fireEvent.change(input(), { target: { value: "Dogs" } });
    act(() => vi.advanceTimersByTime(400));
    fireEvent.change(input(), { target: { value: "Dogs run" } });
    act(() => vi.advanceTimersByTime(649));
    expect(liveText()).toBe(before);
    act(() => vi.advanceTimersByTime(1));
    expect(liveText()).toBe("2 tokens in, 2 left, 2 distinct. Left: Dogs run.");
    fireEvent.change(input(), { target: { value: "Dogs" } });
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("blur and Enter speak at once, without waiting for the pause", () => {
    vi.useFakeTimers();
    render(<Intuition112 values={values} />);
    fireEvent.change(input(), { target: { value: "Dogs run" } });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(liveText()).toBe("2 tokens in, 2 left, 2 distinct. Left: Dogs run.");
    fireEvent.change(input(), { target: { value: "Dogs run fast" } });
    expect(liveText()).toBe("2 tokens in, 2 left, 2 distinct. Left: Dogs run.");
    fireEvent.blur(input());
    expect(liveText()).toBe("3 tokens in, 3 left, 3 distinct. Left: Dogs run fast.");
  });

  it("a step switch and the example buttons speak at once", () => {
    vi.useFakeTimers();
    render(<Intuition112 values={values} />);
    fireEvent.click(screen.getByRole("button", { name: "Negation example" }));
    expect(liveText()).toBe("5 tokens in, 5 left, 5 distinct. Left: The movie is not good.");
    fireEvent.click(box(/Remove stop words/));
    expect(liveText()).toBe("5 tokens in, 3 left, 3 distinct. Left: movie not good.");
  });

  it("the spoken and visible Left lines have no doubled full stop and no space before a dot", () => {
    const { container } = render(<Intuition112 values={values} />);
    expect(liveText()).not.toMatch(/\.\./);
    expect(liveText()).not.toMatch(/ \./);
    expect(leftLine(container)).not.toMatch(/ \./);
    expect(liveText().endsWith("animals.")).toBe(true);
  });

  it("an empty sentence shows a plain message, never an alert, and the last counts are gone", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    await user.clear(input());
    expect(container.querySelector(".u112-empty")).toHaveTextContent("Type a sentence to see its tokens.");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(container.querySelector(".u112-chips")).toBeNull();
    await user.tab(); // blur speaks at once
    expect(liveText()).toBe("No sentence typed.");
  });

  it("the practice button reloads the practice sentence after an edit", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition112 values={values} />);
    await user.clear(input());
    await user.click(screen.getByRole("button", { name: "Practice sentence" }));
    expect(input()).toHaveValue(SENT);
  });

  it("the sentence box is capped at 120 characters", () => {
    render(<Intuition112 values={values} />);
    expect(input()).toHaveAttribute("maxLength", "120");
  });

  it("no alert role appears on the figure at any point (there is no invalid entry for this figure)", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<Intuition112 values={values} />);
    await user.type(input(), "!!!");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(errors).toEqual([]);
  });
});

describe("See figure: six-stage Flow through SeeIt", () => {
  const STAGES = ["Raw text", "Tokenize", "Stem", "Tag", "Lemmatize", "Normalised tokens"];
  const PACKETS = ["52 characters", "10 tokens", "10 tokens", "10 (token, tag)", "9 stems", "9 lemmas"];
  // Packet lit at each step: step 0 none, step i lights the arrow(s) into box i.
  const LIT = [[], ["52 characters"], ["10 tokens"], ["10 tokens"], ["10 (token, tag)"], ["9 stems", "9 lemmas"]];
  const OPS = ["one string", "cut into tokens", "cut endings", "label each token", "look up base form", "keep content words"];
  const OUTS = ["52 characters", "10 tokens", "9 stems", "10 tags", "9 lemmas", "4 words kept"];

  const labels = () => [...document.querySelectorAll(".flow-label")].map((el) => el.textContent);
  const packets = () => [...document.querySelectorAll(".flow-packet")];
  const current = () => [...document.querySelectorAll('.flow-box[aria-current="step"] .flow-label')].map((el) => el.textContent);
  const subs = () => [...document.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);

  it("is a group named for six stages with boxes in reading order and no console errors", () => {
    const { container } = render(<See112 step={0} values={values} animate={false} />);
    expect(errors).toEqual([]);
    expect(screen.getByRole("group", { name: "The NLP pipeline, six stages, with the data in each box" })).toBeInTheDocument();
    expect(labels()).toEqual(STAGES);
    const nodes = [...container.querySelectorAll(".react-flow__node")];
    expect(nodes).toHaveLength(6);
    const xs = nodes.map((n) => Number(/translate\(\s*(-?[\d.]+)px/.exec(n.style.transform)?.[1]));
    expect(xs.every((x) => Number.isFinite(x) && x >= 0)).toBe(true);
  });

  it("draws the six packet labels in order, each on its own arrow; six arrows", () => {
    render(<See112 step={0} values={values} animate={false} />);
    expect(packets().map((el) => el.textContent)).toEqual(PACKETS);
    expect(document.querySelectorAll(".flow-edge")).toHaveLength(6);
  });

  it("at each step the current box is aria-current and exactly the arrows into it light with their packets", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See112 step={s} values={values} animate={false} />);
      expect(current(), `step ${s}`).toEqual([STAGES[s]]);
      const lit = packets().filter((el) => el.hasAttribute("data-active")).map((el) => el.textContent);
      expect(lit, `step ${s} packets`).toEqual(LIT[s]);
      expect(document.querySelectorAll(".flow-edge[data-active]"), `step ${s} arrows`).toHaveLength(LIT[s].length);
      unmount();
    }
  });

  it("a box shows its operation until its step, then its live result", () => {
    for (let s = 0; s < 6; s += 1) {
      const { unmount } = render(<See112 step={s} values={values} animate={false} />);
      expect(subs(), `step ${s}`).toEqual(OPS.map((op, i) => (s >= i ? OUTS[i] : op)));
      unmount();
    }
  });

  it("animate=false shows the end state with no moving dot class; the arrow dots appear from step 1", () => {
    const { rerender } = render(<See112 step={0} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(0);
    rerender(<See112 step={5} values={values} animate={false} />);
    expect(document.querySelectorAll(".flow-dot")).toHaveLength(2);
    expect(document.querySelectorAll(".flow-dot-move")).toHaveLength(0);
  });

  it("the sr-only data-flow list names every arrow and its packet", () => {
    render(<See112 step={0} values={values} animate={false} />);
    const items = within(screen.getByRole("list", { name: "Data flow" })).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual([
      "Raw text to Tokenize: 52 characters",
      "Tokenize to Stem: 10 tokens",
      "Tokenize to Tag: 10 tokens",
      "Tag to Lemmatize: 10 (token, tag)",
      "Stem to Normalised tokens: 9 stems",
      "Lemmatize to Normalised tokens: 9 lemmas",
    ]);
  });

  it("opening a maths box shows its panel with the live numbers; Escape closes it and returns focus to the box", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<See112 step={5} values={values} animate={false} />);
    const btn = screen.getByRole("button", { name: /Normalised tokens/ });
    btn.focus();
    await user.keyboard("{Enter}");
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("Normalised tokens");
    expect(dialog).toHaveTextContent("Dropped: the full stop and the stop words the, were, than, the, other.");
    expect(dialog).toHaveTextContent("Kept: cats, running, faster, animals.");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(btn).toHaveFocus();
  });

  it("each box prints the real list it holds once its step is reached, and nothing before", () => {
    const body = (label) => [...[...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label).querySelectorAll(".flow-line")].map((el) => el.textContent);
    const gridText = (label) => [...document.querySelectorAll(".flow-box")].find((el) => el.querySelector(".flow-label").textContent === label).querySelector(".flow-body .sr-only")?.textContent ?? null;
    const { rerender } = render(<See112 step={0} values={values} animate={false} />);
    expect(body("Raw text")).toEqual(["The cats were running faster than the other animals."]);
    expect(body("Tokenize")).toEqual([]);
    expect(gridText("Stem")).toBeNull();
    rerender(<See112 step={1} values={values} animate={false} />);
    expect(body("Tokenize")).toEqual(["The | cats | were | running | faster | than | the | other | animals | ."]);
    rerender(<See112 step={2} values={values} animate={false} />);
    expect(gridText("Stem")).toBe("Word and stem, 5 by 2. row 1: The → the, cats → cat. row 2: were → were, running → run. row 3: faster → faster, than → than. row 4: the → the, other → other. row 5: animals → anim, .");
    rerender(<See112 step={3} values={values} animate={false} />);
    expect(gridText("Tag")).toContain("Token and tag, 5 by 2. row 1: The/");
    expect(gridText("Tag")).toContain("cats/NNS");
    rerender(<See112 step={4} values={values} animate={false} />);
    expect(gridText("Lemmatize")).toContain("running → run");
    rerender(<See112 step={5} values={values} animate={false} />);
    expect(body("Normalised tokens")).toEqual(["Kept: cats, running, faster, animals", "Stems: cat, run, faster, anim", "Lemmas: cat, run, fast, animal"]);
  });

  it("changing the bound lists changes what the boxes print", () => {
    const changed = { ...values, s: { ...values.s, stemCells: ["xx → yy"] } };
    render(<See112 step={2} values={changed} animate={false} />);
    expect([...document.querySelectorAll(".flow-body .sr-only")].map((el) => el.textContent)).toEqual(["Word and stem, 1 by 2. row 1: xx → yy, ."]);
  });

  it("SeeIt walks the six captions, filled with numbers, and the current box follows each step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See112} values={values} label="The NLP pipeline: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    const captions = [];
    for (let i = 0; i < 6; i += 1) {
      expect(screen.getByText(`Step ${i + 1} of 6`)).toBeInTheDocument();
      expect(current()).toEqual([STAGES[i]]);
      captions.push(document.querySelector(".seeit-caption").textContent);
      if (i < 5) await user.click(within(fig).getByRole("button", { name: "Next" }));
    }
    for (const c of captions) expect(c).not.toMatch(/\{\{|\}\}|undefined|NaN/);
    expect(captions[0]).toBe("The sentence enters as one string of 52 characters.");
    expect(captions[2]).toBe("Stem: endings are cut by rule and no tag is needed. The kept words give cat, run, faster, anim.");
    expect(captions[5]).toBe("The next stage gets only content words: the full stop and 5 stop words are dropped, leaving 4 words: cats, running, faster, animals.");
  });

  it("SeeIt: Back and the arrow keys step the figure; Back is disabled on the first step", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<SeeIt steps={subject.seeIt.steps} Figure={See112} values={values} label="The NLP pipeline: step by step" />);
    const fig = screen.getByRole("figure", { name: /step by step/ });
    expect(within(fig).getByRole("button", { name: "Back" })).toHaveAttribute("aria-disabled", "true");
    fireEvent.keyDown(fig, { key: "ArrowRight" });
    expect(screen.getByText("Step 2 of 6")).toBeInTheDocument();
    fireEvent.keyDown(fig, { key: "ArrowLeft" });
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
    await user.click(within(fig).getByRole("button", { name: "Next" }));
    await user.click(within(fig).getByRole("button", { name: "Back" }));
    expect(screen.getByText("Step 1 of 6")).toBeInTheDocument();
  });

  it("meaning is never colour alone: the lit state is a data attribute plus the printed box text", () => {
    render(<See112 step={3} values={values} animate={false} />);
    expect(document.querySelector('.flow-box[aria-current="step"]').textContent).toContain("Tag");
    expect(packets().find((el) => el.hasAttribute("data-active")).textContent).toBe("10 tokens");
  });
});

describe("printed numbers are real numbers", () => {
  const COUNTS = ".u112-counts dd";

  it("Intuition: the three counts are whole numbers at the start and after every control change", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    const { container } = render(<Intuition112 values={values} />);
    const check = (label) => {
      expect(numberProblems(container, { numeric: COUNTS }), label).toEqual([]);
      expect(badNames(container), label).toEqual([]);
    };
    check("start");
    for (const re of [/Lower-case every token/, /Drop the full stop/, /Remove stop words/, /Count not and no/]) {
      await user.click(box(re));
      check(String(re));
    }
    await user.click(screen.getByRole("button", { name: "Negation example" }));
    check("negation example");
    await user.clear(input());
    check("empty sentence");
    await user.type(input(), "No. No, no!");
    check("punctuation only words");
  });

  it("See: every packet starts with a whole number and every filled box result starts with one, at every step", () => {
    for (let s = 0; s < 6; s += 1) {
      const { container, unmount } = render(<See112 step={s} values={values} animate={false} />);
      expect(numberProblems(container), `step ${s}`).toEqual([]);
      for (const p of container.querySelectorAll(".flow-packet")) expect(p.textContent, `step ${s} packet`).toMatch(/^\d+ \S/);
      const subs = [...container.querySelectorAll(".flow-box .flow-sub")].map((el) => el.textContent);
      subs.slice(0, s + 1).forEach((t, i) => expect(t, `step ${s} box ${i}`).toMatch(/^\d+ \S/));
      unmount();
    }
  });
});
